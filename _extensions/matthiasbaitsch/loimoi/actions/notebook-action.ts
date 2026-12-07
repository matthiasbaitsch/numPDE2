import { basename, join } from "jsr:@std/path@1";
import { ItemFolder } from "../item-folder.ts";
import { ItemSheet } from "../item-sheet-maker.ts";
import { SourceKit } from "../source-kit.ts";
import { replacePlaceholders, Yaml } from "../utilities.ts";
import { DocumentAction } from "./document-action.ts";

// A Jupyter notebook from the `.qmd` files of the subfolders, or of their folder `from`; zipped, as GitHub Pages
// serves `.ipynb` as text
export class NotebookAction extends DocumentAction {
  readonly from: string; // folder in the subfolders, e.g. `_notebook`

  constructor(settings: Yaml) {
    super(settings);
    this.from = (settings.from ?? ".") as string;
  }

  file(sheet: ItemSheet): string {
    return `${replacePlaceholders(this.name, sheet)}.zip`;
  }

  // Not for an item without code in `from`, e.g. paper-only exercises; the file check first spares the parse
  override runs(kit: SourceKit): boolean {
    return kit.files(join(this.from, "*.qmd")).length > 0 && kit.document(this.from).hasCode();
  }

  run(kit: SourceKit, sheet: ItemSheet, folder: ItemFolder): void {
    const doc = this.document(kit.document(this.from), kit, sheet);
    const name = replacePlaceholders(this.name, sheet);
    folder.zip({ [`${basename(name)}.ipynb`]: new TextEncoder().encode(doc.ipynb()) }, `${name}.zip`);
  }
}
