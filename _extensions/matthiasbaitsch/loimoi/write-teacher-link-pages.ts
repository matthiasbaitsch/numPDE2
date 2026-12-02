// Writes the link pages of the learning material in the folder given, otherwise in the current folder

import { resolve } from "jsr:@std/path@1";
import { LearningMaterial } from "./learning-material.ts";
import { TeacherLinkPages } from "./teacher-link-pages.ts";

new TeacherLinkPages(new LearningMaterial(resolve(Deno.args[0] ?? "."))).write();
