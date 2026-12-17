import { existsSync } from "jsr:@std/fs@1";
import { basename, join } from "jsr:@std/path@1";
import { Configuration } from "./configuration.ts";
import { Conventions } from "./conventions.ts";
import { Recipe } from "./recipe.ts";
import { CollectionSettings, CourseSettings, ItemSettings } from "./settings.ts";
import { ancestors, builtInConfigFile, configFile, readYaml, Yaml } from "./utilities.ts";

export class SettingsResolver {
  readonly learningMaterialFolder: string;
  private course?: CourseSettings; // resolved when first needed

  constructor(learningMaterialFolder: string) {
    this.learningMaterialFolder = learningMaterialFolder;
  }

  courseSettings(): CourseSettings {
    if (this.course === undefined) {
      const configuration = Configuration.read(this.learningMaterialFolder);
      this.course = {
        shelfName: configuration.getString("shelf"),
        site: configuration.getOptionalString("site") ?? gitHubPages(this.learningMaterialFolder),
        sourceMaterialFolder: this.sourceMaterialFolder(configuration.getOptionalString("source-material")),
      };
    }
    return this.course;
  }

  collectionSettings(folder: string): CollectionSettings {
    const name = basename(folder);
    const configuration = Configuration.read(folder);
    const itemSettings = SettingsResolver.itemSettings(configuration.itemConfigurations());
    const eachItem = configuration.eachItem();
    const subfolderName = configuration.getString("subfolder", Conventions.subfolderName(name));
    const parameters = configuration.getRecord("parameters");
    const copyFolders = configuration.getStrings("copy-folders");
    const recipe = Recipe.read(configuration.getString("recipe"), folder, parameters, copyFolders);
    const quarto = quartoConfig(folder);
    const project = (quarto.project ?? {}) as Yaml;
    const book = (quarto.book ?? {}) as Yaml;
    const outputPath = (project["output-dir"] ?? ".") as string;
    if (recipe.pdfActions().length > 0) checkPostRender(project, folder);
    const lang = configuration.getString("lang", (quarto.lang as string | undefined) ?? Conventions.lang(name) ?? "en");
    const course = this.courseSettings();
    const outputUrl = siteUrl(course.site, outputPath);

    return {
      baseNamePattern: eachItem.getString("base-name"),
      book: project.type === "book",
      bookTitle: (book.title as string | undefined) ?? name,
      firstNumber: configuration.getNumber("first-number"),
      folderNamePattern: eachItem.getString("folder-name"),
      fullTitlePattern: eachItem.getOptionalString("full-title"),
      items: itemSettings,
      linkFormat: configuration.getString("link-format"),
      namePattern: eachItem.getString("name"),
      outputFolder: join(folder, outputPath),
      outputUrl,
      recipe,
      shelfFolder: join(folder, course.shelfName),
      shelfUrl: outputUrl === undefined ? undefined : `${outputUrl}/${course.shelfName}`,
      site: course.site ?? "site-not-set",
      sourceMaterialFolder: course.sourceMaterialFolder,
      subfolderName,
      words: words(lang, folder),
    };
  }

  // `path` relative to the learning material folder, otherwise found upward by its conventional names
  private sourceMaterialFolder(path: string | undefined): string {
    if (path === undefined) {
      return resolve(Conventions.sourceMaterialNames(), this.learningMaterialFolder);
    }
    const folder = join(this.learningMaterialFolder, path);
    if (!existsSync(folder)) throw new Error(`source-material in _loimoi.yml: no folder ${folder}`);
    return folder;
  }

  // The settings of each item, undefined without items
  private static itemSettings(configurations: Configuration[] | undefined): ItemSettings[] | undefined {
    return configurations?.map((configuration) => new ItemSettings(configuration));
  }
}

// Upward from `folder`, the first folder containing one of `names`; error if none or several in the same folder;
// exported for its test
export function resolve(names: string[], folder: string): string {
  const matches = ancestors(folder)
    .map((folder) => names.map((name) => join(folder, name)).filter((path) => existsSync(path)))
    .find((found) => found.length > 0) ?? [];
  if (matches.length !== 1) {
    throw new Error(`Expected one of ${names.join(", ")} upward from ${folder}, found ${matches.length}`);
  }
  return matches[0];
}

// The built-in words in `lang`, own ones override them one by one
function words(lang: string, folder: string): Record<string, string> {
  const path = `words/${lang}.yml`;
  return { ...readYaml(builtInConfigFile(path)), ...readYaml(configFile(path, folder)) } as Record<string, string>;
}

// The Quarto configuration of the project in `folder` as Quarto resolves it (with `metadata-files`)
function quartoConfig(folder: string): Yaml {
  const output = new Deno.Command("quarto", { args: ["inspect"], cwd: folder }).outputSync();
  if (!output.success) {
    throw new Error(`quarto inspect failed in ${folder}: ${new TextDecoder().decode(output.stderr)}`);
  }
  return JSON.parse(new TextDecoder().decode(output.stdout)).config as Yaml;
}

// Only Quarto can start the script that makes the PDFs
function checkPostRender(project: Yaml, folder: string): void {
  const scripts = [project["post-render"] ?? []].flat() as string[];
  if (!scripts.some((script) => script.endsWith("loimoi/post-render.ts"))) {
    throw new Error(`pdf: true in ${folder} needs post-render: …/loimoi/post-render.ts in the Quarto configuration`);
  }
}

// The URL of the output folder: the first folder in `outputPath` is the one published at `site`, the rest the path in the
// URL, `../../__output/exercises` → `<site>/exercises`; undefined without `site` or if there is no such folder
function siteUrl(site: string | undefined, outputPath: string): string | undefined {
  const folders = outputPath.split("/").filter((name) => !["", ".", ".."].includes(name));
  return site === undefined || folders.length === 0 ? undefined : [site, ...folders.slice(1)].join("/");
}

// `git@github.com:user/repo.git` or `https://github.com/user/repo` → `https://user.github.io/repo`;
// undefined without Git or without a GitHub remote
function gitHubPages(folder: string): string | undefined {
  try {
    const output = new Deno.Command("git", { args: ["remote", "get-url", "origin"], cwd: folder }).outputSync();
    const url = new TextDecoder().decode(output.stdout).trim();
    const match = url.match(/github\.com[:/]([^/]+)\/(.+?)(\.git)?$/);
    return output.success && match !== null ? `https://${match[1]}.github.io/${match[2]}` : undefined;
  } catch {
    return undefined;
  }
}
