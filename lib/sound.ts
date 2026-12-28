"use client";
/** Interface sound, made in the browser. Off until someone turns it on. */
let ctx: AudioContext | null = null, master: GainNode | null = null;
export let soundOn = false;
const subs = new Set<() => void>();
export const onSound = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function toggleSound() {
  soundOn = !soundOn;
  if (soundOn && !ctx) {
    ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const low = ctx.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 190; low.connect(master);
    for (const [f, g] of [[54, 0.5], [54.35, 0.5], [108.3, 0.16], [162.4, 0.06]]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = f; v.gain.value = g; o.connect(v).connect(low); o.start(); }
  }
  if (ctx && master) { void ctx.resume(); master.gain.setTargetAtTime(soundOn ? 0.09 : 0, ctx.currentTime, 0.5); }
  subs.forEach((f) => f());
}
export function tick(high = false) {
  if (!soundOn || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = "sine"; o.frequency.setValueAtTime(high ? 2100 : 1350, t); o.frequency.exponentialRampToValueAtTime(high ? 1500 : 820, t + 0.05);
  g.gain.setValueAtTime(0.028, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.1);
}
