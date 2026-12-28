"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Calm } from "./Calm";
import { small } from "@/lib/motion";
import { asset } from "@/lib/store";

/** One sheet on the light table. `plate` is an X-ray image; without one it is a frosted slip of writing. */
export type Sheet = { id: string; plate?: string; code: string; title: string; note?: string; dim?: boolean };
export type TableApi = { x: number; y: number; down: boolean; tap: number };

const W = 1.25, H = 1.06; // film size in table units
type Body = { x: number; y: number; r: number; vx: number; vy: number; vr: number; lift: number; hx: number; hy: number; hr: number; free: boolean; z: number; bend: number };

/** Film lets light through where the X-ray is pale. So each sheet multiplies the table beneath it, and stacks darken like the real thing. */
const film = () => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, blendEquation: THREE.AddEquation,
  uniforms: { t: { value: null }, uLift: { value: 0 }, uBend: { value: 0 }, uSlip: { value: 0 }, uFade: { value: 1 }, uGlare: { value: new THREE.Vector2() } },
  vertexShader: `uniform float uBend, uLift; varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec3 p = position; float k = uBend * (p.x * p.x * .8 + p.y * p.x * .5); vZ = k; p.z += k + uLift * .22; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform sampler2D t; uniform float uSlip, uFade, uLift, uBend; uniform vec2 uGlare; varying vec2 vUv; varying float vZ;
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    void main(){ float d = box((vUv - .5) * vec2(1.25, 1.06), vec2(.625, .53), .035); float a = 1. - smoothstep(-.003, .003, d); if (a < .01) discard;
      vec4 s = texture2D(t, vUv); float lum = pow(s.r, 1.12);
      float pass = uSlip > .5 ? mix(.80, .05, s.r) : .035 + lum * .93;
      float edge = smoothstep(-.012, -.001, d);
      float g = exp(-pow((vUv.x + vUv.y * .35 - .5 - uGlare.x) * 5., 2.)) * .10 + exp(-pow((vUv.x + vUv.y * .35 - .2 - uGlare.x) * 16., 2.)) * .05 + abs(uBend) * .25 * smoothstep(.2, 1., vUv.x);
      vec3 add = vec3(.72,.90,.96) * (g * (.35 + uLift) + edge * .16);
      float f = a * uFade; gl_FragColor = vec4(add * f, mix(1., pass, f)); }`,
});
const shade = () => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uA: { value: 0.2 }, uS: { value: 0.1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float uA, uS; varying vec2 vUv; void main(){ vec2 q = abs(vUv - .5) * vec2(1.85, 1.66) - vec2(.625, .53); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); gl_FragColor = vec4(0., 0., 0., 1. - uA * (1. - smoothstep(-uS, uS, d))); }`,
});
const table = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { uT: { value: 0 }, uP: { value: new THREE.Vector2() } },
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform vec2 uP; uniform float uT; varying vec2 vP; float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    float line(float x, float w){ float d = abs(fract(x - .5) - .5) / fwidth(x); return 1. - smoothstep(w, w + 1., d); }
    void main(){ float r = length(vP * vec2(.16, .22)); vec3 c = mix(vec3(.90,.965,.985), vec3(.60,.80,.87), smoothstep(.1, 1.1, r));
      c += vec3(.10,.05,.03) * exp(-dot(vP - uP, vP - uP) * .55);
      float grid = max(line(vP.x * 4., .0), line(vP.y * 4., .0)) * .05 + max(line(vP.x, .1), line(vP.y, .1)) * .07;
      c -= grid * vec3(1.,.72,.6); c += (hash(gl_FragCoord.xy) - .5) * .014; gl_FragColor = vec4(c, 1.); }`,
});

