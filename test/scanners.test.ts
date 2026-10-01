import { describe, expect, test } from "bun:test";
import { readContract } from "../audit/lib/source.ts";
import { overflow, reentrancy, SCANNERS, txOrigin } from "../audit/scanners/index.ts";
import { lineOf, toResult } from "../audit/scanners/scanner.ts";

const REENTRANCY = "DeFiVulnLabs/src/test/Reentrancy.sol";
const ERC777 = "DeFiVulnLabs/src/test/ERC777-reentrancy.sol";
const TX_ORIGIN = "DeFiVulnLabs/src/test/txorigin.sol";
const OVERFLOW = "DeFiVulnLabs/src/test/Overflow.sol";

const lineText = (file: string, line: number) => readContract(file).split("\n")[line - 1];

describe("regex baselines", () => {
  test("reentrancy flags the first external value call", () => {
    const [f] = reentrancy.baseline(readContract(REENTRANCY));
    expect(f).toMatchObject({ kind: "reentrancy", severity: "critical" });
    expect(lineText(REENTRANCY, f.line)).toContain(".call{value:");
  });

  test("reentrancy flags ERC777 tokensReceived hooks", () => {
    const [f] = reentrancy.baseline(readContract(ERC777));
    expect(lineText(ERC777, f.line)).toContain("tokensReceived");
  });

  test("tx-origin flags require(tx.origin == ...)", () => {
    const [f] = txOrigin.baseline(readContract(TX_ORIGIN));
    expect(f).toMatchObject({ kind: "tx-origin", severity: "high" });
    expect(lineText(TX_ORIGIN, f.line)).toMatch(/require\(tx\.origin == owner/);
  });

  test("overflow flags compound assignment in pre-0.8 Solidity", () => {
    const [f] = overflow.baseline(readContract(OVERFLOW));
    expect(f.kind).toBe("overflow");
    expect(lineText(OVERFLOW, f.line)).toMatch(/\+=|-=|\*=/);
  });

  test("overflow ignores checked 0.8 arithmetic", () => {
    expect(overflow.baseline(readContract(REENTRANCY))).toEqual([]);
  });

  test("overflow flags unchecked blocks in 0.8 Solidity", () => {
    const src = "pragma solidity ^0.8.0;\ncontract C {\n  function f() public { unchecked { x -= 1; } }\n}";
    expect(overflow.baseline(src)[0].line).toBe(3);
  });

  test("tx-origin ignores contracts without tx.origin auth", () => {
    expect(txOrigin.baseline(readContract(REENTRANCY))).toEqual([]);
  });

  // The weakness the talk demonstrates: the baseline cannot tell a guarded
  // call from a reentrant one, so the agent scanner has a score to beat.
  test("reentrancy baseline false-positives on the tx.origin wallet", () => {
    expect(reentrancy.baseline(readContract(TX_ORIGIN))).toHaveLength(1);
  });
});

describe("scanner plumbing", () => {
  test("every scanner has a unique kebab-case kind and a prompt", () => {
    const kinds = SCANNERS.map((s) => s.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const s of SCANNERS) {
      expect(s.kind).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(s.prompt.length).toBeGreaterThan(20);
    }
  });

  test("lineOf is 1-based and 0 when nothing matches", () => {
    expect(lineOf("a\nb\nc", /b/)).toBe(2);
    expect(lineOf("a\nb", /z/)).toBe(0);
  });

  test("toResult sets found from the findings", () => {
    expect(toResult("x", [])).toEqual({ kind: "x", found: false, findings: [] });
  });
});
