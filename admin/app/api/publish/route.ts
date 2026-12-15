import { publishFiles, readFile, type ProposedFile } from "@/lib/github";

export const runtime = "nodejs";
const allowedPath = /^content\/(?:languages\.json|vocabulary\/[a-zA-Z0-9._-]+\.json|phrases\/[a-zA-Z0-9._-]+\.json|articles\/[a-zA-Z0-9._-]+\.json)$/;
const maxFileSize = 700_000;
const categories = new Set(["noun", "adjective", "adverb", "verb", "pronoun", "conjunction", "preposition", "article", "proper_noun", "numeral", "interjection", "other"]);
function localized(value: unknown, languageIds: Set<string>) {
  return Boolean(value && typeof value === "object" && Object.entries(value).every(([language, item]) => languageIds.has(language) && item && typeof item === "object" && ((item as Record<string, unknown>).text === null || typeof (item as Record<string, unknown>).text === "string") && ["draft", "reviewed", "missing"].includes(String((item as Record<string, unknown>).status))));
}
function validate(path: string, content: string, languageIds: Set<string>, catalogIds: Set<string>): string | null {
  let value: unknown;
  try { value = JSON.parse(content); } catch { return `${path}: JSON non valido.`; }
  if (path === "content/languages.json") {
    if (!Array.isArray(value)) return `${path}: atteso un elenco di lingue attive.`;
    const ids = new Set<string>();
    for (const raw of value) {
      if (!raw || typeof raw !== "object") return `${path}: lingua non valida.`;
      const language = raw as Record<string, unknown>;
      if (typeof language.id !== "string" || (!catalogIds.has(language.id) && language.id !== "shenedaivan") || ids.has(language.id) || !["ltr", "rtl"].includes(String(language.direction)) || !language.labels || typeof language.labels !== "object") return `${path}: identificativo lingua non valido o duplicato.`;
      ids.add(language.id);
    }
    if (!ids.has("en") || !ids.has("shenedaivan")) return `${path}: inglese e Shenedaivan sono obbligatori.`;
    return null;
  }
  if (path === "content/articles/index.json") return value && typeof value === "object" && Array.isArray((value as { entries?: unknown }).entries) ? null : `${path}: indice articoli non valido.`;
  if (!Array.isArray(value)) return `${path}: atteso un elenco di elementi.`;
  const ids = new Set<string>();
  for (const [i, raw] of value.entries()) {
    if (!raw || typeof raw !== "object") return `${path}: elemento ${i + 1} non valido.`;
    const item = raw as Record<string, unknown>;
    if (item.schemaVersion !== 2 || typeof item.id !== "string" || typeof item.legacyId !== "string" || !["draft", "reviewed"].includes(String(item.status))) return `${path}: schema o stato non valido nell’elemento ${i + 1}.`;
    if (ids.has(item.id)) return `${path}: identificativo duplicato ${item.id}.`; ids.add(item.id);
    const review = item.review as Record<string, unknown> | undefined;
    const timestamps = item.timestamps as Record<string, unknown> | undefined;
    if (!review || !["clear", "needs_review"].includes(String(review.flag)) || !(review.note === null || typeof review.note === "string") || !timestamps || !(timestamps.createdAt === null || typeof timestamps.createdAt === "string") || !(timestamps.updatedAt === null || typeof timestamps.updatedAt === "string")) return `${path}: dati di revisione o timestamp non validi nell’elemento ${i + 1}.`;
    if (path.startsWith("content/vocabulary/")) {
      const lemma = item.lemma as Record<string, unknown> | undefined;
      if (!lemma || lemma.languageId !== "shenedaivan" || typeof lemma.text !== "string" || !Array.isArray(item.senses) || !Array.isArray(item.variants)) return `${path}: struttura lessicale non valida nell’elemento ${i + 1}.`;
      for (const sense of item.senses as Record<string, unknown>[]) if (!Array.isArray(sense.categories) || !sense.categories.every((id) => typeof id === "string" && categories.has(id)) || !localized(sense.translations, languageIds) || !localized(sense.notes, languageIds) || !Array.isArray(sense.references)) return `${path}: senso lessicale non valido nell’elemento ${i + 1}.`;
      for (const sense of item.senses as Record<string, unknown>[]) if (Object.values(sense.translations as Record<string, { text: string | null; status: string }>).some((translation) => translation.status === "draft" && !translation.text?.trim())) return `${path}: ogni traduzione aggiunta deve essere compilata prima della pubblicazione.`;
    } else if (path.startsWith("content/phrases/")) {
      if (typeof item.shenedaivan !== "string" || !localized(item.translations, languageIds)) return `${path}: struttura frase non valida nell’elemento ${i + 1}.`;
    } else {
      if (typeof item.slug !== "string" || !localized(item.title, languageIds) || !localized(item.body, languageIds)) return `${path}: struttura articolo non valida nell’elemento ${i + 1}.`;
    }
  }
  return null;
}

