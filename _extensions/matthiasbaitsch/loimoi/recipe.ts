import { Action } from "./actions/action.ts";
import { ArchiveAction } from "./actions/archive-action.ts";
import { NotebookAction } from "./actions/notebook-action.ts";
import { QuartoFileAction } from "./actions/quarto-file-action.ts";
import { ZipFoldersAction } from "./actions/zip-folders-action.ts";
import type { Job } from "./job-planner.ts";
import { configFile, readYaml, Yaml } from "./utilities.ts";

// A recipe file with the recipe it includes resolved
interface Definition {
  parameters: Yaml;
  procedure: Yaml[];
}

export class Recipe {
  readonly procedure: Action[]; // the actions in the order of the recipe

  constructor(procedure: Action[]) {
    this.procedure = procedure;
  }

  // The recipe `name` for the collection in `folder`, its parameters filled in: the value from `parameters`,
  // otherwise the declared default; `copyFolders` for its Quarto files
  static read(name: string, folder: string, parameters: Yaml, copyFolders: string[]): Recipe {
    const definition = readDefinition(name, folder);
    const values = { ...definition.parameters, ...parameters };
    return new Recipe(
      definition.procedure.map((settings) =>
        createAction(fillParameters(settings, values) as Yaml, folder, copyFolders)
      ),
    );
  }

  // In the folder of the job; the values from `provides` are known before the first action runs
  run(job: Job): void {
    Deno.mkdirSync(job.folder.folder);
    const values = { ...job.sheet };
    for (const action of this.procedure) Object.assign(values, action.providedPlaceholder(job.kit, values));
    for (const action of this.procedure) action.run(job.kit, values, job.folder);
  }

  // The actions that write slides of which a PDF is made
  pdfActions(): QuartoFileAction[] {
    return this.procedure.filter((action) => action instanceof QuartoFileAction).filter((action) => action.pdf);
  }
}

// The actions of the included recipe come first; on the same parameter, the including recipe's default wins
function readDefinition(name: string, folder: string): Definition {
  const yaml = readYaml(configFile(`recipes/${name}.yml`, folder));
  const included = yaml.include === undefined
    ? { parameters: {}, procedure: [] }
    : readDefinition(yaml.include as string, folder);
  return {
    parameters: { ...included.parameters, ...(yaml.parameters ?? {}) as Yaml },
    procedure: [...included.procedure, ...(yaml.procedure ?? []) as Yaml[]],
  };
}

// A value that is exactly `${parameter}` replaced by the parameter's value, also in lists and maps; other placeholders
// stay for the item sheet
function fillParameters(value: unknown, parameters: Yaml): unknown {
  if (typeof value === "string") {
    const key = value.match(/^\$\{([\w-]+)\}$/)?.[1];
    return key !== undefined && key in parameters ? parameters[key] : value;
  }
  if (Array.isArray(value)) return value.map((item) => fillParameters(item, parameters));
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fillParameters(item, parameters)]));
  }
  return value;
}

// An entry of `procedure`, by its key `action`: `quarto-file`, `notebook`, `archive` or `zip-folders`
function createAction(settings: Yaml, collectionFolder: string, copyFolders: string[]): Action {
  if (settings.action === "archive") return new ArchiveAction(settings, collectionFolder);
  if (settings.action === "notebook") return new NotebookAction(settings);
  if (settings.action === "zip-folders") return new ZipFoldersAction(settings);
  return new QuartoFileAction(settings, copyFolders);
}
