import { createHash } from "node:crypto";
import type { Collection } from "./collection.ts";
import type { CollectionSettings, ItemSettings } from "./settings.ts";
import { SourceKit } from "./source-kit.ts";
import { replacePlaceholders } from "./utilities.ts";

// Makes the item sheets of a collection: the words in its language, the title pattern and the name patterns
export class ItemSheetMaker {
  readonly settings: CollectionSettings;

  constructor(collection: Collection) {
    this.settings = collection.settings;
  }

  // `k`: number of the item; titles of `item` override those from the kit, its patterns those of the collection;
  // without `part-title` if there is none; `full-title` from its pattern, otherwise part title and title; the patterns
  // may use the values filled in before them
  make(k: number, kit: SourceKit, item: ItemSettings): Record<string, string> {
    const settings = this.settings;
    const sheet: Record<string, string> = { "n": String(k), "nn": String(k).padStart(2, "0"), ...settings.words };
    sheet["block-path"] = kit.blockName();
    sheet["block-folder"] = kit.blockName({ full: false });

    const title = item.title ?? kit.blockTitle();
    if (title === undefined) {
      const name = item.name ?? sheet["block-path"];
      const hint = "set title in _collection.yml or block-title in _about.yml";
      throw new Error(`No title for item ${name}: ${hint}`);
    }
    sheet.title = title;
    const partTitle = item.partTitle ?? kit.partTitle();
    if (partTitle !== undefined) sheet["part-title"] = partTitle;
    const titles = [partTitle, title].filter((part) => part !== undefined);
    const fullTitle = item.fullTitle ?? settings.fullTitlePattern;
    sheet["full-title"] = fullTitle === undefined ? titles.join(": ") : replacePlaceholders(fullTitle, sheet);
    sheet["title-slug"] = slug(sheet["full-title"]);

    sheet.name = replacePlaceholders(item.name ?? settings.namePattern, sheet);
    sheet.hash = createHash("sha1").update(`87362-${sheet.nn}-${sheet.name}`).digest("hex").slice(0, 8);
    sheet["folder-name"] = replacePlaceholders(item.folderName ?? settings.folderNamePattern, sheet);
    sheet["base-name"] = replacePlaceholders(item.baseName ?? settings.baseNamePattern, sheet);
    sheet.site = settings.site;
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
