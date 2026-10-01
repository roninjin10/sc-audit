/** @jsxImportSource smthrs */
// The talk. A Smithers workflow whose one Task is a keyboard-driven slideshow.
// Forked from smithers/.smithers/workflows/demo.tsx (the technical deck).
//   bin/deck            # from sc-audit/
//   bin/deck 12         # start at slide 13
import { createSmithers } from "smthrs";
import { z } from "zod/v4";
import { runSlideshow } from "./lib/show";
import { SLIDES } from "./slides";

const { Workflow, Task, smithers, outputs } = createSmithers({
  input: z.object({ startAt: z.number().int().min(0).default(0) }),
  slideshow: z.object({ finished: z.boolean() }),
});

export default smithers((ctx) => (
  <Workflow name="audit-talk">
    <Task id="slideshow" output={outputs.slideshow}>
      {async () => {
        await runSlideshow(SLIDES, ctx.input.startAt);
        return { finished: true };
      }}
    </Task>
  </Workflow>
));
