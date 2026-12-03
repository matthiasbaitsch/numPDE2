import { QmdDocument } from "../qmd-document.ts";
import { ProcessingStep } from "./processing-step.ts";

// Each heading in the text one level down (`#` → `##`), e.g. slides as a chapter of a book; code cells untouched
export class DemoteHeadings implements ProcessingStep {
  run(doc: QmdDocument): QmdDocument {
    const demote = (line: string) => /^#{1,5}(\s|$)/.test(line) ? `#${line}` : line;
    return new QmdDocument(doc.header, doc.nodes.map((node) => node.transformText(demote)));
  }
}
