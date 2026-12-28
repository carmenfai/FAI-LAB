import type { jsPDF as Doc } from "jspdf";
import { departmentName } from "@/content/departments";
import { code, type Experiment } from "@/content/experiments";
import { dayWords, measures, readDays, sectionsFor, type Field } from "@/content/report";
import { saveFile } from "./save";
import { asset, stamp, type Report } from "./store";

const W = 612, H = 792, M = 46, INK = "#06161d", MUTE = "#54707a", RULE = "#b5c9cf", ICE = "#dcebf0";
let fonts: { regular: string; bold: string; black: string; chars: string } | null = null;

async function open() {
  const { jsPDF } = await import("jspdf");
  fonts ??= await fetch(asset("fonts/pdf-fonts.json")).then((r) => r.json());
  const d = new jsPDF({ unit: "pt", format: "letter", compress: true });
  for (const k of ["regular", "bold", "black"] as const) { d.addFileToVFS(`${k}.ttf`, fonts![k]); d.addFont(`${k}.ttf`, k, "normal"); }
  return d;
}
/** Characters outside the typeface would print as gaps, so mark them instead. */
const clean = (s: string) => [...s.normalize("NFC")].map((c) => (c === "\n" || (c >= " " && c <= "~") || fonts!.chars.includes(c) ? c : c === "\t" || c === "\r" ? " " : "?")).join("");
const image = async (name: string) => {
  const b = await fetch(asset(`plates/${name}.jpg`)).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
  if (!b) return null;
  return new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(f.result as string); f.readAsDataURL(b); });
};
const longDate = (s: string) => { const [y, m, d] = s.split("-").map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : ""; };

