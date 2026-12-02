import { existsSync } from "jsr:@std/fs@1";
import { JobPlanner } from "./job-planner.ts";
import type { CollectionSettings } from "./settings.ts";

// A folder with products of one kind; works with the settings it gets
export class Collection {
  readonly folder: string;
  readonly settings: CollectionSettings;

  constructor(folder: string, settings: CollectionSettings) {
    this.folder = folder;
    this.settings = settings;
  }

  // The products on an empty shelf, each made by the recipe from its job
  make(): void {
    const jobs = new JobPlanner(this).jobs();
    this.prepareShelf();
    for (const job of jobs) this.settings.recipe.run(job, this.settings.shelfFolder);
  }

  // The products of the last run removed
  private prepareShelf(): void {
    const folder = this.settings.shelfFolder;
    if (existsSync(folder)) Deno.removeSync(folder, { recursive: true });
    Deno.mkdirSync(folder);
  }
}