const pics = new Map<string, Promise<HTMLImageElement>>();
const pic = (n: string) => { if (!pics.has(n)) pics.set(n, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = asset(`plates/${n}.jpg`); })); return pics.get(n)!; };

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, lh: number, max: number) {
  let line = "", n = 0;
  for (const word of text.split(/\s+/)) { if (g.measureText(line + word).width > w && line) { g.fillText(n === max - 1 ? line.trim().slice(0, -1) + "…" : line, x, y); y += lh; line = ""; if (++n >= max) return y; } line += word + " "; }
  g.fillText(line, x, y); return y + lh;
}
/** Paints a sheet's picture and writing into one texture. White is clear film, black is dense. */
function paint(s: Sheet, tex: THREE.CanvasTexture) {
  const c = tex.image as HTMLCanvasElement, g = c.getContext("2d")!, [w, h] = [c.width, c.height];
  const draw = (img?: HTMLImageElement) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.textBaseline = "alphabetic";
    if (s.plate) {
      if (img) { g.filter = "grayscale(1) contrast(1.25) brightness(1.08)"; const k = Math.max(w / img.width, (h - 96) / img.height); g.drawImage(img, (w - img.width * k) / 2, 0, img.width * k, img.height * k); g.filter = "none"; }
      g.fillStyle = "#050505"; g.fillRect(0, h - 104, w, 104); g.fillStyle = "#fff";
      g.font = "800 54px Archivo, sans-serif"; g.fillText(s.code, 26, h - 34); g.font = "600 31px Archivo, sans-serif"; g.fillText(s.title, 26 + Math.max(118, s.code.length * 34 + 22), h - 55, w - 170); g.fillStyle = "#c8c8c8"; g.font = "400 25px Archivo, sans-serif"; g.fillText(s.note ?? "", 26 + Math.max(118, s.code.length * 34 + 22), h - 22, w - 170);
    } else {
      // On slips, white is ink.
      g.fillStyle = "#fff"; g.font = "800 60px Archivo, sans-serif"; g.fillText(s.code, 34, 82); g.fillRect(34, 104, w - 68, 3);
      g.font = "700 42px Archivo, sans-serif"; const y = wrap(g, s.title, 34, 166, w - 68, 50, 3); g.font = "400 30px Archivo, sans-serif"; if (s.note) wrap(g, s.note, 34, y + 12, w - 68, 40, Math.max(1, Math.floor((h - y - 30) / 40)));
    }
    tex.needsUpdate = true;
  };
  draw();
  if (s.plate) void pic(s.plate).then(draw).catch(() => {});
  void document.fonts?.load("800 54px Archivo").then(() => (s.plate ? pic(s.plate).then(draw) : draw())).catch(() => {});
}
/** Phones see a taller stretch of table, so films stay readable without piling up. */
const tallView = (aspect: number) => (aspect < 0.8 ? 8.6 : 6);
const rnd = (s: string, k: number) => { let h = 2166136261 ^ k; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 10007) / 10007; };

