import { existsSync } from "jsr:@std/fs@1";
import { basename, join, relative } from "jsr:@std/path@1";
import { QuartoFileAction } from "./actions/quarto-file-action.ts";
import { Collection } from "./collection.ts";
import { JobPlanner } from "./job-planner.ts";
import { LearningMaterial } from "./learning-material.ts";
import { CollectionSettings } from "./settings.ts";
import { replacePlaceholders } from "./utilities.ts";

interface LinkedFile {
  label: string;
  file: string; // rendered file (HTML or PDF), absolute
}

interface ItemLinks {
  title: string;
  files: LinkedFile[];
}

interface CollectionLinks {
  name: string;
  settings: CollectionSettings;
  items: ItemLinks[];
}

// Pages with the links to the items of all collections, for the teacher, not published
export class TeacherLinkPages {
  readonly learningMaterial: LearningMaterial;

  constructor(learningMaterial: LearningMaterial) {
    this.learningMaterial = learningMaterial;
  }

  // Links into the rendered output, relative to the learning material folder
  localPage(): string {
    return this.page("Links", (_, file) => relative(this.learningMaterial.folder, file));
  }

  // The published URLs
  sitePage(): string {
    return this.page("Links (site)", siteUrl);
  }

  write(): void {
    Deno.writeTextFileSync(join(this.learningMaterial.folder, "links.html"), this.localPage());
    Deno.writeTextFileSync(join(this.learningMaterial.folder, "links-site.html"), this.sitePage());
  }

  // One table per collection, one row per item; `href` makes the link to a rendered file
  private page(title: string, href: (collection: CollectionLinks, file: string) => string): string {
    const sections = this.collections().map((collection) => {
      const rows = collection.items.map((item) => {
        const cells = item.files.map((file) =>
          `<td><a href="${escape(href(collection, file.file))}">${escape(file.label)}</a></td>`
        );
        return `<tr><td>${escape(item.title)}</td>${cells.join("")}</tr>`;
      });
      return `<h2>${escape(collection.name)}</h2>\n<table>\n${rows.join("\n")}\n</table>`;
    });
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 2rem; }
  td { padding: 0.3rem 1rem 0.3rem 0; }
</style>
</head>
<body>
${sections.join("\n\n")}
</body>
</html>
`;
  }

  private collections(): CollectionLinks[] {
    return this.learningMaterial.collections().map((collection) => this.links(collection));
  }

  private links(collection: Collection): CollectionLinks {
    const settings = collection.settings;
    if (settings.book) {
      const title = settings.bookTitle;
      const files = [{ label: title, file: join(settings.outputFolder, "index.html") }];
      return { name: basename(collection.folder), settings, items: [{ title, files }] };
    }
    const linked = settings.recipe.procedure.filter((action): action is QuartoFileAction =>
      action instanceof QuartoFileAction && action.teacherLinkPagesLabel !== undefined
    );
    // The shelf as rendered by Quarto
    const renderedFolder = join(settings.outputFolder, relative(collection.folder, settings.shelfFolder));
    const itemLinks = new JobPlanner(collection).jobs().map(({ kit, sheet }) => {
      const files = linked.flatMap((action) =>
        action.files(kit, sheet).map((file) => ({
          label: replacePlaceholders(action.teacherLinkPagesLabel as string, sheet),
          file: renderedFile(join(renderedFolder, sheet["folder-name"], file), settings.linkFormat),
        }))
      );
      return { title: `${sheet.nn} ${sheet["full-title"]}`, files };
    });
    return { name: basename(collection.folder), settings, items: itemLinks };
  }
}

// The file rendered from `qmdFile`: the one in `linkFormat`, the other format (`html`, `pdf`) if only that one was
// rendered, before rendering the one in `linkFormat`
function renderedFile(qmdFile: string, linkFormat: string): string {
  const preferred = qmdFile.replace(/\.qmd$/, `.${linkFormat}`);
  const other = qmdFile.replace(/\.qmd$/, linkFormat === "pdf" ? ".html" : ".pdf");
  return !existsSync(preferred) && existsSync(other) ? other : preferred;
}

function siteUrl({ settings }: CollectionLinks, file: string): string {
  return `${settings.outputUrl ?? "site-not-set"}/${relative(settings.outputFolder, file)}`;
}

function escape(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
