import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(root, "../content/vocabulary");
const output = path.join(root, "index.html");
const publicOutput = path.resolve(root, "../public/gioca/index.html");
const template = await readFile(path.join(root, "src/template.html"), "utf8");
const files = (await readdir(source)).filter((name) => name.endsWith(".json")).sort();
const contents = await Promise.all(files.map((name) => readFile(path.join(source, name), "utf8")));
const vocabulary = contents.flatMap((content) => JSON.parse(content));
const embedded = JSON.stringify(vocabulary).replaceAll("<", "\\u003c");
await mkdir(root, { recursive: true });
const page = template.replace("/* INLINE_VOCABULARY */", `window.SHENEDAIVAN_VOCABULARY = ${embedded};`);
await mkdir(path.dirname(publicOutput), { recursive: true });
await Promise.all([writeFile(output, page), writeFile(publicOutput, page)]);
console.log(`Creati ${output} e ${publicOutput} con ${vocabulary.length.toLocaleString("it-IT")} voci.`);
