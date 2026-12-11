import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vocabularyDir = path.join(root, "content", "vocabulary");
const phrasesDir = path.join(root, "content", "phrases");
const articlesDir = path.join(root, "content", "articles");

for (const directory of [vocabularyDir, phrasesDir, articlesDir]) {
  mkdirSync(directory, { recursive: true });
}

function plainText(file) {
  return execFileSync("/usr/bin/textutil", ["-convert", "txt", "-stdout", file], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
}

function splitTopLevel(source, delimiter = ",") {
  const parts = [];
  let start = 0;
  let square = 0;
  let round = 0;
  let curly = 0;
  let inString = false;
  let escaped = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      continue;
    }

    if (character === '"') inString = true;
    else if (character === "[") square += 1;
    else if (character === "]") square -= 1;
    else if (character === "(") round += 1;
    else if (character === ")") round -= 1;
    else if (character === "{") curly += 1;
    else if (character === "}") curly -= 1;
    else if (
      character === delimiter &&
      square === 0 &&
      round === 0 &&
      curly === 0
    ) {
      parts.push(source.slice(start, index).trim());
      start = index + 1;
    }
  }

  const last = source.slice(start).trim();
  if (last) parts.push(last);
  return parts;
}

function extractCalls(source, typeName) {
  const records = [];
  const marker = `${typeName}(`;
  let cursor = 0;

  while (cursor < source.length) {
    const start = source.indexOf(marker, cursor);
    if (start < 0) break;

    let depth = 1;
    let inString = false;
    let escaped = false;
    let end = start + marker.length;

    for (; end < source.length; end += 1) {
      const character = source[end];
      if (inString) {
        if (escaped) escaped = false;
        else if (character === "\\") escaped = true;
        else if (character === '"') inString = false;
        continue;
      }

      if (character === '"') inString = true;
      else if (character === "(") depth += 1;
      else if (character === ")") {
        depth -= 1;
        if (depth === 0) break;
      }
    }

    if (depth !== 0) {
      throw new Error(`Chiamata ${typeName}( senza parentesi di chiusura a offset ${start}`);
    }
    records.push(source.slice(start + marker.length, end));
    cursor = end + 1;
  }

  return records;
}

function parseSwiftString(raw) {
  const value = raw.trim();
  if (!value.startsWith('"') || !value.endsWith('"')) {
    throw new Error(`Stringa Swift non riconosciuta: ${value.slice(0, 60)}`);
  }

  let result = "";
  for (let index = 1; index < value.length - 1; index += 1) {
    const character = value[index];
    if (character !== "\\") {
      result += character;
      continue;
    }

    index += 1;
    const escape = value[index];
    if (escape === "u" && value[index + 1] === "{") {
      const close = value.indexOf("}", index + 2);
      if (close < 0) throw new Error(`Escape Unicode non chiuso: ${value}`);
      result += String.fromCodePoint(parseInt(value.slice(index + 2, close), 16));
      index = close;
      continue;
    }

    const escapes = { "0": "\0", "t": "\t", "n": "\n", "r": "\r", '"': '"', "\\": "\\" };
    result += Object.hasOwn(escapes, escape) ? escapes[escape] : escape;
  }
  return result;
}

function parseArray(raw, parseItem) {
  const value = raw.trim();
  if (!value.startsWith("[") || !value.endsWith("]")) return [];
  const inner = value.slice(1, -1).trim();
  return inner ? splitTopLevel(inner).map(parseItem) : [];
}

