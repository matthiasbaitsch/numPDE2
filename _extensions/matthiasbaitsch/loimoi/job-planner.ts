import { join } from "jsr:@std/path@1";
import type { Collection } from "./collection.ts";
import { ItemFolder } from "./item-folder.ts";
import { ItemSheetMaker } from "./item-sheet-maker.ts";
import { SourceKit } from "./source-kit.ts";
import { SourceMaterial } from "./source-material.ts";

// Everything needed to make one item
export interface Job {
  kit: SourceKit;
  sheet: Record<string, string>;
  folder: ItemFolder; // on the shelf, not created yet
}

// The jobs of a collection: kits from the source material, item sheets from the item sheet maker
export class JobPlanner {
  readonly collection: Collection;
  readonly sourceMaterial: SourceMaterial;
  readonly sheetMaker: ItemSheetMaker;

  constructor(collection: Collection) {
    this.collection = collection;
    this.sourceMaterial = new SourceMaterial(collection.settings.sourceMaterialFolder);
    this.sheetMaker = new ItemSheetMaker(collection);
  }

  // A job for each item, without items one per building block that has the subfolder
  jobs(): Job[] {
    const settings = this.collection.settings;
    const items = settings.items ??
      this.sourceMaterial.defaultBlocks(settings.subfolderName).map((block) => ({ blocks: [block] }));
    const shelf = new ItemFolder(settings.shelfFolder, settings.shelfUrl);
    return items.map((item, i) => {
      const kit = this.sourceMaterial.kit(item.blocks.map((block) => join(block, settings.subfolderName)));
      const sheet = this.sheetMaker.make(settings.firstNumber + i, kit, item);
      return { kit, sheet, folder: shelf.sub(sheet["folder-name"]) };
    });
  }
}
