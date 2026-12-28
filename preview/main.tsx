import { useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { About } from "../components/About";
import { Archive } from "../components/Archive";
import { Community } from "../components/Community";
import { ExperimentView } from "../components/ExperimentView";
import { Footer } from "../components/Footer";
import Home from "../components/Home";
import { ReportView } from "../components/ReportView";
import { Division, ResearchIndex } from "../components/Research";
import { Shell } from "../components/Shell";
import { Story } from "../components/Story";
import { Studio } from "../components/Studio";
import { SubjectFile } from "../components/SubjectFile";
import { usePath } from "./nav";

function App() {
  const p = usePath(), [, a, b] = p.split("/");
  useLayoutEffect(() => { const h = location.hash.slice(1), el = (h === "method" || h === "evidence") && document.getElementById(h); if (el) el.scrollIntoView(); else scrollTo(0, 0); }, [p]);
  const page = a === "lab" ? <><Story /><Footer /></> : a === "research" ? (b ? <Division key={b} id={b} /> : <ResearchIndex />) : a === "experiments" ? (b ? <ExperimentView key={b} slug={b} /> : <><Archive page /><Footer /></>)
    : a === "reports" ? <ReportView key={b} id={b} /> : a === "subject-files" ? <SubjectFile /> : a === "community" ? <Community /> : a === "about" ? <About /> : a === "studio" ? <Studio /> : <Home />;
  return <Shell>{page}</Shell>;
}
createRoot(document.getElementById("root")!).render(<App />);
