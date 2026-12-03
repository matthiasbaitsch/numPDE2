import { QmdDocument } from "../qmd-document.ts";
import { QmdText } from "../qmd-node.ts";
import { ProcessingStep } from "./processing-step.ts";

// The pauses of slides (a line `. . .`) removed from the text, e.g. slides as a chapter of a book
export class RemovePauses implements ProcessingStep {
  run(doc: QmdDocument): QmdDocument {
    return doc.map((node) => {
      if (!node.isText()) return [node];
      return [new QmdText(node.lines.filter((line) => line.trim() !== ". . ."))];
    });
  }
}
