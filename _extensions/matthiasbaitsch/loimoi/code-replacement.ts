import { Yaml } from "./utilities.ts";

// An entry of `code-replacements.yml`
export class CodeReplacement {
  readonly languages?: string[]; // all languages if missing
  readonly replace: string;
  readonly with: string;

  constructor(entry: Yaml) {
    this.languages = entry.languages as string[] | undefined;
    this.replace = entry.replace as string;
    this.with = entry.with as string;
  }

  applies(language: string): boolean {
    return this.languages?.includes(language) ?? true;
  }

  apply(line: string): string {
    return line.replaceAll(this.replace, this.with);
  }
}