export async function POST(request: Request) {
  let body: { files?: ProposedFile[]; message?: string };
  try { body = await request.json() as { files?: ProposedFile[]; message?: string }; } catch { return Response.json({ error: "Richiesta non valida." }, { status: 400 }); }
  const files = body.files; const message = body.message?.trim();
  if (!Array.isArray(files) || files.length < 1 || files.length > 30 || !message || message.length > 120) return Response.json({ error: "Controlla il messaggio e i file da pubblicare." }, { status: 400 });
  let catalogIds: Set<string>;
  let languageIds: Set<string>;
  try {
    const [activeContent, catalogContent] = await Promise.all([readFile("content/languages.json"), readFile("content/language-catalog.json")]);
    const active = JSON.parse(activeContent) as { id: string }[];
    const catalog = JSON.parse(catalogContent) as { languages: { id: string }[] };
    catalogIds = new Set(catalog.languages.map((language) => language.id));
    languageIds = new Set([...catalogIds, ...active.map((language) => language.id)].filter((id) => id !== "shenedaivan"));
  } catch (error) {
    if (error instanceof Error && error.message === "BACKOFFICE_NOT_CONFIGURED") return Response.json({ error: "Il collegamento GitHub non è ancora configurato." }, { status: 503 });
    return Response.json({ error: "Non riesco a caricare il catalogo delle lingue per validare i contenuti." }, { status: 502 });
  }
  const seen = new Set<string>();
  for (const file of files) {
    if (!file || typeof file.path !== "string" || typeof file.content !== "string" || !allowedPath.test(file.path) || seen.has(file.path)) return Response.json({ error: "Il commit contiene un percorso non consentito o ripetuto." }, { status: 400 });
    seen.add(file.path);
    if (Buffer.byteLength(file.content, "utf8") > maxFileSize) return Response.json({ error: `${file.path} supera la dimensione consentita.` }, { status: 413 });
    const error = validate(file.path, file.content, languageIds, catalogIds); if (error) return Response.json({ error }, { status: 400 });
  }
  if (Buffer.byteLength(JSON.stringify(files), "utf8") > 2_500_000) return Response.json({ error: "Le modifiche sono troppo grandi per un singolo commit." }, { status: 413 });
  try { const result = await publishFiles(files, message); return Response.json({ ...result, files: files.map(({ path }) => path) }, { headers: { "Cache-Control": "no-store" } }); }
  catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "BACKOFFICE_NOT_CONFIGURED") return Response.json({ error: "Il collegamento GitHub non è ancora configurato." }, { status: 503 });
    if (code === "GITHUB_CONFLICT") return Response.json({ error: "La repository è cambiata mentre preparavo il commit. Ricarica i contenuti e riprova." }, { status: 409 });
    console.error("Backoffice publish failed", code); return Response.json({ error: "GitHub non ha accettato il commit. Verifica il collegamento e riprova." }, { status: 502 });
  }
}
