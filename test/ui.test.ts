import { expect, test } from "bun:test";
import { renderReport } from "../audit/ui/report.tsx";

test("the report page lists findings by severity with a count per severity", () => {
  const html = renderReport({
    file: "a.sol", kinds: ["reentrancy", "tx-origin"], verdict: "reentrancy,tx-origin", findingCount: 2,
    findings: [
      { kind: "tx-origin", severity: "high", line: 67, title: "tx.origin used for auth", why: "phishing" },
      { kind: "reentrancy", severity: "critical", line: 69, title: "External call before state update", why: "re-entry" },
    ],
  }, "run-7");
  expect(html).toStartWith("<!doctype html><html");
  expect(html).toContain("<h1>a.sol</h1>");
  expect(html).toContain("run run-7");
  expect(html.indexOf("SC-01 External call before state update")).toBeLessThan(html.indexOf("SC-02 tx.origin used for auth"));
  expect(html).toContain(`<div class="count critical"><b>1</b>`);
  expect(html).toContain(`<div class="count medium"><b>0</b>`);
});

test("a clean contract says so", () => {
  expect(renderReport({ file: "a.sol", kinds: [], verdict: "", findingCount: 0, findings: [] }, "run-1")).toContain("No findings.");
});
