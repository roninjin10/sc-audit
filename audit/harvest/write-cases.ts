import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { ROOT } from "../lib/source.ts";

export type Harvested = { kind: string; source: string; url: string; summary: string };

export const OUT_DIR = "audit/harvest/out";

// The only URLs we download: a Solidity file in the Optimism repo at a commit.
// A branch URL would fetch today's (possibly fixed) code under a verdict that
// expects the bug; a github.com/blob URL would fetch an HTML page.
const PINNED = /^https:\/\/raw\.githubusercontent\.com\/ethereum-optimism\/optimism\/([0-9a-f]{40})\/\S+\.sol$/;

// Pipeline evals pin one exact verdict per contract, so findings in the same
// file merge into one case whose verdict is every kind, sorted. The id is the
// file name plus a hash of the URL: unique per case and safe as a file name.
export function groupByContract(cases: Harvested[]) {
  return Object.entries(Object.groupBy(cases, (c) => c.url)).map(([url, group]) => ({
    id: `op-${basename(url, ".sol").replace(/[^\w.-]/g, "-")}-${createHash("sha1").update(url).digest("hex").slice(0, 7)}`,
    url,
    verdict: [...new Set(group!.map((c) => c.kind))].sort().join(","),
    sources: [...new Set(group!.map((c) => c.source))],
  }));
}

// Download each contract next to the cases so they run like DeFiVulnLabs cases.
// A URL that is not pinned or does not resolve to Solidity is skipped: it is how
// a hallucinated path shows up. A human reviews harvest/out/ before cases move
// into evals/.
export async function writeCases(cases: Harvested[], fetchText = defaultFetch, outDir = OUT_DIR) {
  mkdirSync(resolve(ROOT, outDir, "contracts"), { recursive: true });
  const lines: string[] = [];
  const skipped: string[] = [];
  for (const c of groupByContract(cases)) {
    const src = isPinned(c.url)
      ? await fetchText(c.url).catch((e: Error) => `error: ${e.message}`)
      : "error: not a commit-pinned raw.githubusercontent.com .sol URL";
    if (!src.includes("pragma solidity")) {
      skipped.push(`${c.id}: ${c.url}: ${src.startsWith("error: ") ? src.slice(7) : "not Solidity"}`);
      continue;
    }
    const file = `${outDir}/contracts/${c.id}.sol`;
    writeFileSync(resolve(ROOT, file), src);
    lines.push(JSON.stringify({
      name: c.id,
      input: { file },
      expected: { verdict: c.verdict },
      metadata: { url: c.url, sources: c.sources },
    }));
  }
  const path = `${outDir}/optimism.jsonl`;
  writeFileSync(resolve(ROOT, path), lines.map((l) => l + "\n").join(""));
  return { path, count: lines.length, skipped };
}

// Test the URL fetch() will request: "<sha>/../develop/A.sol" normalizes to a
// branch, and a query or "#x.sol" fragment can dress up any other file.
const isPinned = (url: string) => {
  if (!URL.canParse(url)) return false;
  const u = new URL(url);
  return u.href === url && !u.search && !u.hash && PINNED.test(url);
};

async function defaultFetch(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}
