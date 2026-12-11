import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicData = path.join(root, "public", "data");
const vocabSource = path.join(root, "content", "vocabulary");
const phraseSource = path.join(root, "content", "phrases");
const vocabOutput = path.join(publicData, "vocabulary");
const phraseOutput = path.join(publicData, "phrases");

for (const directory of [vocabOutput, phraseOutput]) mkdirSync(directory, { recursive: true });

const vocabularyFiles = readdirSync(vocabSource).filter((file) => file.endsWith(".json")).sort();
const phraseFiles = readdirSync(phraseSource).filter((file) => file.endsWith(".json")).sort();

for (const file of vocabularyFiles) copyFileSync(path.join(vocabSource, file), path.join(vocabOutput, file));
for (const file of phraseFiles) copyFileSync(path.join(phraseSource, file), path.join(phraseOutput, file));

const vocabularyByLetter = {};
for (const file of vocabularyFiles) {
  const entries = JSON.parse(readFileSync(path.join(vocabSource, file), "utf8"));
  const letters = new Set(entries.map((entry) => entry.sh?.trim()?.charAt(0)?.toLocaleUpperCase("it")).filter(Boolean));
  for (const letter of letters) (vocabularyByLetter[letter] ??= []).push(file);
}

writeFileSync(
  path.join(publicData, "manifest.json"),
  `${JSON.stringify({ vocabulary: vocabularyFiles, vocabularyByLetter, phrases: phraseFiles }, null, 2)}\n`,
  "utf8",
);
