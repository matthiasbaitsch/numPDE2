// Quarto runs this in the collection folder, after rendering; the PDFs only when it has rendered the whole collection,
// not for a single file or a preview

import { basename, dirname } from "jsr:@std/path@1";
import { LearningMaterial } from "./learning-material.ts";
import { PdfMaker } from "./pdf-maker.ts";

if (Deno.env.get("QUARTO_PROJECT_RENDER_ALL") === "1") {
  const collection = new LearningMaterial(dirname(Deno.cwd())).collection(basename(Deno.cwd()));
  await new PdfMaker(collection).make();
}
