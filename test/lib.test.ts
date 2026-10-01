import { describe, expect, test } from "bun:test";
import { scanPrompt } from "../audit/lib/agent.ts";
import { buildReport } from "../audit/lib/report.ts";
import type { Finding } from "../audit/lib/schema.ts";
import { numbered, readContract } from "../audit/lib/source.ts";

const finding = (kind: string, line = 1): Finding =>
  ({ kind, severity: "high", line, title: "t", why: "w" });

describe("buildReport", () => {
  test("verdict is the sorted, de-duplicated kinds", () => {
    const r = buildReport("a.sol", [
      { kind: "tx-origin", found: true, findings: [finding("tx-origin")] },
      { kind: "reentrancy", found: true, findings: [finding("reentrancy", 1), finding("reentrancy", 9)] },
    ]);
    expect(r).toMatchObject({ file: "a.sol", kinds: ["reentrancy", "tx-origin"], verdict: "reentrancy,tx-origin", findingCount: 3 });
  });

  test("a clean contract has an empty verdict", () => {
    expect(buildReport("a.sol", [{ kind: "x", found: false, findings: [] }]).verdict).toBe("");
  });
});

describe("source", () => {
  test("numbered prefixes 1-based line numbers", () => {
    expect(numbered("a\nb")).toBe("1: a\n2: b");
  });

  test("a missing contract names the path", () => {
    expect(() => readContract("contracts/missing.sol")).toThrow("Contract not found: contracts/missing.sol");
  });
});

test("the agent prompt names one kind and carries the numbered contract", () => {
  const prompt = scanPrompt("reentrancy", "Find reentrancy.", numbered("a\nb"));
  expect(prompt).toContain(`Only report kind "reentrancy"`);
  expect(prompt).toContain("Find reentrancy.");
  expect(prompt).toEndWith("1: a\n2: b");
});
