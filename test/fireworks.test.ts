import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SYSTEM, toExamples } from "../audit/fireworks/to-dataset.ts";

const dir = mkdtempSync(join(tmpdir(), "sc-audit-dataset-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const kase = (name: string, file: string, verdict: string) => JSON.stringify({ name, input: { file }, expected: { verdict } });

test("each pipeline case becomes one chat example: numbered contract in, verdict out", () => {
  const cases = join(dir, "cases.jsonl");
  writeFileSync(cases, [
    kase("a", "DeFiVulnLabs/src/test/txorigin.sol", "tx-origin"),
    kase("gone", "contracts/missing.sol", "overflow"),
  ].join("\n"));

  const examples = toExamples([cases, join(dir, "absent.jsonl")]) as any[];

  expect(examples).toHaveLength(1);
  const [system, user, assistant] = examples[0].messages;
  expect(system).toEqual({ role: "system", content: SYSTEM });
  expect(user.content).toStartWith("1: // SPDX-License-Identifier: MIT\n2: pragma solidity");
  expect(assistant).toEqual({ role: "assistant", content: "tx-origin" });
});
