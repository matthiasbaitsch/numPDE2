// The subfolders for one item, from one or more building blocks

import { join } from "jsr:@std/path@1";
import { BuildingBlock } from "./building-block.ts";
import { Folder, NameOptions, PathOptions } from "./folder.ts";
import { QmdDocument } from "./qmd-document.ts";

export class SourceKit {
  readonly blocks: BuildingBlock[]; // the building block of each subfolder
  readonly subfolders: Folder[]; // in the order given
  private readonly documents: Record<string, QmdDocument> = {}; // by folder, read on first use

  constructor(blocks: BuildingBlock[], subfolders: Folder[]) {
    this.blocks = blocks;
    this.subfolders = subfolders;
  }

  blockName(options: NameOptions = {}): string {
    return this.blocks[0].name(options);
  }

  blockTitle(): string | undefined {
    return this.blocks[0].title;
  }

  partTitle(): string | undefined {
    return this.blocks[0].partTitle;
  }

  isEmpty(): boolean {
    return this.subfolders.length === 0;
  }

  // The `.qmd` files of all subfolders, or of their folder `folder`, as one document, read and validated once for
  // all actions
  document(folder = "."): QmdDocument {
    if (!(folder in this.documents)) {
      const document = QmdDocument.read(...this.files(join(folder, "*.qmd"), { absolute: true }));
      document.validate();
      this.documents[folder] = document;
    }
    return this.documents[folder];
  }

  files(pattern: string, options: PathOptions = {}): string[] {
    return this.subfolders.flatMap((subfolder) => subfolder.files(pattern, options));
  }

  folders(pattern: string, options: PathOptions = {}): string[] {
    return this.subfolders.flatMap((subfolder) => subfolder.folders(pattern, options));
  }
}
