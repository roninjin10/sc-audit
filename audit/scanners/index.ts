import { overflow } from "./overflow.ts";
import { reentrancy } from "./reentrancy.ts";
import type { Scanner } from "./scanner.ts";
import { txOrigin } from "./tx-origin.ts";

// Add a scanner here and it joins the pipeline's Node.all.
export const SCANNERS = [reentrancy, txOrigin, overflow];
export { reentrancy, txOrigin, overflow };

export function scannerOf(kind: string): Scanner {
  const scanner = SCANNERS.find((s) => s.kind === kind);
  if (!scanner) throw new Error(`No scanner for kind ${kind}`);
  return scanner;
}
