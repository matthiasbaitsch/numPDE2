import { MergeSetupCells } from "../processing-steps/merge-setup-cells.ts";
import { Pipeline } from "../processing-steps/pipeline.ts";
import { ReplacePlaceholders } from "../processing-steps/replace-placeholders.ts";
import { QmdDocument } from "../qmd-document.ts";
import { QmdText } from "../qmd-node.ts";
import { SourceKit } from "../source-kit.ts";
import { replacePlaceholders, Yaml } from "../utilities.ts";
import { Action } from "./action.ts";

// An action that writes a document made from `.qmd` files of the kit
export abstract class DocumentAction extends Action {
  readonly name: string;
  readonly title?: string;
  readonly subtitle?: string;
  readonly heading?: string; // first line of the text, e.g. the heading of a chapter
  readonly process: string[];

  constructor(settings: Yaml) {
    super(settings);
    this.name = settings.name as string;
    this.title = settings.title as string | undefined;
    this.subtitle = settings.subtitle as string | undefined;
    this.heading = settings.heading as string | undefined;
    this.process = (settings.process ?? []) as string[];
  }

  // `source` with the placeholders filled in, the setup cells merged, the steps of `process` run, title, subtitle and
  // heading set
  protected document(source: QmdDocument, kit: SourceKit, sheet: Record<string, string>, links = {}): QmdDocument {
    const pipeline = new Pipeline({ srcFiles: kit.files("src/*", { absolute: true }), appendix: sheet.appendix, links });
    pipeline.addStep(new ReplacePlaceholders(sheet));
    pipeline.addStep(new MergeSetupCells());
    for (const step of this.process) pipeline.addStep(step);
    const doc = pipeline.run(source);
    const header = { ...doc.header };
    if (this.title !== undefined) header.title = replacePlaceholders(this.title, sheet);
    if (this.subtitle !== undefined) header.subtitle = replacePlaceholders(this.subtitle, sheet);
    const heading = this.heading === undefined ? [] : [new QmdText([replacePlaceholders(this.heading, sheet), ""])];
    return new QmdDocument(header, [...heading, ...doc.nodes]);
  }
}
