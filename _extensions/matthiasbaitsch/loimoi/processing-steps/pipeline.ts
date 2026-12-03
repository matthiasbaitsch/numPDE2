import { QmdDocument } from "../qmd-document.ts";
import { AttachSrc } from "./attach-src.ts";
import { DemoteHeadings } from "./demote-headings.ts";
import { ExerciseScaffold } from "./exercise-scaffold.ts";
import { ExerciseSheet } from "./exercise-sheet.ts";
import { ExerciseSolution } from "./exercise-solution.ts";
import { InsertLinksPage } from "./insert-links-page.ts";
import { NotebookVersion } from "./notebook-version.ts";
import { ProcessingStep } from "./processing-step.ts";
import { RemovePauses } from "./remove-pauses.ts";
import { ReplaceCode } from "./replace-code.ts";
import { ShowMarkers } from "./show-markers.ts";

// What steps added by their name may need
export interface StepContext {
  srcFiles: string[]; // the files of `src/`, absolute
  appendix: string; // heading of the appendix
  links: Record<string, string>; // label → file for the links page, placeholders filled in
}

// Steps that can be added by their name in `process`
const steps: Record<string, (context: StepContext) => ProcessingStep> = {
  "attach-src": (context) => new AttachSrc(context.appendix, context.srcFiles),
  "demote-headings": () => new DemoteHeadings(),
  "exercise-sheet": () => new ExerciseSheet(),
  "exercise-scaffold": () => new ExerciseScaffold(),
  "exercise-solution": () => new ExerciseSolution(),
  "insert-links-page": (context) => new InsertLinksPage(context.links),
  "notebook-scaffold": () => new NotebookVersion("lm-scaffold"),
  "notebook-solution": () => new NotebookVersion("lm-solution"),
  "remove-pauses": () => new RemovePauses(),
  "replace-code": () => new ReplaceCode(),
  "show-markers": () => new ShowMarkers(),
};

export class Pipeline {
  readonly steps: ProcessingStep[] = [];
  readonly context: StepContext;

  constructor(context: StepContext) {
    this.context = context;
  }

  addStep(step: ProcessingStep | string): void {
    if (typeof step === "string") {
      const create = steps[step];
      if (create === undefined) throw new Error(`Unknown processing step: ${step}`);
      this.steps.push(create(this.context));
    } else {
      this.steps.push(step);
    }
  }

  run(doc: QmdDocument): QmdDocument {
    let result = doc;
    for (const step of this.steps) result = step.run(result);
    return result;
  }
}
