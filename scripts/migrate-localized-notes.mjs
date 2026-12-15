import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const directory = path.join(root, "content/vocabulary");
const files = readdirSync(directory).filter((file) => file.endsWith(".json") && file !== "index.json").sort();
let migrated = 0;

for (const file of files) {
  const filePath = path.join(directory, file);
  const entries = JSON.parse(readFileSync(filePath, "utf8"));
  let changed = false;
  for (const entry of entries) {
    for (const sense of entry.senses ?? []) {
      const oldNote = sense.legacyNotes?.trim();
      if (!oldNote) {
        delete sense.legacyNotes;
        continue;
      }
      sense.notes ??= {};
      const existingItalian = sense.notes.it?.text?.trim();
      if (existingItalian && existingItalian !== oldNote) {
        throw new Error(`${entry.legacyId}: esiste già una nota italiana diversa; migrazione interrotta per evitare di sovrascriverla.`);
      }
      sense.notes.it = { text: oldNote, status: sense.notes.it?.status ?? (entry.status === "reviewed" ? "reviewed" : "draft") };
      delete sense.legacyNotes;
      changed = true;
      migrated += 1;
    }
  }
  if (changed) writeFileSync(filePath, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
}

console.log(`Note migrate in italiano: ${migrated}.`);
