import * as THREE from "three";
import { type Her } from "./her";

/** The figure wearing her own record. The mesh is cut into level plates once, at load, so she can come apart cleanly and close again. */
const PLATE = 0.62;
const parts = (b: string) => (/L$/.test(b) ? (/upperarm|lowerarm|wrist|finger/.test(b) ? 1 : /leg|foot|toe/.test(b) ? 3 : 0) : /R$/.test(b) ? (/upperarm|lowerarm|wrist|finger/.test(b) ? 2 : /leg|foot|toe/.test(b) ? 4 : 0) : 0);

let made: THREE.BufferGeometry | null = null;
export function plates(her: Her) {
  if (made) return made;
  const g = her.geometry, P = g.getAttribute("position"), N = g.getAttribute("normal"), J = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"), I = g.index!, d = her.data;
  const kind = d.bones.map(parts), at = (n: string) => d.rest[d.bones.indexOf(n)], part = new Uint8Array(P.count);
  for (let i = 0; i < P.count; i++) { const s = [0, 0, 0, 0, 0]; for (let k = 0; k < 4; k++) s[kind[J.getComponent(i, k)]] += W.getComponent(i, k); part[i] = s.indexOf(Math.max(...s)); }
  // Each limb gets its own axis, so rows of text wrap around it the way they would around a cylinder.
  const axis = (a: number[], b: number[], wrap: number) => { const o = new THREE.Vector3(...(a as [number, number, number])), z = new THREE.Vector3(...(b as [number, number, number])).sub(o).normalize(), x = new THREE.Vector3(0, 0, 1).addScaledVector(z, -z.z).normalize(); return { o, z, x, y: new THREE.Vector3().crossVectors(z, x), wrap }; };
  const hip = at("root"), ax = [axis([0, 19, hip[2] + 0.1], [0, 0, hip[2] + 0.1], 2), axis(at("upperarm01.L"), at("wrist.L"), 1), axis(at("upperarm01.R"), at("wrist.R"), 1), axis(at("upperleg01.L"), at("foot.L"), 1), axis(at("upperleg01.R"), at("foot.R"), 1)], round = [8.6, 3.0, 3.0, 4.3, 4.3];
  const v = new THREE.Vector3(), key = new Map<string, number>(), pos: number[] = [], nor: number[] = [], sk: number[] = [], sw: number[] = [], uv: number[] = [], pl: number[] = [], idx: number[] = [];
  const ang = (i: number, a: (typeof ax)[number]) => { v.fromBufferAttribute(P, i).sub(a.o); return Math.atan2(v.dot(a.y), v.dot(a.x)) / (Math.PI * 2); };
  const top = 15.9;
  for (let t = 0; t < I.count; t += 3) {
    const q = [I.getX(t), I.getX(t + 1), I.getX(t + 2)], p = part[q[0]], a = ax[p], u = q.map((i) => ang(i, a)); if (Math.max(...u) - Math.min(...u) > 0.5) for (let k = 0; k < 3; k++) if (u[k] < 0) u[k] += 1;
    const y = q.map((i) => P.getY(i)), lo = Math.floor(Math.min(...y) / PLATE), hi = Math.floor(Math.max(...y) / PLATE), last = Math.floor(top / PLATE);
    for (let b = lo; b <= hi; b++) {
      if (b > last && b !== lo) continue; const band = Math.min(b, last);
      for (let k = 0; k < 3; k++) {
        const id = `${q[k]}/${band}/${p}/${u[k] >= 0.5 ? 1 : 0}`; let n = key.get(id);
        if (n === undefined) { n = pos.length / 3; key.set(id, n); const i = q[k]; pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); for (let c = 0; c < 4; c++) { sk.push(J.getComponent(i, c)); sw.push(W.getComponent(i, c)); } v.fromBufferAttribute(P, i).sub(a.o); uv.push(-u[k] * a.wrap, (-v.dot(a.z) / round[p]) * a.wrap); pl.push(band); }
        idx.push(n);
      }
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); o.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(sk, 4)); o.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  o.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); o.setAttribute("aPlate", new THREE.Float32BufferAttribute(pl, 1)); o.setIndex(idx); return (made = o);
}

