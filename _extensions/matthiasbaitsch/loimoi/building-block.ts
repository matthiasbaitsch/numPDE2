import { join } from "jsr:@std/path@1";
import { Folder } from "./folder.ts";
import { readYaml, Yaml } from "./utilities.ts";

export class BuildingBlock extends Folder {
  readonly title?: string;
  readonly groupTitle?: string;
  readonly standalone: boolean; // not part of a series, e.g. course slides: only in products that name it

  constructor(rootFolder: string, path: string) {
    super(rootFolder, path);
    const about = mergeYamlAlongPath(rootFolder, path, "_about.yml");
    this.title = about["block-title"] as string | undefined;
    this.groupTitle = about["group-title"] as string | undefined;
    this.standalone = (about.standalone ?? false) as boolean;
  }
}

// Merges the files with the given name from `rootFolder` down to `rootFolder/path`; later ones override earlier ones
function mergeYamlAlongPath(rootFolder: string, path: string, fileName: string): Yaml {
  let folder = rootFolder;
  let merged = readYaml(join(folder, fileName));
  for (const part of path.split("/")) {
    folder = join(folder, part);
    merged = { ...merged, ...readYaml(join(folder, fileName)) };
  }
  return merged;
}