async function write(d: Doc, x: Experiment, r: Report | null, subject: string) {
  const v = r?.values ?? {};
  let y = M;
  const font = (f: string, size: number, color = INK) => { d.setFont(f, "normal"); d.setFontSize(size); d.setTextColor(color); };
  const room = (h: number) => { if (y + h > H - 58) { d.addPage(); y = M; font("bold", 9); d.text("FAI LAB", M, y); font("regular", 9, MUTE); d.text(`Experiment ${code(x.no)}, continued`, W - M, y, { align: "right" }); d.setDrawColor(INK); d.setLineWidth(1); d.line(M, y + 8, W - M, y + 8); y += 30; } };

  // Header, with the film itself
  const pic = await image(x.plate);
  if (pic) d.addImage(pic, "JPEG", W - M - 190, y, 190, 152);
  font("black", 17); d.text("FAI LAB", M, y + 14);
  font("regular", 9.5, MUTE); d.text("Laboratory report", M, y + 29);
  font("bold", 11); d.text(`Experiment ${code(x.no)}`, M, y + 66);
  font("black", 21); const t = d.splitTextToSize(clean(x.title.toUpperCase()), W - M * 2 - 212) as string[];
  d.text(t, M, y + 89, { lineHeightFactor: 1.02 });
  font("regular", 9.5, MUTE); d.text(clean(x.protocol ? x.movement : `${x.movement}, ${x.minutes} minutes`), M, y + 150);
  y += 176;
  // Subject strip
  d.setFillColor(INK); d.rect(M, y, 20, 20, "F"); font("black", 11, "#ffffff"); d.text("A", M + 10, y + 14.2, { align: "center" }); font("black", 12.5); d.text("Subject information", M + 30, y + 14.6);
  y += 30;
  d.setFillColor(ICE); d.rect(M, y, W - M * 2, 42, "F");
  const cells: [string, string][] = [["Date", v.date ? longDate(v.date) : ""], ["Subject", [subject, v.initials].filter(Boolean).join(", ")], ["Division", departmentName(x.department)], ["Principle", x.principle]];
  const cw = [128, 118, 158, 116];
  let cx = M + 10;
  cells.forEach(([k, val], i) => { font("regular", 8, MUTE); d.text(k, cx, y + 15); if (val) { font("bold", 10); d.text(clean(val), cx, y + 30); } else if (!r || i < 2) { d.setDrawColor(MUTE); d.setLineWidth(0.6); d.line(cx, y + 32, cx + cw[i] - 18, y + 32); } cx += cw[i]; });
  y += 60;

  const label = (f: Field, w = W - M * 2, lx = M) => { font("bold", 9.5); const l = d.splitTextToSize(clean(f.label), w) as string[]; d.text(l, lx, y); return l.length * 12; };
  for (const s of sectionsFor(x).slice(1)) {
    const has = s.fields.some((f) => (f.type === "compare" ? measures.some((m) => v[`b_${m.key}`] && v[`r_${m.key}`]) : f.type === "daily" ? readDays(v.daily).some((d) => d.k || d.n) : !!v[f.key]?.trim()));
    if (r && !has && s.id !== "objective") continue;
    room(96);
    d.setFillColor(INK); d.rect(M, y, 20, 20, "F");
    font("black", 11, "#ffffff"); d.text(s.letter, M + 10, y + 14.2, { align: "center" });
    font("black", 12.5); d.text(s.title, M + 30, y + 14.6);
    y += 36;
    if (s.id === "objective") { font("regular", 10); const l = d.splitTextToSize(clean(x.objective), W - M * 2) as string[]; d.text(l, M, y, { lineHeightFactor: 1.35 }); y += l.length * 13.5 + 8; }
    if (s.id === "procedure" && (!r || x.protocol)) { font("regular", 9.5, MUTE); for (const [i, m] of x.method.entries()) { const l = d.splitTextToSize(clean(`${i + 1}. ${m}`), W - M * 2) as string[]; room(l.length * 13); d.text(l, M, y); y += l.length * 13; } y += 7; }

    const small = s.fields.filter((f) => f.type === "number");
    if (small.length && (!r || small.some((f) => v[f.key]))) {
      const per = small.length > 3 ? 2 : 3, w = (W - M * 2) / per; room(44 * Math.ceil(small.length / per));
      small.forEach((f, n) => { const i = n % per; if (n && !i) y += 44; if (r && !v[f.key]) return; font("regular", 8.5, MUTE); d.text(f.label, M + i * w, y); if (r) { font("black", 17); d.text(clean(`${v[f.key]}${f.unit ? ` ${f.unit}` : ""}`), M + i * w, y + 21); } else { d.setDrawColor(MUTE); d.setLineWidth(0.6); d.line(M + i * w, y + 24, M + (i + 1) * w - 40, y + 24); if (f.unit) { font("regular", 8.5, MUTE); d.text(f.unit, M + (i + 1) * w - 36, y + 24); } } });
      y += 44;
    }
    for (const f of s.fields) {
      if (f.type === "number") continue;
      if (f.type === "compare") {
        const cols = [M, M + 250, M + 335, M + 420];
        font("regular", 8.5, MUTE); ["Measurement", "Day 1", "Day 7", "Change"].forEach((t, i) => d.text(t, cols[i], y)); y += 8;
        for (const m of measures) { const a = v[`b_${m.key}`], b = v[`r_${m.key}`]; if (r && (!a || !b)) continue; d.setDrawColor(RULE); d.setLineWidth(0.7); d.line(M, y, W - M, y); y += 16; font("regular", 10); d.text(clean(`${m.label} (${m.unit})`), cols[0], y); font("bold", 10.5); if (r) { const c = Math.round((parseFloat(b) - parseFloat(a)) * 10) / 10; d.text(clean(a), cols[1], y); d.text(clean(b), cols[2], y); d.text(c > 0 ? `+${c}` : String(c), cols[3], y); } y += 8; }
        y += 18; continue;
      }
      if (f.type === "daily") {
        readDays(v.daily).forEach((a, i) => {
          if (r && !a.k && !a.n) return;
          const l = r && a.n ? (d.splitTextToSize(clean(a.n), W - M * 2 - 150) as string[]) : [""];
          room(14 * l.length + 12); font("bold", 10); d.text(`Day ${i + 1}`, M, y); font("regular", 10);
          if (r) { d.text(a.k ? dayWords[a.k] : "Not logged", M + 52, y); d.text(l, M + 150, y, { lineHeightFactor: 1.35 }); }
          else { let bx = M + 52; for (const o of Object.values(dayWords)) { d.setDrawColor(INK); d.setLineWidth(0.8); d.rect(bx, y - 7, 8, 8); font("regular", 9); d.text(o, bx + 12, y); bx += 24 + d.getTextWidth(o); } }
          y += 14 * l.length; d.setDrawColor(RULE); d.setLineWidth(0.7); d.line(M, y - 5, W - M, y - 5); y += 11;
        });
        y += 8; continue;
      }
      const val = v[f.key]?.trim();
      if (r && !val) continue;
      const f2 = f.key === "application" ? { ...f, label: x.application } : f;
      if (f.type === "scale") {
        room(46); const h = label(f2); y += h + 3;
        const st = 26;
        for (let i = 1; i <= 10; i++) { const on = Number(val) === i, bx = M + (i - 1) * st; if (on) { d.setFillColor(INK); d.rect(bx, y - 8, 20, 20, "F"); } else { d.setDrawColor(RULE); d.setLineWidth(0.8); d.rect(bx, y - 8, 20, 20); } font("bold", 9.5, on ? "#ffffff" : MUTE); d.text(String(i), bx + 10, y + 5.4, { align: "center" }); }
        font("regular", 8.5, MUTE); d.text(`1 is ${f.low!.toLowerCase()}, 10 is ${f.high!.toLowerCase()}`, M + 10 * st + 8, y + 5); y += 32;
      } else if (f.type === "choice") {
        room(40); const h = label(f2); y += h + 4; let bx = M;
        for (const o of f.options!) { const on = val === o; d.setDrawColor(INK); d.setLineWidth(0.9); if (on) { d.setFillColor(INK); d.rect(bx, y - 8, 10, 10, "FD"); } else d.rect(bx, y - 8, 10, 10); font(on ? "bold" : "regular", 10); d.text(o, bx + 16, y); bx += 34 + d.getTextWidth(o); }
        y += 22;
      } else {
        const lh = 14;
        room(r ? 34 : 74); const h = label(f2); y += h + 2;
        if (r) { font("regular", 10.5); const l = d.splitTextToSize(clean(val!), W - M * 2) as string[]; for (const line of l) { room(lh); font("regular", 10.5); d.text(line, M, y); y += lh; } y += 8; }
        else { d.setDrawColor(RULE); d.setLineWidth(0.7); for (let i = 0; i < 2; i++) { y += 19; d.line(M, y - 5, W - M, y - 5); } y += 15; }
      }
    }
    y += 6;
  }
}
function foot(d: Doc, from = 1) {
  const n = d.getNumberOfPages();
  for (let i = from; i <= n; i++) { d.setPage(i); d.setDrawColor(INK); d.setLineWidth(1); d.line(M, H - 42, W - M, H - 42); d.setFont("bold", "normal"); d.setFontSize(8.5); d.setTextColor(INK); d.text("Build the evidence.", M, H - 28); d.setFont("regular", "normal"); d.setTextColor(MUTE); d.text("Data measures behavior and development, not human value.", W / 2, H - 28, { align: "center" }); d.text(`${i} of ${n}`, W - M, H - 28, { align: "right" }); }
}
const name = (s: string) => s.replace(/[^\w ]+/g, "").trim().replace(/ +/g, "-");

