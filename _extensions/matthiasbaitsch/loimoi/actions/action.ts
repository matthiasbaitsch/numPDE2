import { ItemSheet } from "../item-sheet-maker.ts";
import { ItemFolder } from "../item-folder.ts";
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
  abstract file(sheet: ItemSheet): string;

  // Whether the action runs for the item of `kit`
  runs(_kit: SourceKit): boolean {
    return true;
  }

  abstract run(kit: SourceKit, sheet: ItemSheet, folder: ItemFolder): void;
}
