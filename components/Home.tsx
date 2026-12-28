"use client";
import { Archive } from "./Archive";
import { Closing } from "./Closing";
import { Kit } from "./Kit";
import { Refusals } from "./Refusals";
import { Story } from "./Story";

export default function Home() {
  return (
    <>
      <Story />
      <Refusals />
      <Archive id="experiments" />
      <Kit />
      <Closing />
    </>
  );
}
