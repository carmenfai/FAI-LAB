"use client";
import { RoundedBox, useTexture } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Calm } from "./Calm";
import { small } from "@/lib/motion";
import { Suspense, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Studio } from "./Studio";
import { word } from "@/lib/geometry";
import { asset } from "@/lib/store";
export type KitId = "film" | "report" | "file";
type Id = KitId;
export type Badge = { line: string; name: string };

function Mark({ size, material, ...p }: { size: number; material: THREE.Material; position: [number, number, number]; rotation?: [number, number, number] }) {
  const w = useMemo(() => word("FAI LAB", 0.05, 0.006, 0.3), []);
  return (
    <group {...p} scale={size / w.width}>
      {w.letters.map((l, i) => <mesh key={i} geometry={l.g} material={material} position-x={l.x - w.width / 2} />)}
    </group>
  );
}

function useSteel() {
  return useMemo(() => {
    const t = new THREE.TextureLoader().load(asset("textures/steel.jpg"));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.8, 0.8);
    return {
      brushed: new THREE.MeshPhysicalMaterial({ color: "#aebdc1", metalness: 1, roughness: 0.36, bumpMap: t, bumpScale: 0.9 }),
      bright: new THREE.MeshPhysicalMaterial({ color: "#e6f0f2", metalness: 1, roughness: 0.12 }),
      black: new THREE.MeshPhysicalMaterial({ color: "#050809", roughness: 0.42, clearcoat: 0.5 }),
      paper: new THREE.MeshStandardMaterial({ color: "#dfeaea", roughness: 0.95 }),
      ice: new THREE.MeshPhysicalMaterial({ color: "#8fc9da", roughness: 0.28, transparent: true, opacity: 0.42, clearcoat: 1, side: THREE.DoubleSide }),
    };
  }, []);
}

function Films() {
  const m = useSteel();
  const maps = useTexture(["teaser", "the-hundred", "roll-down"].map((n) => asset(`plates/${n}.jpg`)));
  maps.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
  return (
    <group rotation={[0, 0, 0.05]}>
      {maps.map((t, i) => (
        <group key={i} position={[(i - 1) * -0.55, (i - 1) * -0.34, (1 - i) * 0.55]} rotation={[0, 0, (i - 1) * 0.1]}>
          <RoundedBox args={[3.3, 2.68, 0.045]} radius={0.02} smoothness={3} material={m.black} />
          <mesh position-z={0.026}><planeGeometry args={[3.2, 2.56]} />
            <meshPhysicalMaterial map={t} emissiveMap={t} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.2} clearcoat={1} clearcoatRoughness={0.06} /></mesh>
          <RoundedBox args={[0.5, 0.3, 0.07]} radius={0.03} position={[-1.2 + i * 0.75, 1.4, 0]} material={m.bright} />
        </group>
      ))}
    </group>
  );
}
function Notebook() {
  const m = useSteel();
  const rings = Array.from({ length: 13 }, (_, i) => -1.5 + i * 0.25);
  return (
    <group rotation={[0, 0, -0.04]}>
      <RoundedBox args={[2.7, 3.5, 0.06]} radius={0.028} position={[0, 0, 0.23]} material={m.brushed} />
      <RoundedBox args={[2.58, 3.4, 0.36]} radius={0.015} position={[0.03, 0, 0]} material={m.paper} />
      <RoundedBox args={[2.7, 3.5, 0.06]} radius={0.028} position={[0, 0, -0.23]} material={m.brushed} />
      {rings.map((y) => [0, 0.07].map((o) => (
        <mesh key={y + o} position={[-1.33, y + o, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.bright}><torusGeometry args={[0.31, 0.022, 10, 40]} /></mesh>
      )))}
      <Mark size={1.9} material={m.bright} position={[0.08, 0, 0.258]} />
    </group>
  );
}
function Badge3D({ badge }: { badge?: Badge }) {
  const m = useSteel();
  const map = useTexture(asset("plates/swan.jpg"));
  map.colorSpace = THREE.SRGBColorSpace;
  const text = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 760; c.height = 200;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const g = c.getContext("2d")!;
    const draw = () => {
      g.clearRect(0, 0, 760, 200);
      g.fillStyle = "#dbeae5";
      g.font = "900 104px Archivo, sans-serif"; g.fillText(badge?.name ?? "", 4, 108, 750);
      g.fillStyle = "#8fc4d4"; g.font = "600 44px Archivo, sans-serif"; g.fillText(badge?.line ?? "", 6, 176, 750);
      t.needsUpdate = true;
    };
    draw();
    void document.fonts?.load("900 104px Archivo").then(draw);
    return t;
  }, [badge?.name, badge?.line]);
  return (
    <group position-y={-0.35}>
      <RoundedBox args={[2.4, 3.5, 0.14]} radius={0.065} smoothness={6} material={m.brushed} />
      <RoundedBox args={[2.06, 2.55, 0.05]} radius={0.022} position={[0, -0.28, 0.06]} material={m.black} />
      <mesh position={[0, 0.17, 0.09]}><planeGeometry args={[2.0, 1.6]} />
        <meshPhysicalMaterial map={map} emissiveMap={map} emissive="#fff" emissiveIntensity={0.6} roughness={0.2} clearcoat={1} /></mesh>
      {badge && <mesh position={[0, -0.92, 0.09]}><planeGeometry args={[1.9, 0.5]} /><meshBasicMaterial map={text} transparent toneMapped={false} /></mesh>}
      <Mark size={badge ? 0.8 : 1.5} material={m.bright} position={[badge ? -0.53 : 0, badge ? -1.36 : -1.14, 0.1]} />
      <RoundedBox args={[0.86, 0.17, 0.17]} radius={0.08} position={[0, 1.4, 0]} material={m.black} />
      {[-0.98, 0.98].flatMap((x) => [-1.53, 1.53].map((y) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.07]} rotation-x={Math.PI / 2} material={m.bright}><cylinderGeometry args={[0.07, 0.07, 0.03, 24]} /></mesh>
      )))}
      <RoundedBox args={[0.74, 3, 0.04]} radius={0.018} position={[0, 2.86, -0.07]} rotation-x={-0.05} material={m.black} />
    </group>
  );
}

