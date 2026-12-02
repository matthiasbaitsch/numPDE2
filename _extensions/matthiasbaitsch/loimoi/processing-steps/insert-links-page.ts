import { QmdDocument } from "../qmd-document.ts";
import { QmdText } from "../qmd-node.ts";
import { ProcessingStep } from "./processing-step.ts";

// The links right after the header, one paragraph each; in slides a page of its own, as text before the first
// heading. A link whose file still has a placeholder is left out, e.g. no such file for this product
export class InsertLinksPage implements ProcessingStep {
  readonly links: Record<string, string>; // label → file

  constructor(links: Record<string, string>) {
    this.links = links;
  }

  run(doc: QmdDocument): QmdDocument {
    const lines = Object.entries(this.links)
      .filter(([, file]) => !file.includes("${"))
      .flatMap(([label, file]) => [`[⬇ ${label}](${file}){download="${file}"}`, ""]);
    if (lines.length === 0) return doc;
    return new QmdDocument(doc.header, [new QmdText(lines), ...doc.nodes]);
  }
}
