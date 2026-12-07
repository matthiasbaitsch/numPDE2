import { join } from "jsr:@std/path@1";
import type { Collection } from "./collection.ts";
import { ItemSheet, ItemSheetMaker } from "./item-sheet-maker.ts";
import { SourceKit } from "./source-kit.ts";
import { SourceMaterial } from "./source-material.ts";

// Everything needed to make one item
export interface Job {
  kit: SourceKit;
  sheet: ItemSheet;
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
    return items.map((item, i) => {
      const kit = this.sourceMaterial.kit(item.blocks.map((block) => join(block, settings.subfolderName)));
      return { kit, sheet: this.sheetMaker.make(settings.firstNumber + i, kit, item) };
    });
  }
}
