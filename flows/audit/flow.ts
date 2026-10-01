// The whole audit pipeline: every scanner in parallel, then one report.
//   bin/smithers flow start audit --data '{"file":"DeFiVulnLabs/src/test/Reentrancy.sol"}' --wait
import * as AgentAction from "@smthrs/agent/AgentAction";
import { Action, Flow } from "@smthrs/flow";
import { Node } from "@smthrs/plan";
import { Effect, Layer, Schema } from "effect";
import { SEAT, scanPrompt } from "../../audit/lib/agent.ts";
import { buildReport } from "../../audit/lib/report.ts";
import { Report, ScanResult } from "../../audit/lib/schema.ts";
import { numbered, readContract } from "../../audit/lib/source.ts";
import { SCANNERS, scannerOf } from "../../audit/scanners/index.ts";
import { toResult } from "../../audit/scanners/scanner.ts";

// Baseline mode: one scanner's regex over the file. Offline and free.
export const Scan = Action.make("audit/Scan", {
  payload: { kind: Schema.String, file: Schema.String },
  success: ScanResult,
});

// Agent mode reads the contract once, then each LLM scanner sees it numbered.
export const Read = Action.make("audit/Read", {
  payload: { file: Schema.String },
  success: Schema.String,
});

export const AgentScan = AgentAction.make("audit/AgentScan", {
  payload: { kind: Schema.String, source: Schema.String },
  output: ScanResult,
  seat: SEAT,
  system: ["You audit Solidity contracts and report findings in the requested shape."],
  prompt: ({ kind, source }) => scanPrompt(kind, scannerOf(kind).prompt, source),
  // The completion is an answer, not a claim about work done, so it needs no judge.
  claimCap: 0,
});

export const Merge = Action.make("audit/Report", {
  payload: { file: Schema.String, scans: Schema.Array(ScanResult) },
  success: Report,
});

export const layer = Layer.mergeAll(
  Scan.toLayer(({ kind, file }) => Effect.sync(() => toResult(kind, scannerOf(kind).baseline(readContract(file))))),
  Read.toLayer(({ file }) => Effect.sync(() => numbered(readContract(file)))),
  AgentScan.layer,
  Merge.toLayer(({ file, scans }) => Effect.succeed(buildReport(file, scans))),
);

const byKind = <N extends Node.Any>(scan: (kind: string) => N) =>
  Node.all(Object.fromEntries(SCANNERS.map((s) => [s.kind, scan(s.kind)])));

// Every scanner over one file: the regex baseline, or the agent over the
// numbered contract. Both arms are in the plan; the mode picks one at run time.
export const scans = (file: string, mode: "baseline" | "agent" | undefined) =>
  Node.succeed(mode ?? "baseline").pipe(
    Node.branch({
      if: (m) => m === "agent",
      then: () => Read.call({ file }).pipe(Node.bindPlanned((source) => byKind((kind) => AgentScan.call({ kind, source })))),
      else: () => byKind((kind) => Scan.call({ kind, file })),
    }),
  );

export default Flow.make("audit", {
  description: "Runs every vulnerability scanner over one Solidity file and merges the findings into a report.",
  capabilities: [],
  effects: { reads: [], writes: [], mode: "expected", onConflict: "serialize", tier: "sealed" },
  payload: { file: Schema.String, mode: Schema.optional(Schema.Literals(["baseline", "agent"])) },
  success: Report,
  error: AgentAction.AgentFailure,
  body: ({ file, mode }) =>
    scans(file, mode).pipe(
      // Planned results allow property reads, not enumeration: read each kind by name.
      Node.bindPlanned((results) => Merge.call({ file, scans: SCANNERS.map((s) => results[s.kind]) })),
    ),
});