function Sheets({ sheets, api, onOpen, onHold }: { sheets: Sheet[]; api: RefObject<TableApi>; onOpen: (id: string) => void; onHold: (s: Sheet | null) => void }) {
  const { size, camera } = useThree();
  const bodies = useRef(new Map<string, Body>()), nodes = useRef(new Map<string, THREE.Group>());
  const mats = useRef(new Map<string, { f: THREE.ShaderMaterial; s: THREE.ShaderMaterial; tex: THREE.CanvasTexture; key: string }>());
  const geo = useMemo(() => ({ film: new THREE.PlaneGeometry(W, H, 18, 14), shade: new THREE.PlaneGeometry(1.85, 1.66), table: new THREE.PlaneGeometry(40, 40) }), []);
  const bg = useMemo(table, []);
  const top = useRef(1), hold = useRef<{ id: string; dx: number; dy: number; moved: number; t: number; px: number; py: number } | null>(null), was = useRef(false), hover = useRef("");
  const aspect = size.width / size.height;

  for (const s of sheets) {
    const key = `${s.code}|${s.title}|${s.note}|${s.plate}`;
    let m = mats.current.get(s.id);
    if (!m) { const c = document.createElement("canvas"); c.width = 600; c.height = 509; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; const f = film(); f.uniforms.t.value = tex; f.uniforms.uSlip.value = s.plate ? 0 : 1; m = { f, s: shade(), tex, key: "" }; mats.current.set(s.id, m); }
    if (m.key !== key) { m.key = key; paint(s, m.tex); }
  }
  useEffect(() => () => { mats.current.forEach((m) => { m.tex.dispose(); m.f.dispose(); m.s.dispose(); }); mats.current.clear(); }, []);

  // Lay the sheets out like someone just emptied a folder. Dimmed ones slide off the edge.
  useEffect(() => {
    const on = sheets.filter((s) => !s.dim), vh = tallView(aspect), vw = vh * aspect, cols = Math.max(2, Math.min(on.length, Math.round(vw / 1.42))), rows = Math.max(1, Math.ceil(on.length / cols));
    sheets.forEach((s) => {
      const i = on.indexOf(s), a = rnd(s.id, 1), b = rnd(s.id, 2), c = rnd(s.id, 3);
      let hx: number, hy: number, hr: number;
      if (i < 0) { const ang = a * 6.28; hx = Math.cos(ang) * (vw * 0.5 + 1.6); hy = Math.sin(ang) * 4.6; hr = (c - 0.5) * 3; }
      else { const col = i % cols, row = Math.floor(i / cols), n = row === rows - 1 ? on.length - row * cols : cols; const gx = (vw - 1.0) / cols, gy = Math.min(1.5, (vh - (aspect < 0.8 ? 3.1 : 2.1)) / rows); hx = (col - (n - 1) / 2) * gx + (a - 0.5) * 0.36; hy = ((rows - 1) / 2 - row) * gy + (b - 0.5) * 0.2 - 0.45; hr = (c - 0.5) * 0.62; }
      const o = bodies.current.get(s.id);
      if (o) Object.assign(o, { hx, hy, hr, free: false }); else bodies.current.set(s.id, { x: hx * 1.6, y: hy + 5 + a * 3, r: hr + 1.4, vx: 0, vy: 0, vr: 0, lift: 0, hx, hy, hr, free: false, z: ++top.current, bend: 0 });
    });
    for (const id of [...bodies.current.keys()]) if (!sheets.some((s) => s.id === id)) bodies.current.delete(id);
  }, [sheets, aspect]);

  const ray = useMemo(() => ({ v: new THREE.Vector3(), d: new THREE.Vector3() }), []);
  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.04), p = api.current;
    const far = tallView(aspect) / 6; camera.position.set((p.x - 0.5) * 0.5, -0.55 + (p.y - 0.5) * 0.3, 10 * far); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    ray.v.set(p.x * 2 - 1, p.y * 2 - 1, 0.5).unproject(camera); ray.d.copy(ray.v).sub(camera.position).normalize(); const k = -camera.position.z / ray.d.z, mx = camera.position.x + ray.d.x * k, my = camera.position.y + ray.d.y * k;
    bg.uniforms.uP.value.set(mx, my); bg.uniforms.uT.value = clock.elapsedTime;
    const hit = () => { let best: [string, Body] | null = null; for (const [id, b] of bodies.current) { const c = Math.cos(-b.r), s = Math.sin(-b.r), x = mx - b.x, y = my - b.y, u = x * c - y * s, v = x * s + y * c; if (Math.abs(u) < W / 2 && Math.abs(v) < H / 2 && (!best || b.z > best[1].z)) best = [id, b]; } return best; };
    if (p.down && !was.current) { const h = hit(); if (h && !sheets.find((s) => s.id === h[0])?.dim) { h[1].z = ++top.current; h[1].free = true; hold.current = { id: h[0], dx: mx - h[1].x, dy: my - h[1].y, moved: 0, t: clock.elapsedTime, px: mx, py: my }; onHold(sheets.find((s) => s.id === h[0]) ?? null); } }
    if (!p.down && was.current && hold.current) { const h = hold.current; if (h.moved < 0.12 && clock.elapsedTime - h.t < 0.45) onOpen(h.id); hold.current = null; onHold(null); }
    was.current = p.down;
    if (!p.down) hover.current = hit()?.[0] ?? "";
    const vh = tallView(aspect), vw = vh * aspect;
    for (const [id, b] of bodies.current) {
      const held = hold.current?.id === id;
      if (held) {
        const h = hold.current!; h.moved += Math.hypot(mx - h.px, my - h.py); h.px = mx; h.py = my;
        const ax = (mx - h.dx - b.x) * 190 - b.vx * 22, ay = (my - h.dy - b.y) * 190 - b.vy * 22; b.vx += ax * dt; b.vy += ay * dt;
        b.vr += ((h.dx * ay - h.dy * ax) * 0.012 - b.vr * 5) * dt;
      } else if (b.free) {
        const f = Math.exp(-dt * 2.6); b.vx *= f; b.vy *= f; b.vr *= Math.exp(-dt * 2.2);
        if (Math.abs(b.x) > vw / 2 - 0.2) { b.x = Math.sign(b.x) * (vw / 2 - 0.2); b.vx *= -0.35; } if (Math.abs(b.y) > vh * 0.45) { b.y = Math.sign(b.y) * vh * 0.45; b.vy *= -0.35; }
      } else { b.vx += ((b.hx - b.x) * 26 - b.vx * 8.4) * dt; b.vy += ((b.hy - b.y) * 26 - b.vy * 8.4) * dt; b.vr += ((b.hr - b.r) * 22 - b.vr * 7.4) * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
      b.lift += ((held ? 1 : hover.current === id && !p.down ? 0.42 : 0) - b.lift) * (1 - Math.exp(-dt * 10));
      b.bend += (THREE.MathUtils.clamp((b.vx * Math.cos(b.r) + b.vy * Math.sin(b.r)) * 0.09, -0.6, 0.6) - b.bend) * (1 - Math.exp(-dt * 9));
      const g = nodes.current.get(id), m = mats.current.get(id); if (!g || !m) continue;
      g.position.set(b.x, b.y, 0); g.rotation.z = b.r; g.renderOrder = b.z; (g.children[0] as THREE.Mesh).renderOrder = b.z * 2; (g.children[1] as THREE.Mesh).renderOrder = b.z * 2 + 1;
      g.children[0].position.set(-0.02 + b.lift * 0.1, -0.03 - b.lift * 0.16, 0); g.children[1].scale.setScalar(1 + b.lift * 0.045);
      m.f.uniforms.uLift.value = b.lift; m.f.uniforms.uBend.value = b.bend; m.f.uniforms.uGlare.value.set((mx - b.x) * 0.16, 0); m.s.uniforms.uA.value = 0.24 + b.lift * 0.1; m.s.uniforms.uS.value = 0.035 + b.lift * 0.16;
    }
  });
  return (<>
    <mesh geometry={geo.table} material={bg} renderOrder={-1} />
    {sheets.map((s) => <group key={s.id} ref={(g) => { if (g) nodes.current.set(s.id, g); else nodes.current.delete(s.id); }}><mesh geometry={geo.shade} material={mats.current.get(s.id)!.s} frustumCulled={false} /><mesh geometry={geo.film} material={mats.current.get(s.id)!.f} frustumCulled={false} /></group>)}
  </>);
}

export default function TableScene({ active, ...p }: { sheets: Sheet[]; api: RefObject<TableApi>; active: boolean; onOpen: (id: string) => void; onHold: (s: Sheet | null) => void }) {
  return (
    <Canvas aria-hidden flat linear dpr={small ? [1, 1.5] : [1, 2]} frameloop={active ? "always" : "never"} camera={{ fov: 33.4, position: [0, -0.55, 10], near: 1, far: 40 }} gl={{ antialias: true, alpha: false }} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Calm /><Sheets {...p} />
    </Canvas>
  );
}
