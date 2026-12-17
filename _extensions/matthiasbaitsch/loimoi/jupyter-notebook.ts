// Executable cells become code cells, without their `#|` options (Jupyter ignores them), everything else markdown

import { QmdNode } from "./qmd-node.ts";
import { Yaml } from "./utilities.ts";

interface Cell {
  cell_type: "markdown" | "code";
  metadata: Record<string, unknown>;
  source: string[];
  outputs?: unknown[];
  execution_count?: null;
}

export function jupyterNotebook(header: Yaml, nodes: QmdNode[]): Record<string, unknown> {
  const cells: Cell[] = [];
  let language = "";
  let markdown: string[] = [];

  const flush = () => {
    if (markdown.some((line) => line.trim() !== "")) cells.push(cell("markdown", markdown));
    markdown = [];
  };

  const visit = (node: QmdNode) => {
    if (node.isExecutable()) {
      flush();
      language ||= node.language;
      const code = node.lines.slice(1, -1).filter((line) => !line.startsWith("#|"));
      cells.push({ ...cell("code", code), outputs: [], execution_count: null });
    } else if (node.isDiv()) {
      node.children.forEach(visit); // a notebook has no divs
    } else {
      markdown.push(...node.text().split("\n"));
    }
  };

  // Jupyter has no header: title and subtitle become a heading, everything else is dropped
  const head: string[] = [];
  if (header.title !== undefined) head.push(`# ${header.title}`);
  if (header.subtitle !== undefined) head.push("", `*${header.subtitle}*`);
  if (head.length > 0) cells.push(cell("markdown", head));
  nodes.forEach(visit);
  flush();
  const metadata = { kernelspec: { name: language, language, display_name: language } };
  return { cells, metadata, nbformat: 4, nbformat_minor: 5 };
}

function cell(type: Cell["cell_type"], lines: string[]): Cell {
  const source = lines.map((line, i) => i < lines.length - 1 ? line + "\n" : line);
  return { cell_type: type, metadata: {}, source };
}
