import { join } from "jsr:@std/path@1";
import { Folder } from "./folder.ts";
import { readYaml, Yaml } from "./utilities.ts";

export class BuildingBlock extends Folder {
  readonly title?: string;
  readonly partTitle?: string;
  readonly standalone: boolean; // not part of a series, e.g. course slides: only in items that name it

  constructor(rootFolder: string, path: string) {
    super(rootFolder, path);
    const about = mergeAboutAlongPath(rootFolder, path);
    this.title = about["block-title"] as string | undefined;
    this.partTitle = about["part-title"] as string | undefined;
    this.standalone = (about.standalone ?? false) as boolean;
  }
}

const aboutKeys = ["block-title", "part-title", "standalone"];

// Merges the `_about.yml` files from `rootFolder` down to `rootFolder/path`; later ones override earlier ones
function mergeAboutAlongPath(rootFolder: string, path: string): Yaml {
  let folder = rootFolder;
  let merged = readAbout(folder);
  for (const part of path.split("/")) {
    folder = join(folder, part);
    merged = { ...merged, ...readAbout(folder) };
  }
  return merged;
}

// The `_about.yml` of `folder`, empty without; a key not in `aboutKeys` is an error
function readAbout(folder: string): Yaml {
  const file = join(folder, "_about.yml");
  const about = readYaml(file);
  const wrong = Object.keys(about).filter((key) => !aboutKeys.includes(key));
  if (wrong.length > 0) throw new Error(`Settings not allowed in ${file}: ${wrong.join(", ")}`);
  return about;
}
