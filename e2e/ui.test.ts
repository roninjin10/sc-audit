// The audit report page, rendered from a real run and opened in a real
// headless Chromium. Needs: bunx playwright-core install chromium-headless-shell
import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser } from "playwright-core";
import { createWorkspace } from "./workspace";

const ws = createWorkspace();
let browser: Browser | undefined;
let page = "";

beforeAll(async () => {
  const run = ws.flow("audit", { file: "DeFiVulnLabs/src/test/txorigin.sol" });
  expect(run.status, run.out).toBe("completed");
  const r = ws.run(`bin/report ${run.runId}`);
  expect(r.code, r.out).toBe(0);
  page = /report: (\S+)/.exec(r.out)![1];
  browser = await chromium.launch();
}, 300_000);

afterAll(async () => {
  await browser?.close();
  ws.dispose();
});

test("the report page renders the run's findings, critical first", async () => {
  const tab = await browser!.newPage();
  const errors: string[] = [];
  tab.on("pageerror", (e) => errors.push(e.message));
  await tab.goto(`file://${page}`);
  expect(await tab.locator("h1").textContent()).toBe("DeFiVulnLabs/src/test/txorigin.sol");
  expect(await tab.locator(".meta").textContent()).toMatch(/^run run-\d+$/);
  expect(await tab.locator(".finding h2").allTextContents()).toEqual([
    "SC-01 External call before state update",
    "SC-02 tx.origin used for auth",
  ]);
  expect(await tab.locator(".count.critical b").textContent()).toBe("1");
  expect(await tab.locator(".count.high b").textContent()).toBe("1");
  expect(errors).toEqual([]);
});

test("bin/report refuses a run that is not a completed audit", () => {
  const failed = ws.flow("audit", { file: "missing.sol" });
  const r = ws.run(`bin/report ${failed.runId}`);
  expect(r.code).toBe(1);
  expect(r.out).toContain(`${failed.runId} is not a completed audit run (audit failed).`);
});
