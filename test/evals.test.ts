// Lint the eval suites so a new case cannot point at a missing contract or
// expect a verdict the pipeline can never produce.
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { auditInput } from "../audit/lib/schema";
import { readContract, ROOT } from "../audit/lib/source";
import { SCANNERS } from "../audit/scanners";

const DIR = resolve(ROOT, "audit/evals");
const suites = readdirSync(DIR).filter((f) => f.endsWith(".jsonl"));
const KINDS = new Set(SCANNERS.map((s) => s.kind));
const read = (suite: string) =>
  readFileSync(resolve(DIR, suite), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));

describe.each(suites)("%s", (suite) => {
  const cases = read(suite);

  test("ids are unique", () => {
    const ids = cases.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test.each(cases.map((c) => [c.id, c]))("%s is runnable", (_id, c: any) => {
    const input = auditInput.parse(c.input);
    expect(readContract(input.file)).toContain("pragma solidity");
    expect(c.expected.status).toBe("finished");
    const report = c.expected.outputContains.report?.[0];
    const scan = c.expected.outputContains.scan?.[0];
    expect(report ?? scan).toBeDefined();
    if (report) {
      // The exact string buildReport produces: sorted, unique, known kinds. "" is a clean contract.
      expect(report.verdict).toBeString();
      const kinds: string[] = report.verdict ? report.verdict.split(",") : [];
      expect(report.verdict).toBe([...new Set(kinds)].sort().join(","));
      for (const k of kinds) expect(KINDS.has(k)).toBe(true);
    }
    if (scan) expect(typeof scan.found).toBe("boolean");
  });
});

test("the agent suite mirrors the baseline suite", () => {
  const agent = read("reentrancy.agent.jsonl");
  const baseline = read("reentrancy.jsonl");
  expect(agent.map((c) => ({ ...c, input: { file: c.input.file } }))).toEqual(baseline);
  for (const c of agent) expect(c.input.mode).toBe("agent");
});
