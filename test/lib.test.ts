import { describe, expect, test } from "bun:test";
import { buildReport } from "../audit/lib/report";
import { scanBody } from "../audit/lib/scan-task";
import { auditInput, scanResult, type Finding } from "../audit/lib/schema";
import { numbered, readContract } from "../audit/lib/source";
import { reentrancy } from "../audit/scanners";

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

describe("scanBody", () => {
  const file = "DeFiVulnLabs/src/test/Reentrancy.sol";

  test("baseline mode is a compute function returning a valid scan", () => {
    const body = scanBody(reentrancy, auditInput.parse({ file }));
    expect(typeof body).toBe("function");
    const result = scanResult.parse((body as () => unknown)());
    expect(result.found).toBe(true);
  });

  test("agent mode is a prompt with the numbered contract and one kind", () => {
    const body = scanBody(reentrancy, auditInput.parse({ file, mode: "agent" }));
    expect(body).toBeString();
    expect(body as string).toContain(`Only report kind "reentrancy"`);
    expect(body as string).toContain("39:         (bool send, ) = msg.sender.call{value: _weiToWithdraw}");
  });

  test("a missing mode means baseline, never an agent prompt without an agent", () => {
    expect(typeof scanBody(reentrancy, { file } as never)).toBe("function");
  });
});
