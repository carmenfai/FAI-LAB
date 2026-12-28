"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { use, useMemo, useRef } from "react";
import * as THREE from "three";
import { isStill } from "@/lib/motion";
import { filmMaterial } from "./materials";
import { ribs, unpack, word, type Bone } from "@/lib/geometry";
import { asset, stage } from "@/lib/store";

const bones = typeof window === "undefined" ? null : fetch(asset("models/spine.json")).then((r) => r.json());

/** 24 vertebrae from the bottom: 5 lumbar, 12 thoracic, 7 cervical. */
const column = Array.from({ length: 24 }, (_, i) => {
  if (i < 5) return { bone: "lumbar" as Bone, pitch: 0.34, scale: 1.02 - i * 0.022, rest: -0.125, max: 0.2 };
  if (i < 17) return { bone: "thoracic" as Bone, pitch: 0.2 + (17 - i) * 0.0072, scale: 1.16 - (i - 5) * 0.028, rest: 0.062, max: 0.108 };
  return { bone: "cervical" as Bone, pitch: 0.166, scale: 1.12 - (i - 17) * 0.022, rest: -0.068, max: 0.075 };
});
const smooth = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const dark = new THREE.Color("#cdeaf3"), light = new THREE.Color("#0d4254");

export function Spine() {
  const data = use(bones!) as Record<Bone, Parameters<typeof unpack>[0]>;
  const root = useRef<THREE.Group>(null!);
  const segs = useRef<(THREE.Group | null)[]>([]);
  const steels = useRef<(THREE.Mesh | null)[]>([]);
  const ghosts = useRef<(THREE.Mesh | null)[]>([]);
  const pelvis = useRef<THREE.Group>(null!);
  const fill = useRef(new Float32Array(24).fill(1));
  const live = useRef({ ...stage, auto: 0, init: false });
  const narrow = useThree((s) => s.size.width / s.size.height < 0.8);

  const geo = useMemo(() => ({
    lumbar: unpack(data.lumbar), thoracic: unpack(data.thoracic), cervical: unpack(data.cervical), pelvis: unpack(data.pelvis),
    ribs: Array.from({ length: 12 }, (_, t) => ribs(t)), disc: new THREE.SphereGeometry(1, 40, 20),
  }), [data]);
  const mat = useMemo(() => ({
    steel: new THREE.MeshPhysicalMaterial({ color: "#d3dfe2", metalness: 1, roughness: 0.17, envMapIntensity: 1.25, clearcoat: 0.6, clearcoatRoughness: 0.08 }),
    disc: new THREE.MeshPhysicalMaterial({ color: "#a7dcec", metalness: 0, roughness: 0.32, transparent: true, opacity: 0.62, envMapIntensity: 1.2, clearcoat: 1 }),
    ghost: filmMaterial(1.7, 0.9), rib: filmMaterial(1.5, 0.75), pelvis: filmMaterial(2.0, 0.8),
  }), []);

  const v = useMemo(() => ({ p: new THREE.Vector3(), up: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler() }), []);

  useFrame(({ camera, pointer }, rawDt) => {
    const dt = Math.min(rawDt, 0.1), L = live.current;
    const k = L.init ? 1 - Math.exp(-dt * 7) : 1;
    L.init = true;
    for (const key of ["yaw", "roll", "x", "y", "z", "camZ", "light", "letters", "xray", "sway", "drag"] as const) L[key] += (stage[key] - L[key]) * k;
    if (stage.spin > 0.02 && !isStill()) L.auto += dt * 0.28 * stage.spin;
    else { const near = Math.round(L.auto / (Math.PI * 2)) * Math.PI * 2; L.auto += (near - L.auto) * (1 - Math.exp(-dt * 3)); }

    root.current.rotation.y = L.yaw + L.auto + L.drag + pointer.x * 0.12;
    root.current.position.set(L.x, L.y, L.z);
    camera.position.set(0, 0, L.camZ);
    camera.lookAt(0, 0, 0);

    // Roll down: the head goes first and each vertebra waits for the one above it.
    v.p.set(0, 0, 0);
    const hinge = smooth((L.roll - 0.72) / 0.28) * 0.32;
    let ang = 0.1 + hinge, side = 0;
    pelvis.current.rotation.x = hinge;
    const breathe = Math.sin(performance.now() * 0.0011) * 0.0022;
    column.forEach((c, i) => {
      const order = (23 - i) / 23;
      const t = smooth((L.roll * 1.45 - order) / 0.45);
      ang += c.rest * (1 - t * 0.7) + c.max * t + breathe;
      side += L.sway * 0.03;
      v.q.setFromEuler(v.e.set(ang, 0, side));
      v.up.set(0, 1, 0).applyQuaternion(v.q);
      v.p.addScaledVector(v.up, c.pitch * 0.5);
      const g = segs.current[i]!;
      g.position.copy(v.p); g.quaternion.copy(v.q);
      v.p.addScaledVector(v.up, c.pitch * 0.5);

      const want = stage.evidence > 0.5 ? (i < stage.filled ? 1 : 0) : 1;
      const f = (fill.current[i] += (want - fill.current[i]) * (1 - Math.exp(-dt * 9)));
      const s = steels.current[i]!, h = ghosts.current[i]!;
      s.visible = f > 0.02; s.scale.setScalar(c.scale * (0.55 + 0.45 * f + Math.sin(f * Math.PI) * 0.09));
      h.visible = f < 0.98;
    });
    for (const m of [mat.ghost, mat.rib, mat.pelvis]) m.uniforms.uColor.value.lerpColors(dark, light, L.light);
    mat.rib.uniforms.uOpacity.value = L.xray * (1 + L.light * 0.5);
    mat.pelvis.uniforms.uOpacity.value = L.xray * (1 + L.light * 0.5);
    mat.steel.color.lerpColors(steelDark, steelLight, L.light);
  });

  return (
    <group ref={root} scale={narrow ? 0.88 : 1}>
      <group ref={pelvis}><mesh geometry={geo.pelvis} material={mat.pelvis} position={[0, -0.12, -0.02]} renderOrder={2} /></group>
      {column.map((c, i) => (
        <group key={i} ref={(g) => { segs.current[i] = g; }}>
          <mesh ref={(m) => { steels.current[i] = m; }} geometry={geo[c.bone]} material={mat.steel} scale={c.scale} />
          <mesh ref={(m) => { ghosts.current[i] = m; }} geometry={geo[c.bone]} material={mat.ghost} scale={c.scale} visible={false} renderOrder={3} />
          {i > 0 && (
            <mesh geometry={geo.disc} material={mat.disc} position={[0, -c.pitch / 2, 0]} renderOrder={1}
              scale={i < 6 ? [0.215 * c.scale, 0.058, 0.16 * c.scale] : i < 17 ? [0.142 * c.scale, 0.04, 0.124 * c.scale] : [0.1 * c.scale, 0.034, 0.072 * c.scale]} />
          )}
          {i >= 5 && i < 17 && geo.ribs[i - 5].map((g, s) => <mesh key={s} geometry={g} material={mat.rib} position={[0, 0, -0.1]} renderOrder={4} />)}
        </group>
      ))}
    </group>
  );
}
const steelDark = new THREE.Color("#d3dfe2"), steelLight = new THREE.Color("#b4c6cc");

