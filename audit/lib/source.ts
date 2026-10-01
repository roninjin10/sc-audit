import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Case files are paths relative to the repo root (sc-audit/).
const ROOT = resolve(import.meta.dir, "../..");

export const readContract = (file: string) => readFileSync(resolve(ROOT, file), "utf8");

// Contracts in DeFiVulnLabs hold the vulnerable and the fixed contract in one
// file. Scanners see numbered lines so findings can cite a line.
export const numbered = (src: string) =>
  src.split("\n").map((l, i) => `${i + 1}: ${l}`).join("\n");
