// Quarto runs this in the collection folder, before rendering

import { basename, dirname } from "jsr:@std/path@1";
import { LearningMaterial } from "./learning-material.ts";

new LearningMaterial(dirname(Deno.cwd())).collection(basename(Deno.cwd())).make();
