// Lint the eval cases so a new case cannot point at a missing contract or
// expect a verdict the pipeline can never produce.
import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { readContract, ROOT } from "../audit/lib/source.ts";
import { SCANNERS } from "../audit/scanners/index.ts";
import { readCases } from "../evals/suite.ts";

const suites = readdirSync(resolve(ROOT, "evals")).filter((f) => f.endsWith(".jsonl"));
const KINDS = new Set(SCANNERS.map((s) => s.kind));

describe.each(suites)("%s", (suite) => {
  const cases = readCases(`evals/${suite}`);

  test("names are unique", () => {
    const names = cases.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
  });

  test.each(cases.map((c) => [c.name, c]))("%s is runnable", (_name, c: any) => {
    expect(readContract(c.input.file)).toContain("pragma solidity");
    expect(Object.keys(c.expected)).toHaveLength(1);
    if ("verdict" in c.expected) {
      // The exact string buildReport produces: sorted, unique, known kinds. "" is a clean contract.
      expect(c.expected.verdict).toBeString();
      const kinds: string[] = c.expected.verdict ? c.expected.verdict.split(",") : [];
      expect(c.expected.verdict).toBe([...new Set(kinds)].sort().join(","));
      for (const k of kinds) expect(KINDS.has(k)).toBe(true);
    } else {
      expect(typeof c.expected.found).toBe("boolean");
    }
  });
});
