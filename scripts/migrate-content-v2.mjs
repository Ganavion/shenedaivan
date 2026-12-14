import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vocabularyDir = path.join(root, "content/vocabulary");
const phraseDir = path.join(root, "content/phrases");
const articleDir = path.join(root, "content/articles");
const id = (prefix) => `${prefix}_${randomUUID().replaceAll("-", "")}`;
const nowUnknown = { createdAt: null, updatedAt: null };

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function writeJson(file, value) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function writeShards(directory, prefix, records, shardSize = 200) {
  for (let start = 0; start < records.length; start += shardSize) {
    const file = `${prefix}-${String(Math.floor(start / shardSize) + 1).padStart(4, "0")}.json`;
    writeJson(path.join(directory, file), records.slice(start, start + shardSize));
  }
}

function localized(text) {
  const value = typeof text === "string" ? text.trim() : "";
  return value
    ? { text: value, status: "reviewed" }
    : { text: null, status: "missing" };
}

function reviewState(notes) {
  const messages = [...new Set(notes.filter(Boolean))];
  return {
    flag: messages.length ? "needs_review" : "clear",
    note: messages.length ? messages.join("; ") : null,
    lastReviewedAt: null,
  };
}

const phraseFiles = readdirSync(phraseDir).filter((file) => file.endsWith(".json")).sort();
const rawPhrases = phraseFiles.flatMap((file) => readJson(path.join(phraseDir, file)).map((entry) => ({ ...entry, _file: file })));
if (rawPhrases.some((entry) => entry.schemaVersion === 2)) throw new Error("Il frasario è già migrato a schema v2.");

const phrasesByNumber = new Map();
for (const phrase of rawPhrases) {
  const number = Number(phrase.id.match(/-(\d+)$/)?.[1]);
  if (!Number.isInteger(number)) continue;
  const group = phrasesByNumber.get(number) ?? [];
  group.push(phrase);
  phrasesByNumber.set(number, group);
}

const migratedPhrases = new Map();
const phraseOutput = new Map(phraseFiles.map((file) => [file, []]));
const phraseDuplicates = new Set();
for (const [number, group] of phrasesByNumber) {
  const seenDuplicate = group.length > 1;
  for (const [index, raw] of group.entries()) {
    const migrated = {
      schemaVersion: 2,
      id: id("phr"),
      legacyId: raw.id,
      shenedaivan: raw.sh,
      pronunciation: raw.pinji?.trim() || null,
      translations: { it: localized(raw.it), en: localized(raw.en) },
      status: seenDuplicate && index > 0 ? "draft" : "reviewed",
      review: reviewState(seenDuplicate && index > 0 ? [`Duplicato dell’identificativo legacy ${raw.id}; verificare la voce prima della pubblicazione.`] : []),
      timestamps: { ...nowUnknown },
      provenance: { sourceFile: raw._file, sourceRecordId: raw.id },
    };
    if (seenDuplicate && index > 0) phraseDuplicates.add(raw.id);
    phraseOutput.get(raw._file).push(migrated);
    if (!migratedPhrases.has(number)) migratedPhrases.set(number, migrated);
  }
}

const categoryMap = {
  sos: "noun", agg: "adjective", avv: "adverb", ver: "verb", pro: "pronoun",
  con: "conjunction", pre: "preposition", art: "article", nom: "proper_noun",
  num: "numeral", esc: "interjection",
};
const labelMap = { geo: "domain.geography", bad: "register.vulgar", alt: "legacy.alt" };
const vocabularyFiles = readdirSync(vocabularyDir).filter((file) => file.endsWith(".json")).sort();
let unresolvedReferences = 0;
let reviewEntries = 0;
const allVocabulary = [];

