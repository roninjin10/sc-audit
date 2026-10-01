/** @jsxImportSource smthrs */
// The talk. A Smithers workflow whose one Task is a keyboard-driven slideshow.
//   bin/deck            # from sc-audit/
//   bin/deck 12         # start at slide 13
//   bin/deck --check    # rehearse: render every slide headlessly, fail on a broken demo
import { createSmithers } from "smthrs";
import { z } from "zod/v4";
import { rehearse, runSlideshow } from "./lib/show";
import { SLIDES } from "./slides";

const { Workflow, Task, smithers, outputs } = createSmithers({
  input: z.object({
    startAt: z.number().int().min(0).default(0),
    rehearse: z.boolean().default(false),
  }),
  slideshow: z.object({ finished: z.boolean() }),
});

export default smithers((ctx) => (
  <Workflow name="audit-talk">
    <Task id="slideshow" output={outputs.slideshow} noRetry>
      {async () => {
        if (!ctx.input.rehearse) {
          await runSlideshow(SLIDES, ctx.input.startAt);
          return { finished: true };
        }
        const failures = await rehearse(SLIDES, ctx.input.startAt);
        if (failures.length) throw new Error(`${failures.length} slide(s) failed:\n${failures.join("\n")}`);
        return { finished: true };
      }}
    </Task>
  </Workflow>
));
