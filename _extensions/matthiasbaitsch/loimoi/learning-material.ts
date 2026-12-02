import { existsSync } from "jsr:@std/fs@1";
import { join } from "jsr:@std/path@1";
import { Book } from "./book.ts";
import { Collection } from "./collection.ts";
import { SettingsResolver } from "./settings-resolver.ts";

export class LearningMaterial {
  readonly folder: string;
  readonly resolver: SettingsResolver;

  constructor(folder: string) {
    this.folder = folder;
    this.resolver = new SettingsResolver(folder);
  }

  // A book if the collection's Quarto project is one
  collection(name: string): Collection {
    const folder = join(this.folder, name);
    const settings = this.resolver.collectionSettings(folder);
    return settings.book ? new Book(folder, settings) : new Collection(folder, settings);
  }

  collections(): Collection[] {
    return [...Deno.readDirSync(this.folder)]
      .filter((entry) => entry.isDirectory && existsSync(join(this.folder, entry.name, "_collection.yml")))
      .map((entry) => entry.name)
      .sort()
      .map((name) => this.collection(name));
  }
}
