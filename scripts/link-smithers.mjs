// Smithers 1.x is not on npm yet. Link its packages from a source checkout:
// SMITHERS_HOME (default ~/smithers), built per its installation guide
// (pnpm install, then cargo build -p smithers-ffi --bin smithers-jj-export).
// Runs as postinstall, because `bun install` removes links it did not create.
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs"
import { homedir } from "node:os"
import { join, resolve } from "node:path"

const home = resolve(process.env.SMITHERS_HOME ?? join(homedir(), "smithers"))
if (!existsSync(join(home, "node_modules", "effect"))) {
  console.error(`link-smithers: no installed Smithers 1.x checkout at ${home}. Clone smithersai/smithers there and run pnpm install, or set SMITHERS_HOME.`)
  process.exit(1)
}

// Agent steps here set AgentAction's per-step claimCap and need the Claude Code
// session cleanup, both on smithersai/smithers main since 9ebe8a9.
const agentAction = join(home, "packages/smithers/agent/src/AgentAction.ts")
if (existsSync(agentAction) && !readFileSync(agentAction, "utf8").includes("options.claimCap")) {
  console.error(`link-smithers: ${home} predates smithersai/smithers 9ebe8a9, which agent mode needs. Update the checkout.`)
  process.exit(1)
}

// Every @smthrs/* workspace package in the checkout, by name.
const packages = new Map()
const visit = (dir, depth) => {
  if (depth > 5) return
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "node_modules" || entry.name.startsWith(".")) continue
    const path = join(dir, entry.name)
    const manifest = join(path, "package.json")
    if (existsSync(manifest)) {
      const { name } = JSON.parse(readFileSync(manifest, "utf8"))
      if (name?.startsWith("@smthrs/") && !packages.has(name)) packages.set(name, path)
    }
    visit(path, depth + 1)
  }
}
visit(join(home, "packages"), 0)

const link = (target, path) => {
  rmSync(path, { recursive: true, force: true })
  symlinkSync(target, path)
}

// One physical copy of Effect, shared with every @smthrs package and the CLI.
link(realpathSync(join(home, "node_modules", "effect")), join("node_modules", "effect"))
link(realpathSync(join(home, "node_modules", "@effect")), join("node_modules", "@effect"))
rmSync(join("node_modules", "@smthrs"), { recursive: true, force: true })
mkdirSync(join("node_modules", "@smthrs"))
for (const [name, path] of packages) link(path, join("node_modules", name))
console.log(`link-smithers: linked ${packages.size} @smthrs packages from ${home}`)
