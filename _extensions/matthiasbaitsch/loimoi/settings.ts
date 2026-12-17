import type { Configuration } from "./configuration.ts";
import type { Recipe } from "./recipe.ts";

export interface CourseSettings {
  shelfName: string;
  site?: string; // undefined if neither set nor a GitHub remote
  sourceMaterialFolder: string;
}

export interface CollectionSettings {
  baseNamePattern: string;
  book: boolean; // the Quarto project is a book, each item a chapter
  bookTitle: string; // `book: title`, otherwise the name of the collection folder
  firstNumber: number;
  folderNamePattern: string;
  fullTitlePattern?: string; // without it, the part title and the title
  items?: ItemSettings[];
  linkFormat: string;
  namePattern: string;
  outputFolder: string;
  outputUrl?: string; // `outputFolder` on the published site, undefined without `site` or `output-dir`
  recipe: Recipe;
  shelfFolder: string;
  shelfUrl?: string; // the shelf below `outputUrl`
  site: string;
  sourceMaterialFolder: string;
  subfolderName: string;
  words: Record<string, string>;
}

// An item; the patterns override those of `each-item`
export class ItemSettings {
  readonly baseName?: string;
  readonly blocks: string[];
  readonly folderName?: string;
  readonly fullTitle?: string;
  readonly name?: string;
  readonly partTitle?: string;
  readonly title?: string;

  constructor(configuration: Configuration) {
    this.baseName = configuration.getOptionalString("base-name");
    this.blocks = configuration.getStrings("blocks");
    this.folderName = configuration.getOptionalString("folder-name");
    this.fullTitle = configuration.getOptionalString("full-title");
    this.name = configuration.getOptionalString("name");
    this.partTitle = configuration.getOptionalString("part-title");
    this.title = configuration.getOptionalString("title");
  }
}
