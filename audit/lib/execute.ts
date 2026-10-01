import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { FlowEngine } from "@smthrs/engine";
import { Action, Interpreter } from "@smthrs/flow";
import { Effect, Layer } from "effect";
import { randomUUID } from "node:crypto";

// A discovered flow module: the flow as default export, its actions as `layer`.
export type FlowModule = { default: any; layer: Layer.Layer<any, any, any> };

// Run a flow module in this process on the in-memory engine: the real actions,
// with no CLI and no durable state. Baseline evals and unit tests use it; agent
// steps need the CLI's Claude Code seat, so they run through runFlow.
export function executeInProcess(module: FlowModule, payload: unknown, services: Layer.Layer<any, any, any> = Layer.empty as Layer.Layer<unknown> as Layer.Layer<any, any, any>) {
  const runtime = Layer.mergeAll(module.layer, Interpreter.layer(module.default)).pipe(
    Layer.provideMerge(services),
    Layer.provideMerge(Action.layerImplementations),
    Layer.provideMerge(FlowEngine.layerMemory),
    Layer.provideMerge(NodeCrypto.layer),
  );
  return Effect.runPromise(
    module.default.execute(payload, { executionId: `in-process-${randomUUID()}` }).pipe(Effect.provide(runtime)) as Effect.Effect<any, any, never>,
  );
}
