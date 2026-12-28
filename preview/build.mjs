// Bundles the same components as one static folder (used for the hosted preview).
import { build } from "esbuild";
import path from "node:path";
import postcss from "postcss";
import tw from "@tailwindcss/postcss";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
const out = "preview/dist";
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({ entryPoints: { app: "preview/main.tsx" }, bundle: true, splitting: true, format: "esm", outdir: out, minify: true, jsx: "automatic", target: "es2022",
  plugins: [{ name: "nav", setup(b) { b.onResolve({ filter: /^@\/lib\/nav$/ }, () => ({ path: path.resolve("preview/nav.tsx") })); } }],
  define: { "process.env.NEXT_PUBLIC_PREVIEW": '"1"', "process.env.NEXT_PUBLIC_SUPABASE_URL": '""', "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '""', "process.env.NEXT_PUBLIC_ASSET_BASE": '""', "process.env.NODE_ENV": '"production"' }, banner: { js: "globalThis.process??={env:{}};" }, chunkNames: "[name]-[hash]", tsconfig: "tsconfig.json" });
const css = await postcss([tw({ optimize: true })]).process(await readFile("app/globals.css", "utf8"), { from: "app/globals.css" });
await writeFile(`${out}/app.css`, css.css.replaceAll("/textures/", "textures/").replaceAll("./fonts/", "").replaceAll("fonts/archivo", "archivo"));
await cp("app/fonts/archivo.woff2", `${out}/archivo.woff2`);
for (const d of ["plates", "models", "textures", "fonts"]) await cp(`public/${d}`, `${out}/${d}`, { recursive: true });
await writeFile(`${out}/index.html`, `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>FAI LAB</title>
<meta name="claude:search" content="FAI LAB, a human-performance laboratory and experiment archive. A 3D steel spine reacts to scrolling, visitors browse Pilates experiments by department, fill in a ten-part laboratory report, download PDFs, and watch their Subject File build up with charts. Cold blue, black and brushed steel, X-ray look.">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="app.css"></head>
<body><div id="root"><p style="font:900 17vw/1 Archivo,sans-serif;text-align:center;margin:0;padding:30vh 0 70vh;color:#8da9ad">FAI LAB</p></div><script type="module" src="app.js"></script></body></html>`);
