// The talk. A Smithers flow whose one action is a keyboard-driven slideshow.
//   bin/deck            # from sc-audit/
//   bin/deck 12         # start at slide 12
//   bin/deck --check    # rehearse: render every slide headlessly, fail on a broken demo
import { Action, Flow } from "@smthrs/flow";
import { Effect, Schema } from "effect";
import { rehearse, runSlideshow } from "../../deck/lib/show.ts";
import { SLIDES } from "../../deck/slides/index.ts";

export const Slideshow = Action.make("deck/Slideshow", {
  payload: { startAt: Schema.Number, rehearse: Schema.Boolean },
  success: Schema.Struct({ finished: Schema.Boolean }),
});

export const layer = Slideshow.toLayer(({ startAt, rehearse: headless }) =>
  Effect.promise(async () => {
    if (!headless) {
      await runSlideshow(SLIDES, startAt);
      return { finished: true };
    }
    const failures = await rehearse(SLIDES, startAt);
    if (failures.length) throw new Error(`${failures.length} slide(s) failed:\n${failures.join("\n")}`);
    return { finished: true };
  }),
);

export default Flow.make("deck", {
  description: "The sc-audit talk: a terminal slideshow whose live slides run the real pipeline.",
  capabilities: [],
  effects: { reads: [], writes: [], mode: "expected", onConflict: "serialize", tier: "sealed" },
  payload: { startAt: Schema.Number, rehearse: Schema.Boolean },
  success: Schema.Struct({ finished: Schema.Boolean }),
  body: (payload) => Slideshow.call(payload),
});