function Turntable({ id, spin }: { id: Id; spin: RefObject<number> }) {
  const g = useRef<THREE.Group>(null!);
  const items = useRef<(THREE.Group | null)[]>([]);
  const ids: Id[] = ["film", "report", "file"];
  useFrame(({ clock, size }, dt) => {
    const k = 1 - Math.exp(-dt * 6);
    g.current.rotation.y += (spin.current + Math.sin(clock.elapsedTime * 0.5) * 0.42 - 0.3 - g.current.rotation.y) * k;
    g.current.rotation.x = 0.1 + Math.sin(clock.elapsedTime * 0.37) * 0.05;
    g.current.scale.setScalar(Math.min(1, size.width / size.height / 1.0));
    items.current.forEach((it, i) => {
      if (!it) return;
      const on = ids[i] === id ? 1 : 0;
      const s = it.scale.x + (on - it.scale.x) * k;
      it.scale.setScalar(Math.max(s, 0.0001)); it.rotation.y = (1 - s) * 2.4; it.visible = s > 0.02;
    });
  });
  return (
    <group ref={g}>
      {[Films, Notebook, Badge3D].map((C, i) => (
        <group key={i} ref={(r) => { items.current[i] = r; }} scale={ids[i] === id ? 1 : 0.0001}><C /></group>
      ))}
    </group>
  );
}

function Card({ badge, spin }: { badge: Badge; spin: RefObject<number> }) {
  const g = useRef<THREE.Group>(null!);
  useFrame(({ clock, size }, dt) => {
    const k = 1 - Math.exp(-dt * 6);
    g.current.rotation.y += (spin.current + Math.sin(clock.elapsedTime * 0.5) * 0.3 - g.current.rotation.y) * k;
    g.current.scale.setScalar(Math.min(1.05, size.width / size.height * 1.35));
  });
  return <group ref={g}><Badge3D badge={badge} /></group>;
}

/** The lab kit turntable, or a single subject badge when `badge` is given. */
export default function KitScene({ id = "film", spin, active, badge }: { id?: Id; spin: RefObject<number>; active: boolean; badge?: Badge }) {
  return (
    <Canvas aria-hidden dpr={small ? [1, 1.4] : [1, 1.75]} frameloop={active ? "always" : "never"} camera={{ fov: 30, position: [0, 0, 9.4] }} gl={{ alpha: true, antialias: true }} style={{ position: "absolute", inset: 0, touchAction: "pan-y" }}>
      <Suspense fallback={null}><Calm />
        <Studio turn={0.6} />
        {badge ? <Card badge={badge} spin={spin} /> : <Turntable id={id} spin={spin} />}
        <directionalLight position={[-3, 4, 6]} intensity={1.8} color="#f0fbff" />
      </Suspense>
    </Canvas>
  );
}
