"use client";
/** Routing. The hosted preview swaps this file for a hash-based version. */
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
export const Link = NextLink;
export const usePath = () => usePathname() ?? "/";
export function useGo() {
  const r = useRouter();
  return (path: string) => r.push(path);
}