function parseCall(raw, typeName, sourceName, index) {
  const fields = {};
  for (const part of splitTopLevel(raw)) {
    const match = part.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*([\s\S]*)$/);
    if (!match) throw new Error(`Campo non riconosciuto in ${sourceName}: ${part}`);
    fields[match[1]] = match[2].trim();
  }

  const stringField = (name) =>
    fields[name] === undefined ? "" : parseSwiftString(fields[name]);

  if (typeName === "Fal") {
    if (!fields.sh || !fields.it || !fields.en) {
      throw new Error(`Voce Fal incompleta in ${sourceName}, record ${index + 1}`);
    }
    return {
      id: `${sourceName}-${String(index + 1).padStart(5, "0")}`,
      sh: stringField("sh"),
      it: stringField("it"),
      en: stringField("en"),
      faukon: parseArray(fields.faukon ?? "[]", (item) => Number(item.trim())),
      pinji: stringField("pinji"),
      falsevion: stringField("falsevion"),
      grammarTypes: parseArray(fields.grammarTypes ?? "[]", (item) =>
        item.trim().replace(/^\./, ""),
      ),
      source: sourceName,
    };
  }

  if (!fields.sh || !fields.it || !fields.en) {
    throw new Error(`Voce Fauka incompleta in ${sourceName}, record ${index + 1}`);
  }
  const sourceId = fields.id ? Number(fields.id) : index;
  return {
    id: `${sourceName}-${String(sourceId).padStart(5, "0")}`,
    sh: stringField("sh"),
    it: stringField("it"),
    en: stringField("en"),
    pinji: stringField("pinji"),
    source: sourceName,
  };
}

function writeJson(file, value) {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function titleFromFilename(file) {
  const known = {
    graAccenti: "Accenti",
    graAggettivi: "Aggettivi",
    graAvverbi: "Avverbi",
    graIntroduzione: "Introduzione",
    graNomi: "Nomi",
    graNumeri: "Numeri",
    graPosposizioni: "Posposizioni",
    graVerbi: "Verbi",
    fraAnimali: "Animali",
    fraBialunTamis: "Bialun Tamis",
    fraCorrelativi: "Correlativi",
    fraGeografia: "Geografia",
    fraPronomPers: "Pronomi personali",
    fraZodiaco: "Zodiaco",
    stoDiannedian: "Diannedian",
    stoVlad: "Vlad",
  };
  return known[file] ?? file.replace(/([a-z])([A-Z])/g, "$1 $2");
}

const rootFiles = readdirSync(root);
let vocabularyCount = 0;
let phraseCount = 0;
const vocabularyFiles = rootFiles.filter((file) => /^daivan.*\.rtf$/i.test(file) || file === "aaa.rtf");

for (const file of vocabularyFiles) {
  const sourceName = path.basename(file, ".rtf");
  const calls = extractCalls(plainText(path.join(root, file)), "Fal");
  if (calls.length === 0) continue;
  const records = calls.map((call, index) => parseCall(call, "Fal", sourceName, index));
  writeJson(path.join(vocabularyDir, `${sourceName}.json`), records);
  vocabularyCount += records.length;
}

for (const file of rootFiles.filter((candidate) => /^faukon.*\.rtf$/i.test(candidate))) {
  const sourceName = path.basename(file, ".rtf");
  const calls = extractCalls(plainText(path.join(root, file)), "Fauka");
  const records = calls.map((call, index) => parseCall(call, "Fauka", sourceName, index));
  writeJson(path.join(phrasesDir, `${sourceName}.json`), records);
  phraseCount += records.length;
}

const grammarFiles = readdirSync(path.join(root, "gra")).filter((file) => file.endsWith(".rtf"));
const articles = [];
for (const file of grammarFiles) {
  const sourceName = path.basename(file, ".rtf");
  const slug = sourceName
    .replace(/([a-z])([A-Z])/g, "$1-$2")
    .toLowerCase();
  const group = sourceName.startsWith("gra")
    ? "grammatica"
    : sourceName.startsWith("sto")
      ? "racconti"
      : "approfondimenti";
  const body = plainText(path.join(root, "gra", file))
    .replace(/^\s+/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const markdownFile = `${slug}.md`;
  writeFileSync(path.join(articlesDir, markdownFile), `${body}\n`, "utf8");
  articles.push({
    slug,
    title: titleFromFilename(sourceName),
    group,
    source: `gra/${file}`,
    file: markdownFile,
  });
}

writeJson(path.join(articlesDir, "index.json"), articles);
console.log(
  `Importati ${vocabularyCount} lemmi, ${phraseCount} frasi e ${articles.length} testi. ` +
    "Gli RTF originali sono rimasti intatti.",
);
