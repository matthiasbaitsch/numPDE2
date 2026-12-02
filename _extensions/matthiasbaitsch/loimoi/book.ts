import { join, relative } from "jsr:@std/path@1";
import { stringify } from "jsr:@std/yaml@1";
import { QuartoFileAction } from "./actions/quarto-file-action.ts";
import { Collection } from "./collection.ts";
import { Job, JobPlanner } from "./job-planner.ts";

// An entry of Quarto's `book: chapters:`
type Chapter = string | { part: string; chapters: string[] };

// A collection whose Quarto project is a book, each product a chapter
export class Book extends Collection {
  // The chapters, too, on the shelf, for the collection's `_quarto.yml` to read with `metadata-files`
  override make(): void {
    super.make();
    const file = join(this.settings.shelfFolder, "_chapters.yml");
    Deno.writeTextFileSync(file, stringify({ book: { chapters: this.chapters() } }));
  }

  // `index.qmd`, the Quarto files of the products with one part per group title, the other `.qmd` files of the
  // collection folder in name order; paths relative to the collection folder
  chapters(): Chapter[] {
    const files = [...Deno.readDirSync(this.folder)]
      .filter((entry) => entry.isFile && entry.name.endsWith(".qmd"))
      .map((entry) => entry.name)
      .sort();
    const chapters: Chapter[] = files.filter((file) => file === "index.qmd");
    for (const job of new JobPlanner(this).jobs()) {
      const paths = this.paths(job);
      const groupTitle = job.sheet["group-title"];
      const last = chapters.at(-1);
      if (groupTitle === undefined) {
        chapters.push(...paths);
      } else if (typeof last === "object" && last.part === groupTitle) {
        last.chapters.push(...paths);
      } else {
        chapters.push({ part: groupTitle, chapters: paths });
      }
    }
    chapters.push(...files.filter((file) => file !== "index.qmd"));
    return chapters;
  }

  // The Quarto files of the product of `job`
  private paths(job: Job): string[] {
    const folder = join(relative(this.folder, this.settings.shelfFolder), job.sheet["folder-name"]);
    const actions = this.settings.recipe.procedure.filter((action) => action instanceof QuartoFileAction);
    return actions.map((action) => join(folder, action.file(job.sheet)));
  }
}
