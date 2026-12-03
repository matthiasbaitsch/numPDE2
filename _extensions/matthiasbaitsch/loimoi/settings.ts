import type { Configuration } from "./configuration.ts";
import type { Recipe } from "./recipe.ts";

export interface CourseSettings {
  shelfName: string;
  site: string;
  sourceMaterialFolder: string;
}

export interface CollectionSettings {
  baseNamePattern: string;
  book: boolean; // the Quarto project is a book, each product a chapter
  bookTitle: string; // `book: title`, otherwise the name of the collection folder
  compartmentName: string;
  firstNumber: number;
  folderNamePattern: string;
  linkFormat: string;
  namePattern: string;
  outputFolder: string;
  products?: ProductSettings[];
  recipe: Recipe;
  shelfFolder: string;
  site: string;
  sourceMaterialFolder: string;
  words: Record<string, string>;
}

export class ProductSettings {
  readonly blocks: string[];
  readonly groupTitle?: string;
  readonly name?: string;
  readonly productTitle?: string;

  constructor(configuration: Configuration) {
    this.blocks = configuration.getStrings("blocks");
    this.groupTitle = configuration.getOptionalString("group-title");
    this.name = configuration.getOptionalString("name");
    this.productTitle = configuration.getOptionalString("product-title");
  }
}
