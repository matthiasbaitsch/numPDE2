import { QmdDocument } from "../qmd-document.ts";
import { QmdNode } from "../qmd-node.ts";
import { ProcessingStep } from "./processing-step.ts";

// Given code stays as it is: the solution is understandable only with it
export class ExerciseSolution implements ProcessingStep {
  run(doc: QmdDocument): QmdDocument {
    return new QmdDocument(doc.header, solution(doc.nodes)).tidy();
  }
}

function solution(nodes: QmdNode[]): QmdNode[] {
  return nodes.flatMap((node): QmdNode[] => {
    if (node.isExercise()) return [node.withChildren(inExercise(node.children))];
    if (node.isExecutable() || node.hasClass("lm-solution")) return [node];
    if (node.isText()) return [node.blankLines()];
    return [];
  });
}

function inExercise(nodes: QmdNode[]): QmdNode[] {
  return nodes.flatMap((node): QmdNode[] => {
    if (node.isText()) return [node.headings()];
    if (node.isExecutable() || node.hasClass("lm-solution")) return [node];
    return [];
  });
}
