import { ensureDirSync, existsSync, walkSync } from "jsr:@std/fs@1";
import { dirname, relative } from "jsr:@std/path@1";
import { ItemFolder } from "../item-folder.ts";
import { SourceKit } from "../source-kit.ts";
import { QmdDocument } from "../qmd-document.ts";
import { notForStudents, replacePlaceholders, studentFiles, Yaml } from "../utilities.ts";
import { ItemSheet } from "../item-sheet-maker.ts";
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

  file(sheet: ItemSheet): string {
    return `${replacePlaceholders(this.name, sheet)}.qmd`;
  }

  run(kit: SourceKit, sheet: ItemSheet, folder: ItemFolder): void {
    const links = Object.entries(this.links).map(([label, file]) => [
      replacePlaceholders(label, sheet),
      replacePlaceholders(file, sheet),
    ]);
    const doc = this.document(kit.document(), kit, sheet, Object.fromEntries(links));
    const name = replacePlaceholders(this.name, sheet);
    const file = folder.path(`${name}.qmd`);
    ensureDirSync(dirname(file));
    doc.write(file);
    const target = folder.sub(dirname(name));
    copyImages(doc, kit, target);
    copyFolders(kit, target, this.copyFolders, this.process.includes("exercise-scaffold"));
  }
}

// The folders `names` of the subfolders next to the written file, also into work files. Folders with a special
// meaning, neither of them into work files: `src/` holds the code of the solution, copied; `zip/<name>/` is an extra
// download, becomes `<name>.zip`, with its empty folders
function copyFolders(kit: SourceKit, folder: ItemFolder, names: string[], workFiles: boolean): void {
  const zips: Record<string, Record<string, Uint8Array>> = {};
  for (const [path, source] of folderFiles(kit, [...names, "src", "zip"])) {
    const [top, name] = path.split("/");
    if (top === "zip") {
      zips[name] ??= {};
      zips[name][relative("zip", path)] = Deno.readFileSync(source);
    } else if (top !== "src" || !workFiles) {
      folder.copy(source, path);
    }
  }
  for (const path of emptyZipFolders(kit)) {
    const name = path.split("/")[0];
    zips[name] ??= {};
    zips[name][path] = new Uint8Array();
  }
  if (!workFiles) {
    for (const [name, files] of Object.entries(zips)) folder.zip(files, `${name}.zip`);
  }
}

// Images referenced with a relative path, e.g. `![](images/sequence.svg)`, copied next to the written file
function copyImages(doc: QmdDocument, kit: SourceKit, folder: ItemFolder): void {
  for (const [, target] of doc.text().matchAll(/!\[.*?\]\((.*?)\)/g)) {
    const image = imagePath(target);
    if (!image.includes("://") && !image.startsWith("/")) {
      const source = kit.subfolders.map((subfolder) => subfolder.absolutePath(image)).find((path) =>
        existsSync(path)
      );
      if (source === undefined) throw new Error(`Image not found: ${image}`);
      folder.copy(source, image);
    }
  }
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

// The folders in `zip/` of the subfolders with nothing for students in them (e.g. only a `.gitkeep`), relative to
// `zip/` and ending with `/`, so they stay in the zip as empty folders
function emptyZipFolders(kit: SourceKit): string[] {
  return kit.subfolders.flatMap((subfolder) => {
    const root = subfolder.absolutePath("zip");
    if (!existsSync(root)) return [];
    const folders = [...walkSync(root, { includeFiles: false, skip: [notForStudents] })].map((entry) => entry.path);
    const empty = folders.filter((path) => [...walkSync(path, { skip: [notForStudents] })].length === 1);
    return empty.filter((path) => path !== root).map((path) => `${relative(root, path)}/`);
  });
}
