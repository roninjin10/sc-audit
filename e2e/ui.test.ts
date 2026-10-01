// The custom report UI, served by a real Smithers Gateway and rendered in a
// real headless Chromium. Needs: bunx playwright-core install chromium-headless-shell
import { afterAll, beforeAll, expect, test } from "bun:test";
import { createServer } from "node:net";
import { chromium, type Browser } from "playwright-core";
import { createWorkspace } from "./workspace";

const ws = createWorkspace();
let gateway: ReturnType<typeof Bun.spawn> | undefined;
let browser: Browser | undefined;
let base = "";

const freePort = () => new Promise<number>((done) => {
  const srv = createServer().listen(0, "127.0.0.1", () => {
    const { port } = srv.address() as { port: number };
    srv.close(() => done(port));
  });
});

beforeAll(async () => {
  const r = ws.run(`bin/smithers up audit/workflows/audit.tsx --run-id e2e-ui --input '{"file":"DeFiVulnLabs/src/test/txorigin.sol"}'`);
  expect(r.code, r.out).toBe(0);
  // A run that never reaches the report task.
  expect(ws.run(`bin/smithers up audit/workflows/audit.tsx --run-id e2e-ui-failed --input '{"file":"missing.sol"}'`).code).not.toBe(0);

  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  gateway = Bun.spawn(["bin/smithers", "gateway", "--port", String(port), "--idle-timeout", "0"], {
    cwd: ws.dir, stdout: "ignore", stderr: "ignore",
  });
  for (let i = 0; i < 150; i++) {
    if (await fetch(base).then(() => true, () => false)) break;
    await Bun.sleep(200);
  }
  browser = await chromium.launch();
}, 120_000);

afterAll(async () => {
  await browser?.close();
  gateway?.kill();
  await gateway?.exited;
  ws.dispose();
});

test("smithers ui prints the run's report URL on the workspace gateway", () => {
  const r = ws.run("bin/smithers ui e2e-ui --no-open");
  expect(r.code, r.out).toBe(0);
  expect(r.out).toContain(`UI URL: ${base}/workflows/audit?runId=e2e-ui`);
});

test("the report UI renders the run's findings", async () => {
  const page = await browser!.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${base}/workflows/audit?runId=e2e-ui`);

  await page.getByText("SC-01 External call before state update").waitFor({ timeout: 30_000 });
  expect(await page.locator("h1").textContent()).toBe("DeFiVulnLabs/src/test/txorigin.sol");
  expect(await page.locator(".meta").textContent()).toBe("run e2e-ui");
  expect(await page.locator(".finding h2").allTextContents()).toEqual([
    "SC-01 External call before state update", // critical sorts first
    "SC-02 tx.origin used for auth",
  ]);
  expect(await page.locator(".count.critical b").textContent()).toBe("1");
  expect(await page.locator(".count.high b").textContent()).toBe("1");
  expect(errors).toEqual([]);
}, 60_000);

test("a run that never reached the report says so instead of crashing", async () => {
  const page = await browser!.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${base}/workflows/audit?runId=e2e-ui-failed`);
  await page.locator(".error").getByText("Node not found: report").waitFor({ timeout: 30_000 });
  expect(await page.locator("h1").textContent()).toBe("Waiting for the report task…");
  expect(errors).toEqual([]);
}, 60_000);

test("a URL without a runId says so instead of rendering a blank report", async () => {
  const page = await browser!.newPage();
  await page.goto(`${base}/workflows/audit`);
  await page.getByText("no runId in the URL").waitFor({ timeout: 30_000 });
}, 60_000);
