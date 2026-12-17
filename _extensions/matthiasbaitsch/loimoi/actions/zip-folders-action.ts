import { walkSync } from "jsr:@std/fs@1";
import { basename, dirname, join, relative } from "jsr:@std/path@1";
import { ItemFolder } from "../item-folder.ts";
import { SourceKit } from "../source-kit.ts";
import { notForStudents, studentFiles, Yaml } from "../utilities.ts";
import { Action } from "./action.ts";

// Each folder `<name>/` in the folder `from` of the subfolders zipped into `<name>.zip` in the item folder, e.g. the
// extra downloads in `zip/`
export class ZipFoldersAction extends Action {
  readonly from: string; // folder in the subfolders, e.g. `zip`

  constructor(settings: Yaml) {
    super(settings);
    if (settings.provides !== undefined) throw new Error("zip-folders writes several files and provides nothing");
    this.from = settings.from as string;
  }

  files(kit: SourceKit, _sheet: Record<string, string>): string[] {
    return this.folders(kit).map((path) => `${basename(path)}.zip`);
  }

  run(kit: SourceKit, _sheet: Record<string, string>, folder: ItemFolder): void {
    for (const path of this.folders(kit)) folder.zip(zipContent(path), `${basename(path)}.zip`);
  }

  // The folders in `from` of the subfolders, absolute; error for a file there or a folder name in two building blocks
  private folders(kit: SourceKit): string[] {
    const pattern = join(this.from, "*");
    const files = kit.files(pattern, { absolute: true }).filter((path) => !notForStudents.test(path));
    if (files.length > 0) throw new Error(`Only folders are zipped, not a file in ${this.from}: ${files[0]}`);
    const folders = kit.folders(pattern, { absolute: true }).filter((path) => !notForStudents.test(path));
    const names = folders.map((path) => basename(path));
    const twice = folders.find((path, i) => names.indexOf(basename(path)) !== i);
    if (twice !== undefined) throw new Error(`A folder of the same name in another building block: ${twice}`);
    return folders;
  }
}

// The files for students in the folder `path`, and its folders without such files as empty entries (e.g. with only a
// `.gitkeep`), all under the folder's name
function zipContent(path: string): Record<string, Uint8Array> {
  const root = dirname(path);
  const files = studentFiles(path).map((file): [string, Uint8Array] => [relative(root, file), Deno.readFileSync(file)]);
  const emptyFolders = [...walkSync(path, { includeFiles: false, skip: [notForStudents] })]
    .filter((entry) => studentFiles(entry.path).length === 0)
    .map((entry): [string, Uint8Array] => [`${relative(root, entry.path)}/`, new Uint8Array()]);
  return Object.fromEntries([...files, ...emptyFolders]);
}
