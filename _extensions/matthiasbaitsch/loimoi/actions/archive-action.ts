import { existsSync, walkSync } from "jsr:@std/fs@1";
import { basename, join, relative } from "jsr:@std/path@1";
import { ProductFolder } from "../product-folder.ts";
import { SourceKit } from "../source-kit.ts";
import { replacePlaceholders, studentFiles, Yaml } from "../utilities.ts";
import { ProductSheet } from "../product-sheet-maker.ts";
import { Action } from "./action.ts";

// An entry of `add`: a path, or a path with a new name
type Entry = string | Record<string, string>;

export class ArchiveAction extends Action {
  readonly add: Entry[];
  readonly collectionFolder: string; // for the entries `./path`

  constructor(settings: Yaml, collectionFolder: string) {
    super(settings);
    this.add = (settings.add ?? []) as Entry[];
    this.collectionFolder = collectionFolder;
  }

  file(sheet: ProductSheet): string {
    return `${replacePlaceholders(this.name, sheet)}.zip`;
  }

  // Zips the folder `name`, which other actions may have filled, with the files of `add`
  run(kit: SourceKit, sheet: ProductSheet, folder: ProductFolder): void {
    const name = replacePlaceholders(this.name, sheet);
    for (const entry of this.add) {
      const [source, newName] = typeof entry === "string" ? [entry, undefined] : Object.entries(entry)[0];
      const path = join(name, replacePlaceholders(newName ?? basename(source), sheet));
      const files = source.startsWith("./") ? visibleFiles : studentFiles;
      for (const file of this.sources(kit, source)) copy(file, folder, path, files);
    }
    folder.zipFolder(name);
  }

  // A leading `./` means relative to the collection folder, `/` relative to the source material folder, otherwise
  // relative to the compartments of the product
  private sources(kit: SourceKit, source: string): string[] {
    if (source.startsWith("./")) return [join(this.collectionFolder, source)];
    if (source.startsWith("/")) return [join(kit.compartments[0].rootFolder, source)];
    return kit.compartments.map((compartment) => compartment.absolutePath(source)).filter((path) => existsSync(path));
  }
}

// A folder with the files `files` lists; a file as it is, even if its name starts with `_`
function copy(source: string, folder: ProductFolder, path: string, files: (folder: string) => string[]): void {
  if (Deno.statSync(source).isDirectory) {
    for (const file of files(source)) folder.copy(file, join(path, relative(source, file)));
  } else {
    folder.copy(source, path);
  }
}

// The files below `folder` except hidden ones (e.g. `.DS_Store`): outside the source material, a leading `_` does not
// mark teacher material but e.g. Quarto files (`_extension.yml`, `_brand.yml`)
function visibleFiles(folder: string): string[] {
  return [...walkSync(folder, { includeDirs: false, skip: [/\/\.[^/]*$/] })].map((entry) => entry.path);
}
