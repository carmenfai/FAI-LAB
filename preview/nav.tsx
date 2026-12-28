import { useEffect, useState, type AnchorHTMLAttributes } from "react";
const toHash = (p: string) => (p === "/" ? "#top" : p.includes("#") ? "#" + p.split("#")[1] : "#" + p.slice(1).replace("experiments/", "experiment-").replace("reports/", "report-").replace("research/", "research-"));
export const Link = ({ href, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href.startsWith("/") ? toHash(href) : href} {...p} />;
export const useGo = () => (path: string) => { location.hash = toHash(path); };
export const toPath = (h: string) =>
  ["research", "experiments", "subject-files", "community", "about", "studio", "privacy", "cookies", "terms", "accessibility", "contact"].includes(h) ? "/" + h
    : h.startsWith("experiment-") ? "/experiments/" + h.slice(11) : h.startsWith("report-") ? "/reports/" + h.slice(7) : h.startsWith("research-") ? "/research/" + h.slice(9) : "/";
export function usePath() {
  const [p, set] = useState(toPath(location.hash.slice(1)));
  useEffect(() => { const f = () => set(toPath(location.hash.slice(1))); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return p;
}
