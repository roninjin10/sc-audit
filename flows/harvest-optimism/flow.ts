// Grow the eval set from real audits. An agent reads Optimism's newest
// published security reviews and turns each confirmed finding into a case.
//   bin/smithers flow start harvest-optimism --data '{"reports":3}' --wait
import * as AgentAction from "@smthrs/agent/AgentAction";
import { Action, Flow } from "@smthrs/flow";
import { Node } from "@smthrs/plan";
import { Effect, Layer, Schema } from "effect";
import { SEAT } from "../../audit/lib/agent.ts";
import { newestReports } from "../../audit/harvest/reports.ts";
import { writeCases } from "../../audit/harvest/write-cases.ts";
import { SCANNERS } from "../../audit/scanners/index.ts";

const Report = Schema.Struct({ name: Schema.String, url: Schema.String, text: Schema.String });
const Harvested = Schema.Struct({
  kind: Schema.String,
  source: Schema.String, // URL of the report that confirmed the finding
  url: Schema.String, // raw.githubusercontent.com URL of the audited file, pinned to a commit
  summary: Schema.String,
});

// Deterministic: list the reports on GitHub and extract their text.
export const Reports = Action.make("harvest/Reports", {
  payload: { limit: Schema.Number },
  success: Schema.Array(Report),
});

const Cases = Schema.Struct({ cases: Schema.Array(Harvested) });

// One report per agent call. The completion is an answer (a list of cases),
// not a claim about work done, so it needs no judge.
export const Harvest = AgentAction.make("harvest/Harvest", {
  payload: { report: Report },
  output: Cases,
  seat: SEAT,
  claimCap: 0,
  system: ["You extract confirmed findings from smart contract audit reports."],
  prompt: ({ report }) =>
    [
      `Return one case for each finding in the security review below that meets all of these:`,
      "- rated medium or higher",
      "- the finding names the Solidity (.sol) file it is in",
      "- the report links or names the commit it audited (the Links section lists the report's links)",
      "For each case:",
      `- kind: the vulnerability kind. Use ${SCANNERS.map((s) => s.kind).join(", ")} when they apply, else a short kebab-case name`,
      `- source: ${report.url}`,
      "- url: https://raw.githubusercontent.com/ethereum-optimism/optimism/<40-char audited commit>/<path to the .sol file>",
      "- summary: one line",
      "Return at most 5 cases. If no finding meets all three conditions, return an empty list: that is a complete answer.",
      `\n--- ${report.name}\n${report.text}`,
    ].join("\n"),
});

// Deterministic: download each contract and write runnable cases to audit/harvest/out/.
export const Write = Action.make("harvest/Write", {
  payload: { results: Schema.Array(Cases) },
  success: Schema.Struct({ path: Schema.String, count: Schema.Number, skipped: Schema.Array(Schema.String) }),
});

export const layer = Layer.mergeAll(
  Reports.toLayer(({ limit }) => Effect.promise(() => newestReports(limit))),
  Harvest.layer,
  Write.toLayer(({ results }) => Effect.promise(() => writeCases(results.flatMap((r) => r.cases)))),
);

export default Flow.make("harvest-optimism", {
  description: "Turns findings from Optimism's newest security reviews into runnable eval cases.",
  capabilities: ["net:get:api.github.com", "net:get:raw.githubusercontent.com", "fs:write:audit/harvest/out/**"],
  effects: { reads: [], writes: ["audit/harvest/out/**"], mode: "expected", onConflict: "serialize", tier: "compensable" },
  payload: { reports: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 10 })) },
  success: Schema.Struct({ path: Schema.String, count: Schema.Number, skipped: Schema.Array(Schema.String) }),
  error: AgentAction.AgentFailure,
  body: ({ reports }) => {
    // The payload fixes the fan-out width at plan time; each agent reads one report.
    const slots = Array.from({ length: reports }, (_, i) => `report${i}`);
    return Reports.call({ limit: reports }).pipe(
      Node.bindPlanned((found) => Node.all(Object.fromEntries(slots.map((slot, i) => [slot, Harvest.call({ report: found[i] })])))),
      Node.bindPlanned((harvested) => Write.call({ results: slots.map((slot) => harvested[slot]) })),
    );
  },
});
