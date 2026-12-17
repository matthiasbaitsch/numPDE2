import { ItemFolder } from "../item-folder.ts";
import { SourceKit } from "../source-kit.ts";
import { Yaml } from "../utilities.ts";

export abstract class Action {
  private readonly providesKey?: string; // `provides`: the placeholder the one file of this action fills

  constructor(settings: Yaml) {
    this.providesKey = settings.provides as string | undefined;
  }

  // The files this action writes for the item of `kit`, relative to the item folder; none if it does nothing
  abstract files(kit: SourceKit, sheet: Record<string, string>): string[];

  // The placeholder of `provides` with the file this action writes; empty without `provides` or if it writes nothing.
  // An action with `provides` writes at most one file
  providedPlaceholder(kit: SourceKit, sheet: Record<string, string>): Record<string, string> {
    const [file] = this.files(kit, sheet);
    return this.providesKey === undefined || file === undefined ? {} : { [this.providesKey]: file };
  }

  abstract run(kit: SourceKit, sheet: Record<string, string>, folder: ItemFolder): void;
}
