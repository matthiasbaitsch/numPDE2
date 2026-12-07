import { existsSync, walkSync } from "jsr:@std/fs@1";
import { dirname, join } from "jsr:@std/path@1";
import { parse } from "jsr:@std/yaml@1";

export type Yaml = Record<string, unknown>;

export function readYaml(file: string): Yaml {
  return existsSync(file) ? (parse(Deno.readTextFileSync(file)) ?? {}) as Yaml : {};
}

export function builtInConfigFile(path: string): string {
  return new URL(join("./config/", path), import.meta.url).pathname;
}

// The file in the first `_loimoi/` upward from `folder` if it is there, otherwise the built-in one
export function configFile(path: string, folder: string): string {
  const own = ancestors(folder).map((ancestor) => join(ancestor, "_loimoi")).find((ownFolder) => existsSync(ownFolder));
  const file = own === undefined ? undefined : join(own, path);
  return file !== undefined && existsSync(file) ? file : builtInConfigFile(path);
}

// `folder` and all folders above it, up to the root
export function ancestors(folder: string): string[] {
  const parent = dirname(folder);
  return parent === folder ? [folder] : [folder, ...ancestors(parent)];
}

// Paths not meant for students: names starting with `_` or `.`, the folders `…_files` and `…_cache` of Quarto and knitr
export const notForStudents = /\/([_.][^/]*|[^/]*_files|[^/]*_cache)$/;

// The files below `folder` meant for students; a symlink is followed, its files keep the link's path
export function studentFiles(folder: string): string[] {
  const options = { includeDirs: false, skip: [notForStudents], followSymlinks: true, canonicalize: false };
  return [...walkSync(folder, options)].map((entry) => entry.path);
}

// `${key}` replaced by its value; unknown keys stay unchanged
export function replacePlaceholders(text: string, values: Record<string, string>): string {
  return text.replace(/\$\{([\w-]+)\}/g, (match, key) => values[key] ?? match);
}
