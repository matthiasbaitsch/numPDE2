import { basename, join } from "jsr:@std/path@1";
import { ItemFolder } from "../item-folder.ts";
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

  files(kit: SourceKit, sheet: Record<string, string>): string[] {
    return this.hasCode(kit) ? [`${replacePlaceholders(this.name, sheet)}.zip`] : [];
  }

  run(kit: SourceKit, sheet: Record<string, string>, folder: ItemFolder): void {
    if (this.hasCode(kit)) {
      const doc = this.document(kit.document(this.from), kit, sheet);
      const name = replacePlaceholders(this.name, sheet);
      folder.zip({ [`${basename(name)}.ipynb`]: new TextEncoder().encode(doc.ipynb()) }, `${name}.zip`);
    }
  }

  // Nothing to do for an item without code in `from`, e.g. paper-only exercises; the file check first spares the parse
  private hasCode(kit: SourceKit): boolean {
    return kit.files(join(this.from, "*.qmd")).length > 0 && kit.document(this.from).hasCode();
  }
}
