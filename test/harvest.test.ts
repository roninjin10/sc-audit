import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groupByContract, writeCases, type Harvested } from "../audit/harvest/write-cases.ts";

const SHA = "93d3bd411a8ae75702539ac9c5fe00bad21d4104";
const raw = (path: string, ref = SHA) => `https://raw.githubusercontent.com/ethereum-optimism/optimism/${ref}/${path}`;
const c = (kind: string, url: string, report = "r1"): Harvested =>
  ({ kind, url, source: `https://reports/${report}.pdf`, summary: "s" });

describe("groupByContract", () => {
  test("findings in one file merge into one case with a sorted verdict", () => {
    const groups = groupByContract([
      c("tx-origin", raw("src/A.sol")),
      c("reentrancy", raw("src/A.sol"), "r2"),
      c("reentrancy", raw("src/A.sol"), "r3"),
      c("overflow", raw("src/B.sol")),
    ]);
    expect(groups.map((g) => g.verdict)).toEqual(["reentrancy,tx-origin", "overflow"]);
    expect(groups[0].id).toMatch(/^op-A-[0-9a-f]{7}$/);
    expect(groups[0].sources).toHaveLength(3);
  });

  test("the same file name at another path or commit gets its own id", () => {
    const ids = groupByContract([c("x", raw("a/Bridge.sol")), c("x", raw("a/Bridge.sol", "f".repeat(40))), c("x", raw("b/Bridge.sol"))])
      .map((g) => g.id);
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) expect(id).toStartWith("op-Bridge-");
  });
});

describe("writeCases", () => {
  const out = mkdtempSync(join(tmpdir(), "sc-audit-harvest-"));
  afterAll(() => rmSync(out, { recursive: true, force: true }));
  const fetchText = async (url: string) => {
    if (url.endsWith("Gone.sol")) throw new Error("HTTP 404");
    if (url.endsWith("Page.sol")) return "<!doctype html><html>";
    return `pragma solidity ^0.8.0; // ${url}`;
  };

  test("downloads pinned contracts and skips anything that is not pinned Solidity", async () => {
    const res = await writeCases([
      c("reentrancy", raw("src/A.sol")),
      c("overflow", raw("src/Gone.sol")),
      c("overflow", raw("src/Page.sol")),
      c("overflow", raw("src/Fixed.sol", "develop")),
      c("overflow", `https://github.com/ethereum-optimism/optimism/blob/${SHA}/src/C.sol`),
      c("overflow", raw("../develop/src/D.sol")),
      c("overflow", raw("README.md#Fake.sol")),
      c("overflow", `${raw("src/Q.sol")}?ref=develop`),
    ], fetchText, out);

    expect(res.count).toBe(1);
    expect(res.skipped.map((s) => s.replace(/^op-\S+-[0-9a-f]{7}: /, ""))).toEqual([
      `${raw("src/Gone.sol")}: HTTP 404`,
      `${raw("src/Page.sol")}: not Solidity`,
      `${raw("src/Fixed.sol", "develop")}: not a commit-pinned raw.githubusercontent.com .sol URL`,
      `https://github.com/ethereum-optimism/optimism/blob/${SHA}/src/C.sol: not a commit-pinned raw.githubusercontent.com .sol URL`,
      `${raw("../develop/src/D.sol")}: not a commit-pinned raw.githubusercontent.com .sol URL`,
      `${raw("README.md#Fake.sol")}: not a commit-pinned raw.githubusercontent.com .sol URL`,
      `${raw("src/Q.sol")}?ref=develop: not a commit-pinned raw.githubusercontent.com .sol URL`,
    ]);
    const [line] = readFileSync(res.path, "utf8").trim().split("\n").map((l) => JSON.parse(l));
    expect(line).toMatchObject({ expected: { verdict: "reentrancy" } });
    expect(line.input.file).toEndWith(`/contracts/${line.name}.sol`);
    expect(readFileSync(line.input.file, "utf8")).toContain(raw("src/A.sol"));
  });
});
