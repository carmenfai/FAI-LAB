import * as THREE from "three";
import { model } from "@/lib/models";

/** The figure: an anatomical mesh (MakeHuman base, CC0), rigged, posed and exported for FAI LAB. Units are decimetres. */
type Pose = { q: number[]; at: number[] };
type Data = { s: number; p: string; n: string; i: string; j: string; w: string; bones: string[]; parent: number[]; rest: number[][]; poses: Record<string, Pose>; hair: { guide: number[]; normal: number[]; root: number[]; near: number[]; balls: number[][] } };
export type Her = { data: Data; geometry: THREE.BufferGeometry };
const raw = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer;
let cache: Promise<Her> | null = null;
export const loadHer = () => (cache ??= model<Data>("her").then((data) => {
  const q = new Int16Array(raw(data.p)), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) p[i] = (q[i] / 32767) * data.s;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(raw(data.n)), 3, true));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(new Uint8Array(raw(data.j)), 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(new Uint8Array(raw(data.w)), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw(data.i)), 1));
  return { data, geometry: g };
}));

/** Every surface in the film reads the same light. */
export const light = {
  uScan: { value: -1 }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 }, uPointer: { value: new THREE.Vector2(0, 0) },
  uBack: { value: new THREE.Vector3(0, 0, -1) }, uGlow: { value: 1 }, uReveal: { value: 2 },
};
const measured = /* glsl */ `float side(){ return uScan < 0. ? 0. : step(gl_FragCoord.x / uRes.x, uScan); }`;

export const bodyMaterial = () => new THREE.ShaderMaterial({
  uniforms: light,
  vertexShader: /* glsl */ `
    #include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN; varying vec3 vP; varying vec3 vRest;
    void main(){
      vRest = position;
      #include <skinbase_vertex>
      #include <beginnormal_vertex>
      #include <skinnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      vec4 w = modelMatrix * vec4(transformed, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uScan, uTime, uGlow; uniform vec2 uRes, uPointer; uniform vec3 uBack; varying vec3 vN; varying vec3 vP; varying vec3 vRest;
    ${measured}
    float contour(float h, float gap, float px){ float d = abs(fract(h / gap - .5) - .5) * gap; return 1. - smoothstep(px * .3, px * .95, d / max(fwidth(h), 1e-5)); }
    void main(){
      vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) N = -N;
      float f = pow(1. - clamp(dot(N, V), 0., 1.), 3.);
      // Backlit: black, with light spilling round the edges and the faintest form where your light falls
      vec3 key = normalize(vec3(uPointer.x * 1.6, .55 + uPointer.y * .8, .8) - uBack * .2);
      vec3 H = normalize(key + V);
      vec3 col = vec3(.0035, .0045, .005);
      col += vec3(.62, .78, .84) * f * smoothstep(-.35, .9, dot(N, uBack)) * .42 * uGlow;
      col += vec3(.05, .066, .072) * pow(max(dot(N, key), 0.), 2.) * .09 + vec3(.5, .62, .68) * pow(max(dot(N, H), 0.), 60.) * .012;
      // Measured: the same body, drawn by its own contours
      float px = max(1., uRes.y / 1000.);
      float major = contour(vRest.y, 1.6, px * 1.5), minor = contour(vRest.y, .32, px);
      float beam = exp(-pow((vRest.y - (1. - fract(uTime * .11)) * 22. + 1.) * .9, 2.));
      vec3 m = vec3(.006, .018, .024) + vec3(.16, .34, .42) * f * .8 + vec3(.55, .82, .92) * (minor * (.30 + f * .5) + major * .7) + vec3(.8, .97, 1.) * beam * (.12 + minor * .7);
      gl_FragColor = vec4(mix(col, m, side()), 1.);
      #include <colorspace_fragment>
    }`,
});

const NODES = 15, FINE = 27;
const strandGeometry = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g; g = new THREE.BufferGeometry(); const p: number[] = [], ix: number[] = []; for (let i = 0; i < FINE; i++) { p.push(-1, i / (FINE - 1), 0, 1, i / (FINE - 1), 0); if (i) { const a = i * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } } g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }; })();

