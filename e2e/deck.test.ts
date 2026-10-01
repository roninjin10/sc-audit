// Rehearse the whole talk: every slide renders and every live demo runs for
// real, Claude included. This is `bin/deck --check`, the pre-talk smoke test.
// The agent slide depends on model output, so the rehearsal retries once.
import { afterAll, expect, test } from "bun:test";
import { createWorkspace } from "./workspace";

const ws = createWorkspace();
afterAll(() => ws.dispose());

test("bin/deck --check renders every slide and every live demo scores what its slide says", () => {
  const r = ws.run("bin/deck --check", { timeoutMs: 900_000 });
  expect(r.code, r.out).toBe(0);
  expect(r.out).toMatch(/All \d+ slides rendered\./);
  expect(r.out).toMatch(/suite pipeline   1\/3 passed/);
  expect(r.out).toMatch(/suite reentrancy   2\/3 passed/);
  expect(r.out).toMatch(/suite reentrancy-agent   3\/3 passed/);
  expect(r.out).toContain("action: harvest/Harvest");
  expect(r.out).toMatch(/report: \S+\/audit\/ui\/out\/run-\d+\.html/);
  expect(r.out).toContain("dataset: 3 examples");
}, { timeout: 900_000, retry: 1 });