export async function reportPdf(x: Experiment, r: Report | null, subject = "") {
  const d = await open();
  await write(d, x, r, subject); foot(d);
  return saveFile(`FAI-LAB-${code(x.no)}-${r ? r.values.date || "report" : "blank-report"}.pdf`, d.output("blob"));
}
/** The running log: every data point, grouped by day. */
function writeLog(d: Doc, logs: Report[], subject: string) {
  let y = M;
  const font = (f: string, size: number, color = INK) => { d.setFont(f, "normal"); d.setFontSize(size); d.setTextColor(color); };
  const head = (first: boolean) => { font("black", first ? 30 : 11); d.text("DATA LOG", M, y + (first ? 24 : 6)); font("regular", 9.5, MUTE); d.text([subject, `${logs.length} data ${logs.length === 1 ? "point" : "points"}`].filter(Boolean).join(", "), W - M, y + (first ? 24 : 6), { align: "right" }); d.setDrawColor(INK); d.setLineWidth(1); d.line(M, y + (first ? 36 : 14), W - M, y + (first ? 36 : 14)); y += first ? 62 : 38; };
  head(true);
  const list = [...logs].sort((a, b) => stamp(a) - stamp(b)); let last = "";
  list.forEach((l) => {
    const v = l.values, what = d.setFont("bold", "normal").setFontSize(11.5).splitTextToSize(clean(v.what ?? ""), 306) as string[], note = v.note ? (d.setFont("regular", "normal").setFontSize(10).splitTextToSize(clean(v.note), 306) as string[]) : [];
    const h = what.length * 14 + note.length * 13 + 14, fresh = v.date !== last;
    if (y + h + (fresh ? 30 : 0) > H - 60) { d.addPage(); y = M; head(false); }
    if (fresh) { last = v.date; d.setFillColor(ICE); d.rect(M, y - 12, W - M * 2, 19, "F"); font("bold", 10); d.text(longDate(v.date), M + 8, y + 1); y += 25; }
    font("regular", 9.5, MUTE); d.text(clean([v.time, v.type].filter(Boolean).join("  ")), M + 8, y); font("bold", 11.5); d.text(what, M + 134, y); font("black", 12); if (v.amount) d.text(clean(`${v.amount} ${v.unit ?? ""}`.trim()), W - M - 8, y, { align: "right" });
    y += what.length * 14; if (v.predicted && v.exertion) { font("regular", 9, MUTE); d.text(`Predicted ${v.predicted}, actual ${v.exertion}`, W - M - 8, y, { align: "right" }); }
    if (note.length) { font("regular", 10); d.text(note, M + 134, y); y += note.length * 13; } y += 6; d.setDrawColor(RULE); d.setLineWidth(0.6); d.line(M + 134, y - 4, W - M, y - 4); y += 11;
  });
}
export async function logPdf(logs: Report[], subject = "") {
  const d = await open(); writeLog(d, logs, subject); foot(d);
  return saveFile(`FAI-LAB-data-log-${logs[0]?.values.date ?? "blank"}.pdf`, d.output("blob"));
}
export async function archivePdf(filed: Report[], catalog: Experiment[], subject = "", logs: Report[] = []) {
  const d = await open();
  const list = [...filed].sort((a, b) => stamp(a) - stamp(b));
  d.setFillColor(INK); d.rect(0, 0, W, H, "F");
  d.setFont("black", "normal"); d.setTextColor("#ffffff"); d.setFontSize(52); d.text("SUBJECT", M, 120); d.text("FILE", M, 168);
  d.setFont("regular", "normal"); d.setFontSize(13); d.setTextColor("#b4dbe9");
  d.text([subject || "Personal archive", `${list.length} documented ${list.length === 1 ? "experiment" : "experiments"}`, ...(logs.length ? [`${logs.length} logged data ${logs.length === 1 ? "point" : "points"}`] : [])], M, 206, { lineHeightFactor: 1.5 });
  d.setFont("bold", "normal"); d.setTextColor("#ffffff"); d.setFontSize(15); d.text(["Identity is not declared.", "It is demonstrated."], M, H - 90, { lineHeightFactor: 1.35 });
  for (const r of list) { const x = catalog.find((c) => c.slug === r.slug); if (!x) continue; d.addPage(); await write(d, x, r, subject); }
  if (logs.length) { d.addPage(); writeLog(d, logs, subject); }
  foot(d, 2);
  return saveFile(`FAI-LAB-${name("subject file")}.pdf`, d.output("blob"));
}
