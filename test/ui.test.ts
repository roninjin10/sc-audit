import { expect, test } from "bun:test";
import { normalizeRow } from "smthrs/gateway-react";
import { reportOf } from "../audit/ui/report-row";

// useRow is normalizeRow over the gateway's node-output response.
test("a pending report task is not a report", () => {
  expect(reportOf(normalizeRow({ status: "pending", row: null, schema: { fields: [] } }))).toBeUndefined();
  expect(reportOf(undefined)).toBeUndefined();
});

test("a finished report row is a report, with findings parsed", () => {
  const row = { file: "a.sol", kinds: '["tx-origin"]', verdict: "tx-origin", finding_count: 1, findings: '[{"kind":"tx-origin"}]' };
  expect(reportOf(normalizeRow({ status: "finished", row }))).toMatchObject({ file: "a.sol", findings: [{ kind: "tx-origin" }] });
});