/** FAI LAB in brushed steel, with the spine standing in the gap between the words. */
export function Letters({ onReady }: { onReady: () => void }) {
  const group = useRef<THREE.Group>(null!);
  const { width, height } = useThree((s) => s.size);
  const tall = width / height < 0.8;
  const grain = useMemo(() => {
    const t = new THREE.TextureLoader().load(asset("textures/steel.jpg"));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); t.anisotropy = 8;
    return t;
  }, []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#c3d0d3", metalness: 1, roughness: 0.24, bumpMap: grain, bumpScale: 0.7, envMapIntensity: 1.5 }), [grain]);
  const lines = useMemo(() => (tall ? [word("FAI"), word("LAB")] : [word("FAI LAB")]), [tall]);
  const ready = useRef(false);
  const live = useRef(1);
  useFrame(({ pointer }, dt) => {
    if (!ready.current) { ready.current = true; onReady(); }
    live.current += (stage.letters - live.current) * (1 - Math.exp(-dt * 7));
    const o = live.current;
    group.current.visible = o > 0.01;
    const viewH = 2 * 17.2 * Math.tan((28 * Math.PI) / 360), viewW = (viewH * width) / height;
    const s = (viewW * (tall ? 0.9 : 0.93)) / Math.max(...lines.map((l) => l.width));
    group.current.scale.setScalar(s);
    group.current.position.set(0, (tall ? viewH * 0.2 : viewH * 0.1) + (1 - o) * viewH * 1.05, -2.2);
    group.current.rotation.set(-pointer.y * 0.05, pointer.x * 0.07, 0);
  });
  return (
    <group ref={group}>
      {lines.map((l, n) => (
        <group key={n} position={[-l.width / 2, tall ? 0.4 - n * 0.8 : 0, 0]}>
          {l.letters.map((c, i) => <mesh key={i} geometry={c.g} material={mat} position-x={c.x} />)}
        </group>
      ))}
    </group>
  );
}
