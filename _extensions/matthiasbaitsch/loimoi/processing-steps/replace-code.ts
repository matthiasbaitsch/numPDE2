import { CodeReplacement } from "../code-replacement.ts";
import { QmdDocument } from "../qmd-document.ts";
import { QmdCodeCell } from "../qmd-node.ts";
import { readYaml, Yaml } from "../utilities.ts";
import { ProcessingStep } from "./processing-step.ts";

const file = new URL("../config/code-replacements.yml", import.meta.url).pathname;

// The replacements of the built-in `code-replacements.yml` in the code of executable cells, not in fence and cell
// options
export class ReplaceCode implements ProcessingStep {
  readonly replacements: CodeReplacement[];

  constructor() {
    const entries = (readYaml(file).replacements ?? []) as Yaml[];
    this.replacements = entries.map((entry) => new CodeReplacement(entry));
  }

  run(doc: QmdDocument): QmdDocument {
    return doc.map((node) => {
      if (!node.isExecutable()) return [node];
      const replacements = this.replacements.filter((r) => r.applies(node.language));
      const lines = node.lines.map((line, i) =>
        i === 0 || i === node.lines.length - 1 || line.startsWith("#|")
          ? line
          : replacements.reduce((result, r) => r.apply(result), line)
      );
      return [new QmdCodeCell(lines, node.language, node.executable)];
    });
  }
}
