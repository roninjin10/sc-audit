import { EVALS } from "./evals.ts";
import { INTRO } from "./intro.ts";
import { PIPELINE } from "./pipeline.ts";
import { TRAIN } from "./train.ts";
import { UI } from "./ui.ts";

export const SLIDES = [...INTRO, ...PIPELINE, ...EVALS, ...TRAIN, ...UI];
