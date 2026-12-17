import { existsSync } from "jsr:@std/fs@1";
import { Collection } from "./collection.ts";
import { JobPlanner } from "./job-planner.ts";

// The PDFs of the reveal.js slides of a collection, made with decktape from the HTML files Quarto has rendered
export class PdfMaker {
  readonly collection: Collection;

  constructor(collection: Collection) {
    this.collection = collection;
  }

  // Several at a time, as each takes a while; the first error stops the others
  async make(): Promise<void> {
    const htmlFiles = this.htmlFiles();
    if (htmlFiles.length === 0) return;
    checkDecktape();
    const makePdfs = async () => {
      for (let file = htmlFiles.shift(); file !== undefined; file = htmlFiles.shift()) await makePdf(file);
    };
    await Promise.all(Array.from({ length: Math.ceil(navigator.hardwareConcurrency / 2) }, makePdfs));
  }

  // Of the actions with `pdf`; without the slides Quarto itself renders as PDF (Typst)
  private htmlFiles(): string[] {
    const actions = this.collection.settings.recipe.pdfActions();
    return new JobPlanner(this.collection).jobs()
      .flatMap(({ kit, sheet, folder }) =>
        actions.flatMap((action) => action.files(kit, sheet)).map((file) => folder.path(file))
      )
      .map((file) => this.collection.outputFile(file).replace(/\.qmd$/, ".html"))
      .filter((file) => existsSync(file));
  }
}

function checkDecktape(): void {
  try {
    new Deno.Command("decktape", { args: ["version"] }).outputSync();
  } catch {
    throw new Error("decktape is not installed (npm install -g decktape), needed for pdf: true");
  }
}

// Next to the HTML file. The slides load fonts and MathJax from the internet, so more time than decktape's 20 s
async function makePdf(htmlFile: string): Promise<void> {
  const pdfFile = htmlFile.replace(/\.html$/, ".pdf");
  const options = ["--size", slideSize(htmlFile), "--pause", "200", "--page-load-timeout", "60000"];
  const output = await new Deno.Command("decktape", { args: ["reveal", ...options, htmlFile, pdfFile] }).output();
  if (!output.success) {
    const text = new TextDecoder().decode(output.stdout) + new TextDecoder().decode(output.stderr);
    throw new Error(`decktape made no PDF of ${htmlFile}:\n${text}`);
  }
  console.log(`PDF created: ${pdfFile}`);
}

// `width` and `height` from the settings Quarto writes into reveal.js slides, e.g. `1050x700`
function slideSize(htmlFile: string): string {
  const size = Deno.readTextFileSync(htmlFile).match(/^\s*width: (\d+),\s[\s\S]*?^\s*height: (\d+),\s/m);
  if (size === null) throw new Error(`No reveal.js slides, so no PDF with pdf: true: ${htmlFile}`);
  return `${size[1]}x${size[2]}`;
}
