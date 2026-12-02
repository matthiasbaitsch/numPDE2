// The compartments for one product, from one or more building blocks

import { join } from "jsr:@std/path@1";
import { BuildingBlock } from "./building-block.ts";
import { Folder, NameOptions, PathOptions } from "./folder.ts";
import { QmdDocument } from "./qmd-document.ts";

export class SourceKit {
  readonly blocks: BuildingBlock[]; // the building block of each compartment
  readonly compartments: Folder[]; // in the order given
  private readonly documents: Record<string, QmdDocument> = {}; // by folder, read on first use

  constructor(blocks: BuildingBlock[], compartments: Folder[]) {
    this.blocks = blocks;
    this.compartments = compartments;
  }

  blockName(options: NameOptions = {}): string {
    return this.blocks[0].name(options);
  }

  blockTitle(): string | undefined {
    return this.blocks[0].title;
  }

  groupTitle(): string | undefined {
    return this.blocks[0].groupTitle;
  }

  isEmpty(): boolean {
    return this.compartments.length === 0;
  }

  // The `.qmd` files of all compartments, or of their folder `folder`, as one document, read and validated once for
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
    return this.compartments.flatMap((compartment) => compartment.files(pattern, options));
  }

  folders(pattern: string, options: PathOptions = {}): string[] {
    return this.compartments.flatMap((compartment) => compartment.folders(pattern, options));
  }
}
