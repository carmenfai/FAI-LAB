import type { AnchorHTMLAttributes } from "react";
const toHash = (p: string) => {
  if (p === "/") return "#top";
  if (p.startsWith("/#")) return p.slice(1);
  return "#" + p.slice(1).replace("experiments/", "experiment-").replace("reports/", "report-");
};
export const Link = ({ href, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href.startsWith("/") ? toHash(href) : href} {...p} />;
export const useGo = () => (path: string) => { location.hash = toHash(path); };
