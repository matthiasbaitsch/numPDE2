import { existsSync, walkSync } from "jsr:@std/fs@1";
import { basename, join, relative } from "jsr:@std/path@1";
import { ItemFolder } from "../item-folder.ts";
import { SourceKit } from "../source-kit.ts";
import { replacePlaceholders, studentFiles, Yaml } from "../utilities.ts";
import { Action } from "./action.ts";

// An entry of `add`: a path, or a path with a new name
type Entry = string | Record<string, string>;

export class ArchiveAction extends Action {
  readonly name: string;
  readonly add: Entry[];
  readonly collectionFolder: string; // for the entries `./path`

  constructor(settings: Yaml, collectionFolder: string) {
    super(settings);
    this.name = settings.name as string;
    this.add = (settings.add ?? []) as Entry[];
    this.collectionFolder = collectionFolder;
  }

  files(_kit: SourceKit, sheet: Record<string, string>): string[] {
    return [`${replacePlaceholders(this.name, sheet)}.zip`];
  }

  // Zips the folder `name`, which other actions may have filled, with the files of `add`
  run(kit: SourceKit, sheet: Record<string, string>, folder: ItemFolder): void {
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
  // relative to the subfolders of the item
  private sources(kit: SourceKit, source: string): string[] {
    if (source.startsWith("./")) return [join(this.collectionFolder, source)];
    if (source.startsWith("/")) return [join(kit.subfolders[0].rootFolder, source)];
    return kit.subfolders.map((subfolder) => subfolder.absolutePath(source)).filter((path) => existsSync(path));
  }
}

// A folder with the files `files` lists; a file as it is, even if its name starts with `_`
function copy(source: string, folder: ItemFolder, path: string, files: (folder: string) => string[]): void {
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
