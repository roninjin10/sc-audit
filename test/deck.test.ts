import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ROOT } from "../deck/lib/run.ts";
import { rehearse } from "../deck/lib/show.ts";
import { SLIDES } from "../deck/slides/index.ts";

const SLIDE_DIR = resolve(ROOT, "deck/slides");
const visible = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, "");

test("rehearsing past the last slide is an error, not an empty pass", async () => {
  await expect(rehearse(SLIDES, SLIDES.length)).rejects.toThrow(`No slide ${SLIDES.length}`);
});

describe("slides", () => {
  test("every file a slide tells you to open exists", () => {
    const paths = readdirSync(SLIDE_DIR).flatMap((f) =>
      [...readFileSync(resolve(SLIDE_DIR, f), "utf8").matchAll(/nvim\("([^"]+)"/g)].map((m) => m[1]),
    );
    expect(paths.length).toBeGreaterThan(5);
    for (const p of paths) expect(existsSync(resolve(ROOT, p)), p).toBe(true);
  });

  describe("static slides fit an 80-column terminal", () => {
    let out = "";
    const write = process.stdout.write;
    beforeEach(() => {
      out = "";
      process.stdout.write = ((s: string) => ((out += s), true)) as typeof process.stdout.write;
    });
    afterEach(() => { process.stdout.write = write; });

    test.each(SLIDES.filter((s) => !s.live).map((s) => [s.title, s]))("%s", async (_t, slide: any) => {
      await slide.render();
      for (const l of visible(out).split("\n")) expect(l.length, l).toBeLessThanOrEqual(80);
    });
  });
});