/** Long hair. Eighty-four guide strands are simulated; thousands follow them. */
class Hair {
  mesh: THREE.Mesh; tex: THREE.DataTexture; n: number;
  private p: Float32Array; private o: Float32Array; private rest: Float32Array; private seg: Float32Array; private out: Float32Array;
  private m = new THREE.Matrix4(); private balls: { b: number; c: THREE.Vector3; w: THREE.Vector3; r: number }[]; private left = 0;
  private uniforms; private wind = 0;
  constructor(private d: Data, private bones: THREE.Bone[], strands: number) {
    const h = d.hair, n = (this.n = h.guide.length / 3);
    this.p = new Float32Array(n * NODES * 3); this.o = new Float32Array(n * NODES * 3); this.rest = new Float32Array(n * NODES * 3); this.seg = new Float32Array(n); this.out = new Float32Array(n * FINE * 4);
    this.balls = h.balls.map(([b, x, y, z, r]) => ({ b, c: new THREE.Vector3(x, y, z), w: new THREE.Vector3(), r }));
    // Combed shape near the scalp: from a centre parting, over the crown, down and behind the ears.
    const c = this.balls[0].c, q = new THREE.Vector3(), k = new THREE.Vector3(), f = new THREE.Vector3();
    for (let g = 0; g < n; g++) {
      q.fromArray(h.guide, g * 3); const s = q.x >= 0 ? 1 : -1, front = THREE.MathUtils.smoothstep(q.z - c.z, -0.2, 0.7);
      const L = 6.5 + ((g * 37) % 11) * 0.07 - front * 0.4; this.seg[g] = L / (NODES - 1);
      for (let i = 0; i < NODES; i++) {
        this.rest.set([q.x, q.y, q.z], (g * NODES + i) * 3);
        k.subVectors(q, c); const top = THREE.MathUtils.smoothstep(k.y / k.length(), 0.35, 0.98);
        f.set(s * (0.22 + top * 1.0), -0.9, -0.42 - front * 0.75 - top * 0.3); k.normalize(); f.addScaledVector(k, -f.dot(k) * (q.y > c.y - 0.35 ? 1 : 0)).normalize();
        q.addScaledVector(f, this.seg[g]);
        if (q.y > c.y - 0.75) { k.subVectors(q, c).multiply(new THREE.Vector3(1.0, 0.93, 0.84)); const r = k.length(), t = 1.0; if (r < t) q.addScaledVector(k.normalize(), t - r); }
      }
    }
    this.tex = new THREE.DataTexture(this.out, FINE, n, THREE.RGBAFormat, THREE.FloatType);
    const g = new THREE.InstancedBufferGeometry(); const src = strandGeometry(); g.setIndex(src.index); g.setAttribute("position", src.getAttribute("position"));
    const total = Math.min(strands, h.root.length / 3); g.instanceCount = total;
    g.setAttribute("aRoot", new THREE.InstancedBufferAttribute(new Float32Array(h.root), 3));
    // near holds five numbers a strand: three guides and two weights
    const a = new Float32Array(total * 3), w = new Float32Array(total * 2); for (let i = 0; i < total; i++) { a.set(h.near.slice(i * 5, i * 5 + 3), i * 3); w.set(h.near.slice(i * 5 + 3, i * 5 + 5), i * 2); }
    g.setAttribute("aGuide", new THREE.InstancedBufferAttribute(a, 3)); g.setAttribute("aWeight", new THREE.InstancedBufferAttribute(w, 2));
    this.uniforms = { ...light, tHair: { value: this.tex }, uHead: { value: this.m }, uWide: { value: Math.sqrt(2200 / total) } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        precision highp sampler2D; uniform sampler2D tHair; uniform mat4 uHead; uniform vec2 uRes; uniform float uWide; attribute vec3 aRoot; attribute vec3 aGuide; attribute vec2 aWeight; varying float vT; varying vec3 vTan; varying vec3 vP; varying float vR;
        float h1(float n){ return fract(sin(n * 91.7) * 4375.5); }
        vec3 G(float g, int i){ return texelFetch(tHair, ivec2(i, int(g + .5)), 0).xyz; }
        vec3 at(int i){ vec3 w = vec3(aWeight, 1. - aWeight.x - aWeight.y); return (G(aGuide.x, i) - G(aGuide.x, 0)) * w.x + (G(aGuide.y, i) - G(aGuide.y, 0)) * w.y + (G(aGuide.z, i) - G(aGuide.z, 0)) * w.z; }
        void main(){
          float id = float(gl_InstanceID), r = h1(id + 1.); vT = position.y; vR = r; int i = int(vT * ${FINE - 1}. + .5); int j = min(i + 1, ${FINE - 1}), k = max(i - 1, 0);
          float cut = mix(.80, 1., sqrt(r)); vec3 root = (uHead * vec4(aRoot, 1.)).xyz;
          vec3 loose = (vec3(h1(id + 3.), h1(id + 5.), h1(id + 7.)) - .5) * .42 * vT * vT + .05 * sin(vT * (7. + r * 5.) + r * 40.) * vec3(1., .2, 1.) * vT;
          vec3 p = root + at(i) + loose, t = normalize(at(j) - at(k) + 1e-5); vTan = t; vP = p;
          vec3 V = normalize(cameraPosition - p), s = normalize(cross(t, V)); float d = distance(cameraPosition, p);
          float w = max(.021 * uWide * (1. - .75 * smoothstep(.55, 1., vT / cut)), d * .5 / (uRes.y * 1.9)) * step(vT, cut);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + s * position.x * w, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uScan, uTime, uGlow; uniform vec2 uRes, uPointer; uniform vec3 uBack; varying float vT; varying vec3 vTan; varying vec3 vP; varying float vR; ${measured}
        void main(){
          vec3 V = normalize(cameraPosition - vP), key = normalize(vec3(uPointer.x * 1.6, .7 + uPointer.y * .8, .8)), H = normalize(key + V);
          float sp = pow(sqrt(max(0., 1. - pow(dot(vTan, H), 2.))), 90.), thru = pow(max(dot(-V, uBack), 0.), 6.);
          vec3 col = vec3(.0035, .0045, .005) + vec3(.4, .52, .58) * sp * .035 * (.3 + vR) + vec3(.3, .4, .44) * thru * .05 * vT * vR * uGlow;
          vec3 m = vec3(.02, .05, .065) + vec3(.42, .68, .78) * step(.86, vR) * (.35 + .3 * vT) + vec3(.1, .2, .24) * sp;
          gl_FragColor = vec4(mix(col, m, side()), 1.);
          #include <colorspace_fragment>
        }` }));
    this.mesh.frustumCulled = false;
  }
  private head() { this.m.copy(this.bones[this.d.bones.indexOf("head")].matrixWorld); for (const b of this.balls) b.w.copy(b.c).applyMatrix4(this.bones[b.b].matrixWorld); }
  /** After a cut the hair starts from its combed shape and settles before the first frame. */
  reset() {
    this.head(); const v = new THREE.Vector3(), H = this.m;
    for (let i = 0; i < this.n * NODES; i++) { v.fromArray(this.rest, i * 3).applyMatrix4(H); v.toArray(this.p, i * 3); v.toArray(this.o, i * 3); }
    for (let k = 0; k < 90; k++) this.step(1 / 60, k < 60 ? 0.86 : 0.95); this.fill(); this.left = 0;
  }
  update(dt: number, wind = 0) { this.wind = wind; this.head(); this.left = Math.min(this.left + dt, 4 / 60); while (this.left >= 1 / 60) { this.step(1 / 60, 0.972); this.left -= 1 / 60; } this.fill(); }
  private step(h: number, keep: number) {
    const { p, o, rest, seg, balls, n } = this, e = this.m.elements, g = -98 * h * h, t = light.uTime.value;
    for (let s = 0; s < n; s++) {
      const base = s * NODES * 3, L = seg[s];
      for (let i = 0; i < NODES; i++) {
        const a = base + i * 3, rx = rest[a], ry = rest[a + 1], rz = rest[a + 2];
        const tx = e[0] * rx + e[4] * ry + e[8] * rz + e[12], ty = e[1] * rx + e[5] * ry + e[9] * rz + e[13], tz = e[2] * rx + e[6] * ry + e[10] * rz + e[14];
        if (i < 2) { o[a] = p[a]; o[a + 1] = p[a + 1]; o[a + 2] = p[a + 2]; p[a] = tx; p[a + 1] = ty; p[a + 2] = tz; continue; }
        const x = p[a], y = p[a + 1], z = p[a + 2], w = this.wind * (i / NODES) * (0.6 + 0.4 * Math.sin(t * 2.1 + s * 0.7 + i * 0.4)) * h * h;
        let nx = x + (x - o[a]) * keep + w, ny = y + (y - o[a + 1]) * keep + g, nz = z + (z - o[a + 2]) * keep + w * 0.4; o[a] = x; o[a + 1] = y; o[a + 2] = z;
        const hold = i < 7 ? 0.32 * (1 - (i - 2) / 5) : 0; nx += (tx - nx) * hold; ny += (ty - ny) * hold; nz += (tz - nz) * hold;
        for (let it = 0; it < 2; it++) {
          let dx = nx - p[a - 3], dy = ny - p[a - 2], dz = nz - p[a - 1]; const k = L / (Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6); dx *= k; dy *= k; dz *= k; nx = p[a - 3] + dx; ny = p[a - 2] + dy; nz = p[a - 1] + dz;
          for (const b of balls) { const cx = nx - b.w.x, cy = ny - b.w.y, cz = nz - b.w.z, d2 = cx * cx + cy * cy + cz * cz, r = b.r + 0.05; if (d2 < r * r) { const q = r / (Math.sqrt(d2) + 1e-6); nx = b.w.x + cx * q; ny = b.w.y + cy * q; nz = b.w.z + cz * q; } }
          if (ny < 0.06) ny = 0.06;
        }
        p[a] = nx; p[a + 1] = ny; p[a + 2] = nz;
      }
    }
  }
  private fill() {
    const { p, out, n } = this;
    for (let s = 0; s < n; s++) for (let f = 0; f < FINE; f++) {
      const u = (f / (FINE - 1)) * (NODES - 1), i = Math.min(NODES - 2, Math.floor(u)), t = u - i, b = s * NODES, k = (s * FINE + f) * 4;
      const i0 = (b + Math.max(0, i - 1)) * 3, i1 = (b + i) * 3, i2 = i1 + 3, i3 = (b + Math.min(NODES - 1, i + 2)) * 3;
      for (let c = 0; c < 3; c++) { const a0 = p[i0 + c], a1 = p[i1 + c], a2 = p[i2 + c], a3 = p[i3 + c]; out[k + c] = 0.5 * (2 * a1 + (a2 - a0) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t + (3 * a1 - a0 - 3 * a2 + a3) * t * t * t); }
    }
    this.tex.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

const A = new THREE.Quaternion(), B = new THREE.Quaternion(), E = new THREE.Quaternion(), EU = new THREE.Euler();
/** One performer: a skeleton that blends between poses, a body, and hair that answers to both. */
export class Performer {
  group = new THREE.Group(); bones: THREE.Bone[]; body: THREE.SkinnedMesh; hair: Hair;
  constructor(private her: Her, mat: THREE.Material, strands: number) {
    const d = her.data;
    this.bones = d.bones.map((n, i) => { const b = new THREE.Bone(), p = d.parent[i], r = d.rest[i]; b.name = n; b.position.set(r[0], r[1], r[2]); if (p >= 0) b.position.sub(new THREE.Vector3(...(d.rest[p] as [number, number, number]))); return b; });
    this.bones.forEach((b, i) => { if (d.parent[i] >= 0) this.bones[d.parent[i]].add(b); });
    this.body = new THREE.SkinnedMesh(her.geometry, mat); this.body.frustumCulled = false; this.body.add(this.bones[0]); this.body.updateMatrixWorld(true); this.body.bind(new THREE.Skeleton(this.bones));
    this.group.add(this.body); this.hair = new Hair(d, this.bones, strands);
  }
  /** Blend from pose a to pose b. `breath` moves the ribs a little. */
  pose(a: string, b: string, t: number, breath = 0) {
    const P = this.her.data.poses, x = P[a], y = P[b];
    this.bones.forEach((n, i) => { A.fromArray(x.q, i * 4); B.fromArray(y.q, i * 4); n.quaternion.slerpQuaternions(A, B, t); });
    const r = this.her.data.rest[0]; this.bones[0].position.set(r[0] + x.at[0] + (y.at[0] - x.at[0]) * t, r[1] + x.at[1] + (y.at[1] - x.at[1]) * t, r[2] + x.at[2] + (y.at[2] - x.at[2]) * t);
    if (breath) { for (const [n, k] of [["spine02", -1.6], ["spine01", -1.2], ["clavicle.L", 0], ["clavicle.R", 0], ["neck01", 1.8], ["head", 0.8]] as const) { const o = this.bone(n); EU.set((k * breath * Math.PI) / 180, 0, n === "clavicle.L" ? breath * 0.022 : n === "clavicle.R" ? -breath * 0.022 : 0); o.quaternion.multiply(E.setFromEuler(EU)); } }
    this.group.updateMatrixWorld(true);
  }
  bone(n: string) { return this.bones[this.her.data.bones.indexOf(n)]; }
  /** Interior angle at a joint, in degrees. */
  angle(a: string, b: string, c: string) { const u = new THREE.Vector3().setFromMatrixPosition(this.bone(b).matrixWorld), v = new THREE.Vector3().setFromMatrixPosition(this.bone(a).matrixWorld).sub(u), w = new THREE.Vector3().setFromMatrixPosition(this.bone(c).matrixWorld).sub(u); return (v.angleTo(w) * 180) / Math.PI; }
  dispose() { this.hair.dispose(); this.body.skeleton.dispose(); }
}

/** A still of her, for rooms where she only stands: one plain geometry and her hair as fine lines. `k` is metres per unit. */
const stills = new Map<string, { body: THREE.BufferGeometry; hair: THREE.BufferGeometry }>();
export function still(her: Her, pose: string, k = 0.1, y = 0, strands = 1300) {
  const id = `${pose}/${k}/${y}`, hit = stills.get(id); if (hit) return hit;
  const p = new Performer(her, new THREE.MeshBasicMaterial(), 10); p.pose(pose, pose, 0, 0); p.hair.reset(); p.body.skeleton.update();
  const src = her.geometry.getAttribute("position"), out = new Float32Array(src.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i); p.body.applyBoneTransform(i, v); out.set([v.x * k, v.y * k + y, v.z * k], i * 3); }
  const body = new THREE.BufferGeometry(); body.setAttribute("position", new THREE.BufferAttribute(out, 3)); body.setIndex(her.geometry.index); body.computeVertexNormals();
  const h = her.data.hair, n = Math.min(strands, h.root.length / 3), G = p.hair.tex.image.data as unknown as Float32Array, head = p.bone("head").matrixWorld, L: number[] = [];
  for (let s = 0; s < n; s++) {
    const [a, b, c, wa, wb] = h.near.slice(s * 5, s * 5 + 5), w = [wa, wb, 1 - wa - wb]; v.fromArray(h.root, s * 3).applyMatrix4(head); const r = [v.x, v.y, v.z]; let last: number[] | null = null;
    const j = [0, 1, 2].map((q) => (Math.abs(Math.sin((s + 1) * (12.9 + q * 7.1)) * 43758.5) % 1) - 0.5);
    for (let f = 0; f < FINE - (s % 5); f++) { const t = f / (FINE - 1), q = [0, 1, 2].map((ax) => (r[ax] + [a, b, c].reduce((z, g, m) => z + w[m] * (G[(g * FINE + f) * 4 + ax] - G[g * FINE * 4 + ax]), 0) + j[ax] * 0.42 * t * t) * k + (ax === 1 ? y : 0)); if (last) L.push(...last, ...q); last = q; }
  }
  const hair = new THREE.BufferGeometry(); hair.setAttribute("position", new THREE.Float32BufferAttribute(L, 3)); p.dispose();
  const made = { body, hair }; stills.set(id, made); return made;
}
