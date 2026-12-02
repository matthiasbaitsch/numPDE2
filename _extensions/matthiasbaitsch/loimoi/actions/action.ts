import { ProductSheet } from "../product-sheet-maker.ts";
import { ProductFolder } from "../product-folder.ts";
import { SourceKit } from "../source-kit.ts";
import { Yaml } from "../utilities.ts";

export abstract class Action {
  readonly name: string;
  readonly provides?: string; // placeholder whose value is the file this action writes

  constructor(settings: Yaml) {
    this.name = settings.name as string;
    this.provides = settings.provides as string | undefined;
  }

  // The file this action writes, relative to the folder
  abstract file(sheet: ProductSheet): string;

  // Whether the action runs for the product of `kit`
  runs(_kit: SourceKit): boolean {
    return true;
  }

  abstract run(kit: SourceKit, sheet: ProductSheet, folder: ProductFolder): void;
}
