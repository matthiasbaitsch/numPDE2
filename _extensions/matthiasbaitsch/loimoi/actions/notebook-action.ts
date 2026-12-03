import { basename, join } from "jsr:@std/path@1";
import { ProductFolder } from "../product-folder.ts";
import { ProductSheet } from "../product-sheet-maker.ts";
import { SourceKit } from "../source-kit.ts";
import { replacePlaceholders, Yaml } from "../utilities.ts";
import { DocumentAction } from "./document-action.ts";

// A Jupyter notebook from the `.qmd` files of the compartments, or of their folder `from`; zipped, as GitHub Pages
// serves `.ipynb` as text
export class NotebookAction extends DocumentAction {
  readonly from: string; // folder of the compartments, e.g. `_notebook`

  constructor(settings: Yaml) {
    super(settings);
    this.from = (settings.from ?? ".") as string;
  }

  file(sheet: ProductSheet): string {
    return `${replacePlaceholders(this.name, sheet)}.zip`;
  }

  // Not for a product without code in `from`, e.g. paper-only exercises; the file check first spares the parse
  override runs(kit: SourceKit): boolean {
    return kit.files(join(this.from, "*.qmd")).length > 0 && kit.document(this.from).hasCode();
  }

  run(kit: SourceKit, sheet: ProductSheet, folder: ProductFolder): void {
    const doc = this.document(kit.document(this.from), kit, sheet);
    const name = replacePlaceholders(this.name, sheet);
    folder.zip({ [`${basename(name)}.ipynb`]: new TextEncoder().encode(doc.ipynb()) }, `${name}.zip`);
  }
}
