import { QmdDocument } from "../qmd-document.ts";
import { isBlank, QmdDiv, QmdNode, QmdText } from "../qmd-node.ts";
import { ProcessingStep } from "./processing-step.ts";

export class ExerciseScaffold implements ProcessingStep {
  run(doc: QmdDocument): QmdDocument {
    return new QmdDocument(doc.header, scaffold(doc.nodes)).tidy();
  }
}

function scaffold(nodes: QmdNode[]): QmdNode[] {
  return nodes.flatMap((node): QmdNode[] => {
    if (node.isExercise()) return exercise(node);
    if (node.isExecutable()) return [node];
    if (node.hasClass("lm-scaffold")) return node.children;
    if (node.isText()) return [node.blankLines()];
    return [];
  });
}

// Only the content, after a blank line instead of the div; a heading only if something to fill in follows in its
// section, so neither a part without one (e.g. answered on paper) nor an exercise without one leaves a heading. The
// text in lines of their own, `tidy` joins them again
function exercise(div: QmdDiv): QmdNode[] {
  const nodes = inExercise(div).flatMap((node) =>
    node.isText() ? node.lines.map((line) => new QmdText([line])) : [node]
  );
  const kept = nodes.filter((node, i) =>
    headingLevel(node) === 0 || hasContent(nodes.slice(i + 1), headingLevel(node))
  );
  return [new QmdText([""]), ...kept];
}

// Whether something to fill in comes before the next heading of level `level` or higher: a code cell, or a line of
// the content of `.lm-scaffold`, the only text besides headings and blank lines left in an exercise
function hasContent(nodes: QmdNode[], level: number): boolean {
  const end = nodes.findIndex((node) => headingLevel(node) > 0 && headingLevel(node) <= level);
  const section = nodes.slice(0, end === -1 ? nodes.length : end);
  return section.some((node) => !node.isText() || (headingLevel(node) === 0 && !isBlank(node.text())));
}

// The number of `#` of a heading line (`### Errors` → 3), 0 for any other node
function headingLevel(node: QmdNode): number {
  return node.isText() ? node.text().match(/^#+/)?.[0].length ?? 0 : 0;
}

function inExercise(exercise: QmdDiv): QmdNode[] {
  return exercise.children.flatMap((node): QmdNode[] => {
    if (node.isText()) return [node.headings()];
    if (node.isExecutable()) return [node];
    if (node.hasClass("lm-scaffold")) return node.children;
    return [];
  });
}