for (const file of vocabularyFiles) {
  const records = readJson(path.join(vocabularyDir, file));
  if (records.some((entry) => entry.schemaVersion === 2)) throw new Error(`${file} è già migrato a schema v2.`);
  const sourceId = file.replace(/\.json$/, "");
  const entries = records.map((raw) => {
    const reviewNotes = [];
    const legacyCodes = Array.isArray(raw.grammarTypes) ? raw.grammarTypes : [];
    const categories = [...new Set(legacyCodes.map((code) => categoryMap[code]).filter(Boolean))];
    const labels = [...new Set(legacyCodes.map((code) => labelMap[code]).filter(Boolean))];
    const unknownCodes = legacyCodes.filter((code) => !categoryMap[code] && !labelMap[code]);
    if (unknownCodes.length) reviewNotes.push(`Codici grammaticali non mappati: ${unknownCodes.join(", ")}.`);
    if (!categories.length) reviewNotes.push("Categoria grammaticale da assegnare o confermare.");
    if (legacyCodes.includes("alt")) reviewNotes.push("Significato della categoria legacy alt da chiarire.");

    const references = (Array.isArray(raw.faukon) ? raw.faukon : []).map((number) => {
      const target = migratedPhrases.get(number);
      if (!target) {
        unresolvedReferences += 1;
        reviewNotes.push(`Riferimento Faukon legacy ${number} senza corrispondenza.`);
        return { type: "phrase", targetId: null, legacyNumber: number };
      }
      return { type: "phrase", targetId: target.id, legacyNumber: number };
    });
    if (references.some((reference) => phraseDuplicates.has(migratedPhrases.get(reference.legacyNumber)?.legacyId))) {
      reviewNotes.push("Un riferimento conduce a un record Faukon duplicato da verificare.");
    }

    const migrated = {
      schemaVersion: 2,
      id: id("lex"),
      legacyId: raw.id,
      lemma: { languageId: "shenedaivan", text: raw.sh },
      variants: raw.falsevion?.trim() ? [{ id: id("var"), text: raw.falsevion.trim(), kind: "legacy_unclassified" }] : [],
      senses: [{
        id: id("sense"),
        categories,
        labels,
        translations: { it: localized(raw.it), en: localized(raw.en) },
        examples: [],
        notes: {},
        ...(raw.pinji?.trim() ? { legacyNotes: raw.pinji } : {}),
        references,
        ...(legacyCodes.length ? { legacyCategoryCodes: legacyCodes } : {}),
      }],
      status: "reviewed",
      review: reviewState(reviewNotes),
      timestamps: { ...nowUnknown },
      provenance: { sourceFile: `${sourceId}.rtf`, sourceRecordId: raw.id },
    };
    if (reviewNotes.length) reviewEntries += 1;
    return migrated;
  });
  allVocabulary.push(...entries);
}

for (const file of vocabularyFiles) unlinkSync(path.join(vocabularyDir, file));
writeShards(vocabularyDir, "lexicon", allVocabulary);
const allPhrases = [...phraseOutput.values()].flat();
for (const file of readdirSync(phraseDir).filter((name) => name.endsWith(".json") && name !== "index.json")) unlinkSync(path.join(phraseDir, file));
writeShards(phraseDir, "phrases", allPhrases);

const oldArticleIndex = readJson(path.join(articleDir, "index.json"));
if (oldArticleIndex.schemaVersion === 2) throw new Error("Gli articoli sono già migrati a schema v2.");
const migratedArticles = [];
for (const raw of oldArticleIndex) {
  const oldPath = path.join(articleDir, raw.file);
  const body = readFileSync(oldPath, "utf8").trim();
  const article = {
    schemaVersion: 2,
    id: id("art"),
    slug: raw.slug,
    group: raw.group,
    title: { it: localized(raw.title) },
    body: { it: localized(body) },
    status: "reviewed",
    review: reviewState([]),
    timestamps: { ...nowUnknown },
    provenance: { sourceFile: raw.source },
  };
  const file = `${raw.slug}.json`;
  writeJson(path.join(articleDir, file), article);
  migratedArticles.push({ id: article.id, slug: article.slug, group: article.group, title: article.title, status: article.status, review: article.review, timestamps: article.timestamps, provenance: article.provenance, file });
  unlinkSync(oldPath);
}
writeJson(path.join(articleDir, "index.json"), { schemaVersion: 2, entries: migratedArticles });

console.log(JSON.stringify({ vocabularyFiles: vocabularyFiles.length, phrases: rawPhrases.length, phraseDuplicateIds: [...phraseDuplicates], unresolvedReferences, vocabularyNeedsReview: reviewEntries, articles: migratedArticles.length }, null, 2));
