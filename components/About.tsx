"use client";
import { Closing } from "./Closing";
import { Footer } from "./Footer";
import { Kit } from "./Kit";
import { Literature } from "./Literature";
import { Refusals } from "./Refusals";
import { Clear, usePose, useWide } from "./World";

export function About() {
  const wide = useWide();
  usePose({ letters: 0, camZ: wide ? 3.5 : 4.2, camX: wide ? -0.98 : 0, look: wide ? 0.12 : 0.36, contour: 0.35, spin: 0.6 });
  return (<>
    <Clear className="min-h-svh"><div className="flex min-h-svh flex-col justify-between gap-16 px-4 pt-24 pb-10 sm:px-8 md:pt-28">
      <h1 className="head text-[clamp(1.85rem,6vw,7rem)] max-md:-mx-4 max-md:-mt-10 max-md:bg-paper max-md:px-4 max-md:pt-6 max-md:pb-5">An institute<br />of one subject</h1>
      <div className="max-w-[35rem] text-lg max-md:bg-paper/65 max-md:p-4 max-md:backdrop-blur-sm"><p className="text-[clamp(1.3rem,2vw,1.8rem)] leading-snug font-semibold">The body is the laboratory. The individual is the experiment. Behavior is the evidence.</p><p className="mt-5 text-synapse/85">FAI LAB is a research platform for movement, performance, behavior and identity. We design experiments a person can conduct on themselves, with instruments simple enough to use honestly: a movement, a prediction, a result and a written conclusion. Repeated, they form a record of who you have demonstrated yourself to be.</p></div>
    </div></Clear>
    <Refusals /><Literature /><Kit /><Closing /><Footer />
  </>);
}