const rows = ["The Discipline Experiment", "Predicted 8", "Commitment kept", "Roll down", "Actual 5", "The Courage Experiment", "12 min", "Returned after a missed day", "Teaser", "Hypothesis revised", "The Patience Experiment", "Slept 8 hours", "Held at sixty seconds", "Swan", "Anomaly recorded", "Easier than predicted", "The Hundred", "Baseline", "Next trial", "Spine stretch", "Trained as planned", "10 reps", "Observation filed", "Day 7"];
const ROWS = 14;
/** The record she wears: a page of log entries, drawn once. Alpha is unused; brightness is the print. */
export function sheet(size: number) {
  const c = document.createElement("canvas"); c.width = c.height = size; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  const draw = () => {
    const g = c.getContext("2d")!, s = size / 1024, n = ROWS, h = 1024 / n; g.setTransform(s, 0, 0, s, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 1024); g.textBaseline = "middle";
    for (let i = 0; i < n; i++) {
      const r = rows[(i * 5) % rows.length], y = i * h, on = i % 6 === 2;
      if (i % 7 === 5) { g.fillStyle = "#1b2a30"; g.fillRect(12, y + 8, 1000, h - 16); }
      g.fillStyle = on ? "#7fe6cb" : "#506871"; g.font = "600 30px Archivo, sans-serif"; g.textAlign = "right"; g.fillText(String(i + 1).padStart(2, "0"), 76, y + h / 2);
      const w = g.createLinearGradient(100, y, 150, y + h); w.addColorStop(0, on ? "#b9f7e6" : "#9fbcc6"); w.addColorStop(1, "#13222a"); g.fillStyle = w; g.fillRect(100, y + 17, 38, h - 34);
      g.textAlign = "left"; g.fillStyle = on ? "#a5ffe4" : "#eef8fb"; g.font = "700 43px Archivo, sans-serif"; g.fillText(r, 166, y + h / 2, 610);
      g.textAlign = "right"; g.fillStyle = "#6f8992"; g.font = "500 30px Archivo, sans-serif"; g.fillText(`${(i * 7) % 12}:${String((i * 23 + 11) % 60).padStart(2, "0")}`, 992, y + h / 2);
    }
    t.needsUpdate = true;
  };
  draw(); void document.fonts?.load("700 25px Archivo").then(draw); return t;
}

/** One white room of light tubes, described as a function. Everything glossy reflects it, so no reflection maps are held in memory. */
export const studio = /* glsl */ `
  float strip(float a, float n, float w){ float x = abs(fract(a * n) - .5) * 2.; return smoothstep(w, w * .35, x); }
  vec3 room(vec3 r){ float a = atan(r.x, r.z) / 6.28318; float up = r.y;
    float tubes = strip(a + .03, 9., .34) * smoothstep(-.55, -.1, up) * smoothstep(.95, .45, up);
    float lid = smoothstep(.62, .82, up); float base = mix(.05, .30, smoothstep(-.6, .7, up));
    return vec3(.82, .95, 1.) * (base + tubes * .85 + lid * 1.25); }`;
export const film = { uT: { value: 0 }, uBurst: { value: 0 }, uPull: { value: 0 }, uTouch: { value: 9 }, uDay: { value: 1 }, uFlow: { value: 0 }, uFade: { value: 0 } };
/** Where a plate goes when she opens. Kept in one place so hair, shards and plates agree. */
const travel = /* glsl */ `
  uniform float uBurst, uPull, uTouch;
  float hh(float n){ return fract(sin(n * 127.1) * 43758.5453); }
  vec3 travel(float b, out float amt, out float turn){ float y = (b + .5) * ${PLATE}, keep = step(b, ${Math.floor(15.9 / PLATE) - 0.5});
    float wave = smoothstep(0., 1., uBurst * 1.5 - abs(y - 10.) * .045); float near = exp(-pow((y - uTouch) / 2.1, 2.)) * uPull;
    amt = clamp(wave + near, 0., 1.25) * keep; float a = hh(b) * 6.28318; turn = (hh(b + 7.) - .5) * 1.1 * amt;
    return vec3(cos(a) * (.5 + hh(b + 3.) * 1.2), 0., sin(a) * (.5 + hh(b + 5.) * 1.2)) * amt * .62 + vec3(0., (y - 10.4) * .20 * wave * keep, 0.); }`;

