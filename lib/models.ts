"use client";
import { unpack, type Bone } from "./geometry";
import { asset } from "./store";
export type Packed = Parameters<typeof unpack>[0];
export type Figure = { body: Packed; bones: Packed; spine: [number, number, number][] };
const cache = new Map<string, Promise<unknown>>();
export function model<T>(name: string): Promise<T> {
  if (!cache.has(name)) cache.set(name, fetch(asset(`models/${name}.json`)).then((r) => { if (!r.ok) throw new Error("model"); return r.json(); }));
  return cache.get(name) as Promise<T>;
}
export const figure = (name: string) => model<Figure>(name);
export const vertebrae = () => model<Record<Bone, Packed>>("spine");
/** Figures are stored in metres; the shared unpacker works in tenths. */
export const metres = (p: Packed) => unpack({ ...p, s: p.s * 10 });
export const kindOf = (i: number): Bone => (i < 5 ? "lumbar" : i < 17 ? "thoracic" : "cervical");
export const sizeOf = (i: number) => (i < 5 ? 1.0 - i * 0.02 : i < 17 ? 1.12 - (i - 5) * 0.026 : 1.08 - (i - 17) * 0.02) * 0.092;
