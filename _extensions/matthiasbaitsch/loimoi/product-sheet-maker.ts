import { createHash } from "node:crypto";
import type { Collection } from "./collection.ts";
import type { ProductSettings } from "./settings.ts";
import { SourceKit } from "./source-kit.ts";
import { replacePlaceholders } from "./utilities.ts";

// The values for one product, used as `${…}` in recipes and parts
export type ProductSheet = Record<string, string>;

// Makes the product sheets of a collection: the words in its language and the name patterns
export class ProductSheetMaker {
  readonly words: Record<string, string>;
  readonly name: string;
  readonly folderName: string;
  readonly baseName: string;
  readonly site: string;

  constructor(collection: Collection) {
    const settings = collection.settings;
    this.words = settings.words;
    this.name = settings.namePattern;
    this.folderName = settings.folderNamePattern;
    this.baseName = settings.baseNamePattern;
    this.site = settings.site;
  }

  // `k`: number of the product; name and titles in `settings` override those from the kit; without `group-title` if
  // there is none; the patterns may use the values filled in before them
  make(k: number, kit: SourceKit, settings: ProductSettings): ProductSheet {
    const sheet: ProductSheet = { "n": String(k), "nn": String(k).padStart(2, "0"), ...this.words };
    sheet["block-path"] = kit.blockName();
    sheet["block-folder"] = kit.blockName({ full: false });

    const title = settings.productTitle ?? kit.blockTitle();
    if (title === undefined) {
      const product = settings.name ?? sheet["block-path"];
      const hint = "set product-title in _collection.yml or block-title in _about.yml";
      throw new Error(`No title for product ${product}: ${hint}`);
    }
    sheet["product-title"] = title;
    const groupTitle = settings.groupTitle ?? kit.groupTitle();
    if (groupTitle !== undefined) sheet["group-title"] = groupTitle;
    const titles = [groupTitle, title].filter((part) => part !== undefined);
    sheet["full-title"] = titles.join(": ");
    sheet["title-slug"] = slug(...titles);

    sheet.name = replacePlaceholders(settings.name ?? this.name, sheet);
    sheet.hash = createHash("sha1").update(`87362-${sheet.nn}-${sheet.name}`).digest("hex").slice(0, 8);
    sheet["folder-name"] = replacePlaceholders(this.folderName, sheet);
    sheet["base-name"] = replacePlaceholders(this.baseName, sheet);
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
