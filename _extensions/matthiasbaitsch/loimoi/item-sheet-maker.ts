import { createHash } from "node:crypto";
import type { Collection } from "./collection.ts";
import type { ItemSettings } from "./settings.ts";
import { SourceKit } from "./source-kit.ts";
import { replacePlaceholders } from "./utilities.ts";

// The values for one item, used as `${…}` in recipes and parts
export type ItemSheet = Record<string, string>;

// Makes the item sheets of a collection: the words in its language, the title pattern and the name patterns
export class ItemSheetMaker {
  readonly words: Record<string, string>;
  readonly fullTitle?: string;
  readonly name: string;
  readonly folderName: string;
  readonly baseName: string;
  readonly site: string;

  constructor(collection: Collection) {
    const settings = collection.settings;
    this.words = settings.words;
    this.fullTitle = settings.fullTitlePattern;
    this.name = settings.namePattern;
    this.folderName = settings.folderNamePattern;
    this.baseName = settings.baseNamePattern;
    this.site = settings.site;
  }

  // `k`: number of the item; titles in `settings` override those from the kit, its patterns those of the
  // collection; without `part-title` if there is none; `full-title` from its pattern, otherwise part title and title;
  // the patterns may use the values filled in before them
  make(k: number, kit: SourceKit, settings: ItemSettings): ItemSheet {
    const sheet: ItemSheet = { "n": String(k), "nn": String(k).padStart(2, "0"), ...this.words };
    sheet["block-path"] = kit.blockName();
    sheet["block-folder"] = kit.blockName({ full: false });

    const title = settings.title ?? kit.blockTitle();
    if (title === undefined) {
      const item = settings.name ?? sheet["block-path"];
      const hint = "set title in _collection.yml or block-title in _about.yml";
      throw new Error(`No title for item ${item}: ${hint}`);
    }
    sheet.title = title;
    const partTitle = settings.partTitle ?? kit.partTitle();
    if (partTitle !== undefined) sheet["part-title"] = partTitle;
    const titles = [partTitle, title].filter((part) => part !== undefined);
    const fullTitle = settings.fullTitle ?? this.fullTitle;
    sheet["full-title"] = fullTitle === undefined ? titles.join(": ") : replacePlaceholders(fullTitle, sheet);
    sheet["title-slug"] = slug(sheet["full-title"]);

    sheet.name = replacePlaceholders(settings.name ?? this.name, sheet);
    sheet.hash = createHash("sha1").update(`87362-${sheet.nn}-${sheet.name}`).digest("hex").slice(0, 8);
    sheet["folder-name"] = replacePlaceholders(settings.folderName ?? this.folderName, sheet);
    sheet["base-name"] = replacePlaceholders(settings.baseName ?? this.baseName, sheet);
    sheet.site = this.site;
    return sheet;
  }
}

const umlauts: Record<string, string> = { "ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss" };

// `Stabtragwerke`, `Stabendkräfte` becomes `stabtragwerke-stabendkraefte`; exported for its test
export function slug(...parts: string[]): string {
  return parts.join(" ").toLowerCase()
    .replace(/[äöüß]/g, (letter) => umlauts[letter])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
