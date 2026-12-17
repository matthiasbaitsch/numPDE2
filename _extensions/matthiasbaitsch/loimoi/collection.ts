import { existsSync } from "jsr:@std/fs@1";
import { join, relative } from "jsr:@std/path@1";
import { JobPlanner } from "./job-planner.ts";
import type { CollectionSettings } from "./settings.ts";

// A folder with items of one kind; works with the settings it gets
export class Collection {
  readonly folder: string;
  readonly settings: CollectionSettings;

  constructor(folder: string, settings: CollectionSettings) {
    this.folder = folder;
    this.settings = settings;
  }

  // The items on an empty shelf, each made by the recipe from its job
  make(): void {
    const jobs = new JobPlanner(this).jobs();
    this.prepareShelf();
    for (const job of jobs) this.settings.recipe.run(job);
  }

  // Where Quarto puts what it renders from `file`, with the extension of `file`
  outputFile(file: string): string {
    return join(this.settings.outputFolder, relative(this.folder, file));
  }

  // The items of the last run removed
  private prepareShelf(): void {
    const folder = this.settings.shelfFolder;
    if (existsSync(folder)) Deno.removeSync(folder, { recursive: true });
    Deno.mkdirSync(folder);
  }
}
