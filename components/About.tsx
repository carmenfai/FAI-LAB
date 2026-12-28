"use client";
import { Closing } from "./Closing";
import { Footer } from "./Footer";
import { Kit } from "./Kit";
import { Refusals } from "./Refusals";
import { Clear, usePose, useWide } from "./World";

export function About() {
  const wide = useWide();
  usePose({ letters: 0, camZ: wide ? 3.1 : 5, camX: wide ? -0.66 : 0, look: wide ? 0.05 : -0.3, contour: 0.35, spin: 0.6 });
  return (<>
    <Clear className="min-h-svh"><div className="flex min-h-svh flex-col justify-between gap-16 px-4 pt-24 pb-10 sm:px-8 md:pt-28">
      <h1 className="head text-[clamp(2rem,7.4vw,8.4rem)]">An institute<br />of one subject</h1>
      <div className="max-w-[35rem] text-lg max-md:bg-[#040506]/65 max-md:p-4 max-md:backdrop-blur-sm"><p className="text-[clamp(1.3rem,2vw,1.8rem)] leading-snug font-semibold">The body is the laboratory. The individual is the experiment. Behavior is the evidence.</p><p className="mt-5 text-synapse/85">FAI LAB is a research platform for movement, performance, behavior and identity. We design experiments you can run on yourself, and a place to keep what you find. We are interested in the measurable construction of the self.</p></div>
    </div></Clear>
    <Refusals /><Kit /><Closing /><Footer />
  </>);
}
