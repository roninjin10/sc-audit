import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// The repo root (sc-audit/). Case files and generated output resolve from here,
// so flows and scripts behave the same from any working directory.
export const ROOT = resolve(import.meta.dirname, "../..");

export function readContract(file: string) {
  const path = resolve(ROOT, file);
  if (!existsSync(path)) {
    const hint = file.startsWith("DeFiVulnLabs/") && !existsSync(resolve(ROOT, "DeFiVulnLabs/src"))
      ? " The DeFiVulnLabs submodule is empty: run `git submodule update --init`."
      : " Paths are relative to the repo root.";
    throw new Error(`Contract not found: ${file}.${hint}`);
  }
  return readFileSync(path, "utf8");
}

// Contracts in DeFiVulnLabs hold the vulnerable and the fixed contract in one
// file. Scanners see numbered lines so findings can cite a line.
export const numbered = (src: string) =>
  src.split("\n").map((l, i) => `${i + 1}: ${l}`).join("\n");
