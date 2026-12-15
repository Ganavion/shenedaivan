import { readDirectory, readFile } from "@/lib/github";

export const runtime = "nodejs";

const directories = { vocabulary: "content/vocabulary", phrases: "content/phrases", articles: "content/articles" } as const;
type Section = keyof typeof directories | "languages";

export async function GET(request: Request) {
  const section = new URL(request.url).searchParams.get("section") as Section | null;
  if (section === "languages") {
    try {
      const [active, catalog] = await Promise.all([readFile("content/languages.json"), readFile("content/language-catalog.json")]);
      return Response.json({ active: JSON.parse(active), catalog: JSON.parse(catalog) }, { headers: { "Cache-Control": "private, no-store" } });
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      if (code === "BACKOFFICE_NOT_CONFIGURED") return Response.json({ error: "Il collegamento GitHub non è ancora configurato." }, { status: 503, headers: { "Cache-Control": "no-store" } });
      console.error("Could not load language configuration", code);
      return Response.json({ error: "Non riesco a leggere il catalogo delle lingue da GitHub." }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
  }
  if (!section || !(section in directories)) return Response.json({ error: "Sezione non valida." }, { status: 400 });
  try {
    const files = await readDirectory(directories[section]);
    const payload = section === "articles"
      ? {
          index: JSON.parse(files.find((file) => file.path.endsWith("/index.json"))?.content ?? '{"entries":[]}'),
          articles: Object.fromEntries(files.filter((file) => file.path.endsWith(".json") && !file.path.endsWith("/index.json")).map((file) => [file.path.split("/").at(-1), JSON.parse(file.content)])),
        }
      : Object.fromEntries(files.filter((file) => file.path.endsWith(".json")).map((file) => [file.path, JSON.parse(file.content)]));
    return Response.json(payload, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "BACKOFFICE_NOT_CONFIGURED") return Response.json({ error: "Il collegamento GitHub non è ancora configurato." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    console.error("Could not load backoffice content", code);
    return Response.json({ error: "Non riesco a leggere i contenuti da GitHub." }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
