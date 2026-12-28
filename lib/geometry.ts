import * as THREE from "three";
import letters from "./letters.json";

type Packed = { s: number; p: string; n: string; i: string };
export type Bone = "lumbar" | "thoracic" | "cervical" | "pelvis";
const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;

/** Bones are stored as quantised positions and normals to keep the download small. */
export function unpack(d: Packed) {
  const q = new Int16Array(bytes(d.p));
  const pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) pos[i] = (q[i] / 32767) * d.s * 0.1;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(bytes(d.n)), 3, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i)), 1));
  return g;
}

/** The pair of ribs that hangs from thoracic vertebra t (0 = lowest, 11 = highest). */
export function ribs(t: number) {
  const i = 11 - t;
  const len = i >= 11 ? 0.45 : i >= 10 ? 0.6 : 1;
  const w = [5.5, 8.2, 10, 11.1, 11.8, 12.3, 12.6, 12.7, 12.4, 11.7, 10.5, 9][i];
  const d = [7.5, 10, 12.5, 14, 15.2, 16, 16.4, 16.5, 16, 15, 13, 10][i];
  const drop = [3, 4.5, 6, 7.5, 8.5, 9.2, 9.8, 10, 9.8, 9, 7.5, 5][i];
  return [-1, 1].map((side) => {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 22; k++) {
      const u = k / 22, a = u * Math.PI * len * 0.93;
      const z = 0.4 + ((1 - Math.cos(a)) / 2) * d - 4.1 * Math.sin(a * 0.5) * (1 - u) - 1.2;
      const x = side * (1.4 + w * Math.pow(Math.max(0, Math.sin(a)), 0.8));
      const y = -drop * Math.sin(Math.min(a, Math.PI * 0.8) * 0.625) + (i > 4 ? (3 * Math.max(0, u - 0.75)) / 0.25 : 0);
      pts.push(new THREE.Vector3(x, y, z).multiplyScalar(0.1));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.044, 10);
  });
}

type Glyph = { w: number; c: (string | number)[][] };
const glyphs = letters as unknown as Record<string, Glyph>;
const CAP = 0.686;

/** Extruded, bevelled steel letters. Returns one geometry per letter plus the total width in ems. */
export function word(text: string, depth = 0.16, bevel = 0.012, gap = 0.62) {
  let x = 0;
  const out: { g: THREE.BufferGeometry; x: number; w: number }[] = [];
  for (const ch of text) {
    if (ch === " ") { x += gap; continue; }
    const glyph = glyphs[ch];
    const path = new THREE.ShapePath();
    let start: number[] = [];
    for (const [op, ...a] of glyph.c) {
      const n = a as number[];
      if (op === "m") { path.moveTo(n[0], n[1]); start = n; }
      else if (op === "l") path.lineTo(n[0], n[1]);
      else if (op === "q") {
        const p: number[][] = [];
        for (let k = 0; k < n.length; k += 2) p.push([n[k], n[k + 1]]);
        for (let k = 0; k < p.length - 1; k++) {
          const end = k === p.length - 2 ? p[k + 1] : [(p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2];
          path.quadraticCurveTo(p[k][0], p[k][1], end[0], end[1]);
        }
      } else if (op === "c" && start.length) path.lineTo(start[0], start[1]);
    }
    const g = new THREE.ExtrudeGeometry(path.toShapes(), {
      depth, bevelEnabled: true, bevelThickness: bevel * 1.6, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 14,
    });
    g.translate(0, -CAP / 2, 0);
    // Flat faces would mirror one point of the studio. Crowning their normals pulls a full light sweep across the word.
    const p = g.getAttribute("position"), nm = g.getAttribute("normal");
    for (let k = 0; k < nm.count; k++) {
      if (nm.getZ(k) < 0.98) continue;
      const nv = new THREE.Vector3((x + p.getX(k) - 2.7) * 0.11, p.getY(k) * 1.5 + 0.1, 1).normalize();
      nm.setXYZ(k, nv.x, nv.y, nv.z);
    }
    out.push({ g, x, w: glyph.w });
    x += glyph.w - 0.012;
  }
  return { letters: out, width: x };
}
