import { createSign } from "node:crypto";

const api = "https://api.github.com";

type GitHubError = Error & { status?: number };

function env(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("BACKOFFICE_NOT_CONFIGURED");
  return value;
}

function repositorySettings() {
  return {
    owner: env("GITHUB_OWNER"),
    repo: env("GITHUB_REPOSITORY"),
    branch: process.env.GITHUB_BASE_BRANCH?.trim() || "main",
  };
}

function appJwt(): string {
  const appId = env("GITHUB_APP_ID");
  const privateKey = env("GITHUB_APP_PRIVATE_KEY").replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({ iat: now - 60, exp: now + 8 * 60, iss: appId })}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  return `${unsigned}.${signer.sign(privateKey).toString("base64url")}`;
}

async function installationToken(): Promise<string> {
  const token = appJwt();
  const installationId = env("GITHUB_APP_INSTALLATION_ID");
  const { repo } = repositorySettings();
  const response = await fetch(`${api}/app/installations/${installationId}/access_tokens`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ repositories: [repo], permissions: { contents: "write" } }),
    cache: "no-store",
  });
  if (!response.ok) {
    console.error("Could not create GitHub installation token", response.status);
    throw new Error("GITHUB_CONNECTION_FAILED");
  }
  const result = (await response.json()) as { token?: string };
  if (!result.token) throw new Error("GITHUB_CONNECTION_FAILED");
  return result.token;
}

async function request<T>(token: string, pathname: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${api}${pathname}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const error = new Error(response.status === 409 || response.status === 422 ? "GITHUB_CONFLICT" : "GITHUB_REQUEST_FAILED") as GitHubError;
    error.status = response.status;
    console.error("GitHub API request failed", response.status, pathname);
    throw error;
  }
  return (await response.json()) as T;
}

function repoPath(path: string) {
  const { owner, repo } = repositorySettings();
  return `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${path}`;
}

export async function readDirectory(directory: string): Promise<{ path: string; content: string }[]> {
  const token = await installationToken();
  const { branch } = repositorySettings();
  const entries = await request<{ path: string; type: string }[]>(
    token,
    `${repoPath(`contents/${directory}`)}?ref=${encodeURIComponent(branch)}`,
  );
  const files = entries.filter((entry) => entry.type === "file");
  return Promise.all(files.map(async ({ path }) => {
    const file = await request<{ content: string; encoding: string }>(
      token,
      `${repoPath(`contents/${path}`)}?ref=${encodeURIComponent(branch)}`,
    );
    if (file.encoding !== "base64") throw new Error("GITHUB_REQUEST_FAILED");
    return { path, content: Buffer.from(file.content.replace(/\s/g, ""), "base64").toString("utf8") };
  }));
}

export async function readFile(filePath: string): Promise<string> {
  const token = await installationToken();
  const { branch } = repositorySettings();
  const file = await request<{ content: string; encoding: string }>(
    token,
    `${repoPath(`contents/${filePath}`)}?ref=${encodeURIComponent(branch)}`,
  );
  if (file.encoding !== "base64") throw new Error("GITHUB_REQUEST_FAILED");
  return Buffer.from(file.content.replace(/\s/g, ""), "base64").toString("utf8");
}

export type ProposedFile = { path: string; content: string };

export async function publishFiles(files: ProposedFile[], message: string): Promise<{ sha: string; url: string }> {
  const token = await installationToken();
  const { branch } = repositorySettings();
  const ref = await request<{ object: { sha: string } }>(token, repoPath(`git/ref/heads/${encodeURIComponent(branch)}`));
  const parentSha = ref.object.sha;
  const parent = await request<{ tree: { sha: string } }>(token, repoPath(`git/commits/${parentSha}`));

  const blobs = await Promise.all(files.map(async ({ path, content }) => {
    const blob = await request<{ sha: string }>(token, repoPath("git/blobs"), {
      method: "POST",
      body: JSON.stringify({ content, encoding: "utf-8" }),
    });
    return { path, mode: "100644", type: "blob", sha: blob.sha };
  }));

  const tree = await request<{ sha: string }>(token, repoPath("git/trees"), {
    method: "POST",
    body: JSON.stringify({ base_tree: parent.tree.sha, tree: blobs }),
  });
  const commit = await request<{ sha: string; html_url: string }>(token, repoPath("git/commits"), {
    method: "POST",
    body: JSON.stringify({ message, tree: tree.sha, parents: [parentSha] }),
  });
  await request(token, repoPath(`git/refs/heads/${encodeURIComponent(branch)}`), {
    method: "PATCH",
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });
  return { sha: commit.sha, url: commit.html_url };
}
