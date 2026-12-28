import { useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Archive } from "../components/Archive";
import { ExperimentView } from "../components/ExperimentView";
import Home from "../components/Home";
import { ReportView } from "../components/ReportView";
import { Shell } from "../components/Shell";
import { Studio } from "../components/Studio";
import { SubjectFile } from "../components/SubjectFile";

const page = (h: string) => (h === "archive" || h === "subject-file" || h === "studio" || /^(experiment|report)-/.test(h) ? h : "home");
function App() {
  const [hash, setHash] = useState(location.hash.slice(1));
  useEffect(() => { const f = () => setHash(location.hash.slice(1)); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const p = page(hash);
  useLayoutEffect(() => { const el = p === "home" && hash && hash !== "top" ? document.getElementById(hash) : null; if (el) el.scrollIntoView(); else scrollTo(0, 0); }, [p, hash]);
  return <Shell>{p === "home" ? <Home /> : p === "archive" ? <Archive page /> : p === "subject-file" ? <SubjectFile /> : p === "studio" ? <Studio /> : p.startsWith("experiment-") ? <ExperimentView key={p} slug={p.slice(11)} /> : <ReportView key={p} id={p.slice(7)} />}</Shell>;
}
createRoot(document.getElementById("root")!).render(<App />);
