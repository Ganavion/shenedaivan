import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicData = path.join(root, "public", "data");
const vocabSource = path.join(root, "content", "vocabulary");
const phraseSource = path.join(root, "content", "phrases");
const vocabOutput = path.join(publicData, "vocabulary");
const phraseOutput = path.join(publicData, "phrases");
for (const directory of [vocabOutput, phraseOutput]) mkdirSync(directory, { recursive: true });

function readPublished(directory) {
  return readdirSync(directory).filter((file) => file.endsWith(".json") && file !== "index.json").sort().flatMap((file) =>
    JSON.parse(readFileSync(path.join(directory, file), "utf8")).filter((entry) => entry.status === "reviewed"));
}
function publicRecord(entry) {
  if (entry.lemma) return {
    schemaVersion: 2,
    id: entry.id,
    legacyId: entry.legacyId,
    lemma: entry.lemma,
    variants: entry.variants,
    senses: entry.senses.map(({ id, categories, labels, translations, examples, notes, legacyNotes, references }) => ({ id, categories, labels, translations, examples, notes, ...(legacyNotes ? { legacyNotes } : {}), references: references.map(({ type, targetId, legacyNumber }) => ({ type, targetId, ...(legacyNumber == null ? {} : { legacyNumber }) })) })),
    status: entry.status,
  };
  return { schemaVersion: 2, id: entry.id, legacyId: entry.legacyId, shenedaivan: entry.shenedaivan, pronunciation: entry.pronunciation, translations: entry.translations, status: entry.status };
}
function writeChunks(entries, directory, outputDirectory) {
  for (const file of readdirSync(outputDirectory).filter((name) => name.endsWith(".json"))) unlinkSync(path.join(outputDirectory, file));
  const sourceFiles = readdirSync(directory).filter((file) => file.endsWith(".json") && file !== "index.json").sort();
  const activeFiles = [];
  for (const file of sourceFiles) {
    const chunk = JSON.parse(readFileSync(path.join(directory, file), "utf8")).filter((entry) => entry.status === "reviewed").map(publicRecord);
    writeFileSync(path.join(outputDirectory, file), `${JSON.stringify(chunk, null, 2)}\n`);
    if (chunk.length) activeFiles.push(file);
  }
  return activeFiles;
}

const vocabulary = readPublished(vocabSource);
const phrases = readPublished(phraseSource);
const vocabularyFiles = writeChunks(vocabulary, vocabSource, vocabOutput);
const phraseFiles = writeChunks(phrases, phraseSource, phraseOutput);
const vocabularyByLetter = {};
for (const file of vocabularyFiles) {
  const entries = JSON.parse(readFileSync(path.join(vocabOutput, file), "utf8"));
  for (const letter of new Set(entries.map((entry) => entry.lemma.text.trim().charAt(0).toLocaleUpperCase("it")).filter(Boolean))) {
    (vocabularyByLetter[letter] ??= []).push(file);
  }
}
writeFileSync(path.join(publicData, "manifest.json"), `${JSON.stringify({ vocabulary: vocabularyFiles, vocabularyByLetter, phrases: phraseFiles }, null, 2)}\n`, "utf8");
for (const source of ["languages.json", "taxonomies/lexical-categories.json", "taxonomies/lexical-labels.json"]) {
  const destination = path.join(publicData, source);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, readFileSync(path.join(root, "content", source)));
}
