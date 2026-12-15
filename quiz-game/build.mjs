import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(root, "../content/vocabulary");
const output = path.join(root, "index.html");
const publicOutput = path.resolve(root, "../public/gioca/index.html");
const template = await readFile(path.join(root, "src/template.html"), "utf8");
const gameScript = await readFile(path.join(root, "src/game.js"), "utf8");
const messages = JSON.parse(await readFile(path.join(root, "src/messages.json"), "utf8"));
const grammarQuiz = JSON.parse(await readFile(path.resolve(root, "../content/quiz/grammar.json"), "utf8"));
const files = (await readdir(source)).filter((name) => name.endsWith(".json")).sort();
const contents = await Promise.all(files.map((name) => readFile(path.join(source, name), "utf8")));
const vocabulary = contents.flatMap((content) => JSON.parse(content)).filter((entry) => entry.status === "reviewed").map((entry) => ({
  id: entry.legacyId,
  sh: entry.lemma.text,
  it: entry.senses.map((sense) => sense.translations?.it?.text ?? "").filter(Boolean).join("; "),
  en: entry.senses.map((sense) => sense.translations?.en?.text ?? "").filter(Boolean).join("; "),
  falsevion: entry.variants.map((variant) => variant.text).join(", "),
  pinji: entry.senses.map((sense) => sense.notes?.it?.text ?? "").filter(Boolean).join("\n"),
  grammarTypes: [...new Set(entry.senses.flatMap((sense) => sense.legacyCategoryCodes ?? []))],
  faukon: entry.senses.flatMap((sense) => sense.references.map((reference) => reference.legacyNumber).filter(Number.isInteger)),
}));
const embedded = JSON.stringify(vocabulary).replaceAll("<", "\\u003c");
await mkdir(root, { recursive: true });
const gameData = `window.SHENEDAIVAN_GAME_MESSAGES = ${JSON.stringify(messages).replaceAll("<", "\\u003c")}; window.SHENEDAIVAN_GRAMMAR_QUIZ = ${JSON.stringify(grammarQuiz).replaceAll("<", "\\u003c")};`;
const page = template
  .replace("/* INLINE_VOCABULARY */", `window.SHENEDAIVAN_VOCABULARY = ${embedded};`)
  .replace("/* INLINE_GAME_DATA */", gameData)
  .replace("/* INLINE_GAME_SCRIPT */", gameScript);
await mkdir(path.dirname(publicOutput), { recursive: true });
await Promise.all([writeFile(output, page), writeFile(publicOutput, page)]);
console.log(`Creati ${output} e ${publicOutput} con ${vocabulary.length.toLocaleString("it-IT")} voci.`);
