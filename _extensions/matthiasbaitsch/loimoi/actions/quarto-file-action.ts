import { ensureDirSync, existsSync } from "jsr:@std/fs@1";
import { dirname, relative } from "jsr:@std/path@1";
import { ItemFolder } from "../item-folder.ts";
import { SourceKit } from "../source-kit.ts";
import { QmdDocument } from "../qmd-document.ts";
import { replacePlaceholders, studentFiles, Yaml } from "../utilities.ts";
import { DocumentAction } from "./document-action.ts";

export class QuartoFileAction extends DocumentAction {
  readonly links: Record<string, string>; // label → file for `insert-links-page`, with placeholders
  readonly teacherLinkPagesLabel?: string; // label on the teacher link pages, with placeholders
  readonly copyFolders: string[]; // folders of the subfolders copied next to the written file (`copy-folders`)

  constructor(settings: Yaml, copyFolders: string[]) {
    super(settings);
    this.links = (settings.links ?? {}) as Record<string, string>;
    this.teacherLinkPagesLabel = settings["teacher-link-pages-label"] as string | undefined;
    this.copyFolders = copyFolders;
  }

  files(_kit: SourceKit, sheet: Record<string, string>): string[] {
    return [`${replacePlaceholders(this.name, sheet)}.qmd`];
  }

  run(kit: SourceKit, sheet: Record<string, string>, folder: ItemFolder): void {
    const links = Object.entries(this.links).map(([label, file]) => [
      replacePlaceholders(label, sheet),
      replacePlaceholders(file, sheet),
    ]);
    const [path] = this.files(kit, sheet);
    const doc = withDownloadUrls(this.document(kit.document(), kit, sheet, Object.fromEntries(links)), folder.url);
    const file = folder.path(path);
    ensureDirSync(dirname(file));
    doc.write(file);
    const target = folder.sub(dirname(path));
    copyImages(doc, kit, target);
    copyFolders(kit, target, this.copyFolders, this.process.includes("exercise-scaffold"));
  }
}

// The folders `names` of the subfolders next to the written file, also into work files; `src/` with the code of the
// solution, not into work files
function copyFolders(kit: SourceKit, folder: ItemFolder, names: string[], workFiles: boolean): void {
  for (const [path, source] of folderFiles(kit, workFiles ? names : [...names, "src"])) folder.copy(source, path);
}

// Images referenced with a relative path, e.g. `![](images/sequence.svg)`, copied next to the written file
function copyImages(doc: QmdDocument, kit: SourceKit, folder: ItemFolder): void {
  for (const [, target] of doc.text().matchAll(/!\[.*?\]\((.*?)\)/g)) {
    const image = imagePath(target);
    if (isRelative(image)) {
      const source = kit.subfolders.map((subfolder) => subfolder.absolutePath(image)).find((path) =>
        existsSync(path)
      );
      if (source === undefined) throw new Error(`Image not found: ${image}`);
      folder.copy(source, image);
    }
  }
}

// Relative links to zips, the downloads, made absolute, as a downloaded PDF has no zip next to it; relative to the item
// folder, on the site at `url`, also in a Quarto file in a project folder; nothing without `url`
function withDownloadUrls(doc: QmdDocument, url: string | undefined): QmdDocument {
  if (url === undefined) return doc;
  const absolute = (line: string) =>
    line.replace(
      /\]\((.*?)\)/g,
      (link, target) => target.endsWith(".zip") && isRelative(target) ? `](${new URL(target, `${url}/`)})` : link,
    );
  return new QmdDocument(doc.header, doc.nodes.map((node) => node.transformText(absolute)));
}

function isRelative(path: string): boolean {
  return !path.includes("://") && !path.startsWith("/");
}

// The path from what stands in an image's parentheses, without a title after it (`"…"`, `'…'`) and without `<…>`
function imagePath(target: string): string {
  return target.replace(/\s+["'].*/, "").trim().replace(/^<(.*)>$/, "$1");
}

// The files in the folders `names` of every subfolder as pairs (e.g. `data/fibonacci.csv`, absolute path), copied next
// to the written file so code like `read.csv("data/…")` runs there. Pairs, not a record: two subfolders may have a
// file with the same path
function folderFiles(kit: SourceKit, names: string[]): [string, string][] {
  return kit.subfolders.flatMap((subfolder) => {
    const root = subfolder.absolutePath();
    const folders = names.map((name) => subfolder.absolutePath(name)).filter((path) => existsSync(path));
    return folders.flatMap(studentFiles).map((source): [string, string] => [relative(root, source), source]);
  });
}
