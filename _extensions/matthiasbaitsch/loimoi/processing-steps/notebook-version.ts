import { QmdDocument } from "../qmd-document.ts";
import { ProcessingStep } from "./processing-step.ts";

const markers = ["lm-sheet", "lm-scaffold", "lm-solution"];

// The scaffold or the final state of a notebook, by the markers alone: the content of the divs with `marker` without
// the div, the divs with another marker removed, everything else kept
export class NotebookVersion implements ProcessingStep {
  readonly marker: string; // `lm-scaffold` or `lm-solution`

  constructor(marker: string) {
    this.marker = marker;
  }

  run(doc: QmdDocument): QmdDocument {
    return doc.map((node) => {
      if (node.hasClass(this.marker)) return node.children;
      if (markers.some((marker) => node.hasClass(marker))) return [];
      return [node];
    }).tidy();
  }
}
