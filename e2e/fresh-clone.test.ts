// What a fork gets: clone the committed HEAD, install from the lockfile (which
// links SMITHERS_HOME), and run the checks and one audit. Catches uncommitted
// files and lockfile drift. It tests HEAD, so commit before running it.
import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REPO } from "./workspace";

const dir = join(mkdtempSync(join(tmpdir(), "sc-audit-clone-")), "sc-audit");
afterAll(() => rmSync(join(dir, ".."), { recursive: true, force: true }));

const sh = (cmd: string, cwd = dir) => {
  const r = spawnSync("bash", ["-o", "pipefail", "-c", cmd], { cwd, encoding: "utf8", timeout: 600_000 });
  return { code: r.status ?? 1, out: `${r.stdout}${r.stderr}` };
};

test("a fresh clone installs, passes its checks, and audits a contract", () => {
  const steps = [
    [`git clone -q "${REPO}" "${dir}"`, join(dir, "..")],
    // The submodule comes from the local checkout so the test needs no network.
    [`git config submodule.DeFiVulnLabs.url "${REPO}/DeFiVulnLabs" && git -c protocol.file.allow=always submodule -q update --init`],
    ["bun install --frozen-lockfile"],
    ["bun run typecheck"],
    ["bun run test"],
    [`bin/smithers flow start audit --data '{"file":"DeFiVulnLabs/src/test/Overflow.sol"}' --wait --silent`],
  ];
  for (const [cmd, cwd] of steps) {
    const r = sh(cmd, cwd);
    expect(r.code, `${cmd}\n${r.out}`).toBe(0);
  }
}, 900_000);
