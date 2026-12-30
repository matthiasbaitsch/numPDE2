// Quarto runs this in the folder of one year of term papers, before rendering: puts each topic into the template. Works
// on its own, without collections and recipes

import { copySync, ensureDirSync, existsSync } from "jsr:@std/fs@1";
import { dirname, join } from "jsr:@std/path@1";
import { stringify as stringifyYaml } from "jsr:@std/yaml@1";
import { splitHeader } from "./qmd-parser.ts";
import { readYaml, Yaml } from "./utilities.ts";

const settingsFile = "_term-papers.yml";
const shelf = "c";

const settings = readYaml(settingsFile);
for (const key of ["pool", "template", "topics"]) {
  if (settings[key] === undefined) throw new Error(`No value for ${key} in ${settingsFile}`);
}
const pool = settings.pool as string;
const topics = settings.topics as string[];
const template = Deno.readTextFileSync(settings.template as string);
const overview: string[] = []; // an entry per topic, as in the short list
const shortList: string[] = [];

if (existsSync(shelf)) Deno.removeSync(shelf, { recursive: true });
Deno.mkdirSync(shelf);
topics.forEach((topic, i) => {
  const { header, body } = splitHeader(Deno.readTextFileSync(join(pool, `${topic}.qmd`)));
  const name = `${String(i + 1).padStart(2, "0")}-${topic}`;
  const values = { ...settings.values as Yaml, ...header, name };
  Deno.writeTextFileSync(join(shelf, `${name}.qmd`), termPaper(topic, body, values));
  copyImages(body);
  if (settings.overview !== undefined) overview.push(fill(settings.overview as string, topic, values));
  if (settings["short-list"] !== undefined) shortList.push(fill(settings["short-list"] as string, topic, values));
});
if (overview.length > 0) Deno.writeTextFileSync(join(shelf, "overview.html"), `<ol>\n${overview.join("\n")}\n</ol>\n`);
if (shortList.length > 0) Deno.writeTextFileSync(join(shelf, "short-list.txt"), `${shortList.join("\n")}\n`);

// The template with the text of the topic and the values filled in, the title in the header
function termPaper(topic: string, content: string, values: Yaml): string {
  if (values.title === undefined) throw new Error(`Topic ${topic}: no title`);
  const { header, body } = splitHeader(template);
  if (!/^\$\{content\}$/m.test(body)) throw new Error(`No line \${content} in ${settings.template}`);
  const text = body.replace(/^\$\{content\}$/m, () => content.trimEnd());
  return fill(`---\n${stringifyYaml({ title: values.title, ...header })}---\n\n${text}`, topic, values);
}

// Each `${key}` replaced by its value; a list as Markdown list if it stands alone on its line, otherwise with commas
function fill(text: string, topic: string, values: Yaml): string {
  const value = (key: string) => {
    if (values[key] === undefined) throw new Error(`Topic ${topic}: no value for \${${key}}`);
    return [values[key]].flat();
  };
  return text
    .replace(/^\$\{([\w-]+)\}$/gm, (_, key) => {
      const items = value(key);
      return Array.isArray(values[key]) ? items.map((item) => `- ${item}`).join("\n") : String(items[0]);
    })
    .replace(/\$\{([\w-]+)\}/g, (_, key) => value(key).join(", "));
}

// The images the topic references, relative to the pool, next to the written file
function copyImages(body: string): void {
  for (const [, image] of body.matchAll(/!\[.*?\]\(([^)\s]+)/g)) {
    if (!image.includes("://")) {
      ensureDirSync(dirname(join(shelf, image)));
      copySync(join(pool, image), join(shelf, image), { overwrite: true });
    }
  }
}