export const dataMaterial = (map: THREE.Texture) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...film, map: { value: map }, uCentre: { value: new THREE.Vector3() } },
  vertexShader: /* glsl */ `
    #include <common>
    #include <skinning_pars_vertex>
    ${travel}
    uniform vec3 uCentre; attribute float aPlate; varying vec3 vN, vP; varying vec2 vUv; varying float vY, vB, vA;
    void main(){
      vUv = uv; vY = position.y; vB = aPlate;
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 w = modelMatrix * vec4(transformed, 1.); vec3 n = normalize(mat3(modelMatrix) * objectNormal);
      float a, t; vec3 go = travel(aPlate, a, t); float c = cos(t), s = sin(t); mat3 R = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
      vec3 mid = vec3(uCentre.x, w.y, uCentre.z); w.xyz = mid + R * (w.xyz - mid) + go; vN = R * n; vP = w.xyz; vA = a;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D map; uniform float uT, uDay, uFlow; varying vec3 vN, vP; varying vec2 vUv; varying float vY, vB, vA; ${studio}
    void main(){
      float lo = vB * ${PLATE}, cutTop = step(vB, ${Math.floor(15.9 / PLATE) - 0.5}); if (vY < lo || (cutTop > .5 && vY > lo + ${PLATE})) discard;
      vec3 V = normalize(cameraPosition - vP), N = normalize(vN); bool back = !gl_FrontFacing; if (dot(N, V) < 0.) N = -N;
      vec3 ink = texture2D(map, vec2(vUv.x, vUv.y - uFlow)).rgb; float f = pow(1. - clamp(dot(N, V), 0., 1.), 3.6);
      vec3 col = vec3(.0025, .0035, .0045) + room(reflect(-V, N)) * (.016 + f * .80) * mix(.6, 1., uDay) + ink * (.92 - f * .55);
      // Inside she is light
      if (back) col = vec3(.42, .86, .92) * (.35 + .5 * smoothstep(.0, 1., vA)) + ink * .9;
      float e = min(vY - lo, mix(9., lo + ${PLATE} - vY, cutTop)), open = smoothstep(.02, .25, vA); col = mix(col, vec3(.86, .98, 1.), open * smoothstep(.055, .012, e));
      gl_FragColor = vec4(pow(max(col, 0.), vec3(.4545)), 1.);
    }` });

export const chrome = () => new THREE.ShaderMaterial({ uniforms: { ...film, uTone: { value: 1 }, uShow: { value: 1 } }, transparent: true,
  vertexShader: `varying vec3 vN, vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `uniform float uTone, uShow; varying vec3 vN, vP; ${studio} void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; vec3 r = reflect(-V, N); float f = pow(1. - clamp(dot(N, V), 0., 1.), 4.);
    // Brushed metal between dark floor and bright ceiling, broken by the horizon line
    float h = smoothstep(-.10, .05, r.y + sin(vP.x * .7) * .05); vec3 m = mix(vec3(.004, .007, .009), vec3(.10, .15, .17), h) * mix(1., .55 + .45 * uTone, h) + room(r) * room(r) * .95 * uTone + vec3(.75, .92, 1.) * smoothstep(.05, .0, abs(r.y - .10)) * .22; m = mix(m, vec3(.8, .9, .95), f * .4); gl_FragColor = vec4(pow(max(m, 0.), vec3(.4545)), uShow);
    }` });

/** Rows of the record torn loose at the moment she opens. */
export function shards(map: THREE.Texture, count: number) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute("position", q.getAttribute("position")); g.setAttribute("uv", q.getAttribute("uv")); g.instanceCount = count;
  const s = new Float32Array(count * 4); for (let i = 0; i < count * 4; i++) s[i] = (Math.sin((i + 1) * 78.233) * 43758.5453) % 1; g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(s.map(Math.abs) as Float32Array<ArrayBuffer>, 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...film, map: { value: map }, uOut: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec4 aSeed; uniform float uOut, uT; varying vec2 vUv; varying float vA; void main(){ float a = aSeed.x * 6.28318 + uT * .25 * (aSeed.z - .5), y = aSeed.y * 18. - 1.; float r = mix(1.4, 5. + aSeed.z * 13., uOut); vec3 c = vec3(cos(a) * r, y + (y - 9.) * uOut * .35, sin(a) * r); vec2 p = position.xy * vec2(3.4, .235) * (.5 + aSeed.w * .8); float t = a + 1.5708 + (aSeed.w - .5) * uOut * 2.; vec3 w = c + vec3(cos(t), 0., sin(t)) * p.x + vec3(0., 1., 0.) * p.y; vUv = vec2(uv.x, (floor(aSeed.y * 14.) + uv.y) / 14.); vA = smoothstep(0., .12, uOut) * smoothstep(1., .55, uOut); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: /* glsl */ `uniform sampler2D map; varying vec2 vUv; varying float vA; void main(){ vec3 k = texture2D(map, vUv).rgb; gl_FragColor = vec4(vec3(.01, .02, .025) + k, vA * .92); }` }));
  m.frustumCulled = false; return m;
}
