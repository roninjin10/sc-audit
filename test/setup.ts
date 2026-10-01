// Importing a workflow opens <nearest .smithers/ dir>/smithers.db. Run tests
// from a throwaway directory so `bun test` never touches the project's runs.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "sc-audit-test-"));
process.chdir(dir);
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
