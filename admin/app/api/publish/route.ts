import { publishFiles, type ProposedFile } from "@/lib/github";

export const runtime = "nodejs";

const allowedPath = /^content\/(?:vocabulary\/[a-zA-Z0-9._-]+\.json|phrases\/[a-zA-Z0-9._-]+\.json|articles\/(?:[a-zA-Z0-9._-]+\.md|index\.json))$/;
const maxFileSize = 700_000;

function validateJson(path: string, content: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch {
    return `${path}: JSON non valido.`;
  }
  if (path.endsWith("/index.json")) {
    if (!Array.isArray(value) || !value.every((item) => item && typeof item.slug === "string" && typeof item.title === "string" && typeof item.file === "string")) {
      return `${path}: indice articoli non valido.`;
    }
    return null;
  }
  if (!Array.isArray(value)) return `${path}: atteso un elenco di elementi.`;
  const ids = new Set<string>();
  for (const [index, item] of value.entries()) {
    if (!item || typeof item !== "object") return `${path}: elemento ${index + 1} non valido.`;
    const entry = item as Record<string, unknown>;
    for (const key of ["id", "sh", "it", "en", "pinji", "source"]) {
      if (typeof entry[key] !== "string") return `${path}: campo ${key} mancante nell’elemento ${index + 1}.`;
    }
    if (ids.has(entry.id as string)) return `${path}: identificativo duplicato ${entry.id}.`;
    ids.add(entry.id as string);
    if (path.startsWith("content/vocabulary/") && (
      typeof entry.falsevion !== "string" ||
      !Array.isArray(entry.grammarTypes) || !entry.grammarTypes.every((item) => typeof item === "string") ||
      !Array.isArray(entry.faukon) || !entry.faukon.every((item) => Number.isInteger(item))
    )) {
      return `${path}: campi grammaticali o Faukon non validi nell’elemento ${index + 1}.`;
    }
  }
  return null;
}

export async function POST(request: Request) {
  let body: { files?: ProposedFile[]; message?: string };
  try {
    body = await request.json() as { files?: ProposedFile[]; message?: string };
  } catch {
    return Response.json({ error: "Richiesta non valida." }, { status: 400 });
  }

  const files = body.files;
  const message = body.message?.trim();
  if (!Array.isArray(files) || files.length < 1 || files.length > 30 || !message || message.length > 120) {
    return Response.json({ error: "Controlla il messaggio e i file da pubblicare." }, { status: 400 });
  }
  const seen = new Set<string>();
  for (const file of files) {
    if (!file || typeof file.path !== "string" || typeof file.content !== "string" || !allowedPath.test(file.path) || seen.has(file.path)) {
      return Response.json({ error: "Il commit contiene un percorso non consentito o ripetuto." }, { status: 400 });
    }
    seen.add(file.path);
    if (Buffer.byteLength(file.content, "utf8") > maxFileSize) {
      return Response.json({ error: `${file.path} supera la dimensione consentita.` }, { status: 413 });
    }
    if (file.path.endsWith(".json")) {
      const validationError = validateJson(file.path, file.content);
      if (validationError) return Response.json({ error: validationError }, { status: 400 });
    }
  }
  if (Buffer.byteLength(JSON.stringify(files), "utf8") > 2_500_000) {
    return Response.json({ error: "Le modifiche sono troppo grandi per un singolo commit." }, { status: 413 });
  }

  try {
    const result = await publishFiles(files, message);
    return Response.json({ ...result, files: files.map(({ path }) => path) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "BACKOFFICE_NOT_CONFIGURED") {
      return Response.json({ error: "Il collegamento GitHub non è ancora configurato." }, { status: 503 });
    }
    if (code === "GITHUB_CONFLICT") {
      return Response.json({ error: "La repository è cambiata mentre preparavo il commit. Ricarica i contenuti e riprova." }, { status: 409 });
    }
    console.error("Backoffice publish failed", code);
    return Response.json({ error: "GitHub non ha accettato il commit. Verifica il collegamento e riprova." }, { status: 502 });
  }
}
