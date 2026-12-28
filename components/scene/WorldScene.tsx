"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, use, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { beamMaterial, CHAMBER, floorMaterial, glowMaterial, lensMaterial, tissueMaterial } from "./chamber";
import { Studio } from "./Studio";
import { unpack, word, type Bone } from "@/lib/geometry";
import { asset } from "@/lib/store";
import { input, live, markEls, marks, setStatus, world, type Pose } from "@/lib/world";

type Packed = Parameters<typeof unpack>[0];
type Specimen = { body: Packed; bones: Packed; spine: [number, number, number][] };
const BYTES = 2160000; // both models, for the loading readout

/** Reads the models while reporting real progress. */
let got = 0;
async function read<T>(path: string): Promise<T> {
  const res = await fetch(asset(path));
  if (!res.ok || !res.body) throw new Error("model");
  const reader = res.body.getReader(), parts: BlobPart[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value as unknown as BlobPart);
    got += value.length;
    setStatus({ progress: Math.min(0.97, got / BYTES) });
  }
  return JSON.parse(await new Blob(parts).text());
}
const files = typeof window === "undefined" ? null : Promise.all([read<Specimen>("models/specimen.json"), read<Record<Bone, Packed>>("models/spine.json")]);

const kindOf = (i: number): Bone => (i < 5 ? "lumbar" : i < 17 ? "thoracic" : "cervical");
const sizeOf = (i: number) => (i < 5 ? 1.0 - i * 0.02 : i < 17 ? 1.12 - (i - 5) * 0.026 : 1.08 - (i - 17) * 0.02) * 0.092;

function Subject() {
  const [spec, spine] = use(files!);
  const g = useRef<THREE.Group>(null!), auto = useRef(0);
  const rings = useRef<THREE.Group>(null!);
  const geo = useMemo(() => {
    // Files are stored in metres; the shared unpacker works in tenths.
    const full = (p: Packed) => unpack({ ...p, s: p.s * 10 });
    return { body: full(spec.body), bones: full(spec.bones), lumbar: unpack(spine.lumbar), thoracic: unpack(spine.thoracic), cervical: unpack(spine.cervical), disc: new THREE.SphereGeometry(1, 24, 12), ring: new THREE.TorusGeometry(1, 0.0035, 8, 120) };
  }, [spec, spine]);
  const mat = useMemo(() => {
    const ghost = tissueMaterial(THREE.FrontSide);
    ghost.uniforms.uGrow.value = 0.02;
    return {
      back: tissueMaterial(THREE.BackSide), front: tissueMaterial(THREE.FrontSide), ghost,
      bone: new THREE.MeshPhysicalMaterial({ color: "#8f9ca1", metalness: 0.75, roughness: 0.34, envMapIntensity: 0.62 }),
      steel: new THREE.MeshPhysicalMaterial({ color: "#e2ecef", metalness: 1, roughness: 0.14, envMapIntensity: 1.35 }),
      disc: new THREE.MeshPhysicalMaterial({ color: "#8fc7da", roughness: 0.3, transparent: true, opacity: 0.5 }),
      ring: new THREE.MeshBasicMaterial({ color: "#d8f1fa", transparent: true, opacity: 0, depthWrite: false }),
    };
  }, []);
  const v = useMemo(() => ({ p: new THREE.Vector3(), n: new THREE.Vector3(), c: new THREE.Vector3() }), []);
  useEffect(() => setStatus({ progress: 1, ready: true }), []);

  useFrame(({ clock, camera, size }, raw) => {
    const dt = Math.min(raw, 0.08), t = clock.elapsedTime;
    input.velocity *= Math.exp(-dt * 2.4);
    input.drag += input.velocity * dt;
    if (world.spin > 0.02) auto.current += dt * 0.16 * live.spin;
    else { const near = Math.round(auto.current / (Math.PI * 2)) * Math.PI * 2; auto.current += (near - auto.current) * (1 - Math.exp(-dt * 2)); input.drag += (Math.round(input.drag / (Math.PI * 2)) * Math.PI * 2 - input.drag) * (1 - Math.exp(-dt * 0.6)); }
    g.current.rotation.y = live.yaw + auto.current + input.drag;
    g.current.position.y = Math.sin(t * 0.55) * 0.008;
    const scan = 0.8 - ((t * 0.17 * (0.6 + live.scan * 0.4)) % 1) * 1.95;
    for (const m of [mat.back, mat.front, mat.ghost]) { m.uniforms.uScan.value = scan; m.uniforms.uScanOn.value = live.scan; m.uniforms.uContour.value = live.contour; m.uniforms.uCut.value = live.cut; }
    mat.ghost.uniforms.uGrow.value = 0.006 + live.ghost * (0.03 + Math.sin(t * 1.1) * 0.006); mat.ghost.uniforms.uGain.value = live.ghost * 0.55;
    mat.ghost.visible = live.ghost > 0.02;
    mat.ring.opacity = live.rings; rings.current.visible = live.rings > 0.02;
    rings.current.children.forEach((r, i) => { r.position.y = [0.32, 0.12, -0.08, -0.3][i] + Math.sin(t * 0.8 + i) * 0.012 + (1 - live.rings) * 0.3; });

    // Pin the labels to the anatomy.
    for (const m of marks) {
      const el = markEls[m.id];
      if (!el) continue;
      v.p.set(m.at[0], m.at[1], m.at[2]); g.current.localToWorld(v.p);
      v.c.copy(v.p).project(camera);
      const on = live.marks > 0.4 && Math.abs(v.c.x) < 0.96 && v.c.y < 0.82 && v.c.y > -0.9;
      el.style.transform = `translate(${((v.c.x + 1) / 2) * size.width}px, ${((1 - v.c.y) / 2) * size.height}px)`;
      el.style.opacity = on ? "1" : "0"; el.style.pointerEvents = on ? "auto" : "none"; el.style.visibility = on ? "visible" : "hidden";
      el.dataset.side = v.c.x > 0.12 ? "left" : "right";
    }
  });
  return (
    <group ref={g}>
      <mesh geometry={geo.body} material={mat.back} renderOrder={1} />
      <mesh geometry={geo.bones} material={mat.bone} />
      {spec.spine.map(([y, z, deg], i) => (
        <group key={i} position={[0, y, z]} rotation-x={(deg * Math.PI) / 180}>
          <mesh geometry={geo[kindOf(i) as "lumbar"]} material={mat.steel} scale={sizeOf(i)} />
          <mesh geometry={geo.disc} material={mat.disc} position-y={i < 5 ? 0.017 : i < 17 ? 0.0122 : 0.0083} scale={[0.2 * sizeOf(i), 0.05 * sizeOf(i), 0.15 * sizeOf(i)]} renderOrder={2} />
        </group>
      ))}
      <mesh geometry={geo.body} material={mat.front} renderOrder={3} />
      <mesh geometry={geo.body} material={mat.ghost} renderOrder={4} />
      <group ref={rings}>{[0.27, 0.25, 0.27, 0.24].map((r, i) => <mesh key={i} geometry={geo.ring} material={mat.ring} rotation-x={Math.PI / 2} scale={[r, r * 0.8, r]} renderOrder={5} />)}</group>
    </group>
  );
}

function Hall({ far }: { far: number }) {
  const mat = useMemo(() => ({
    steel: new THREE.MeshPhysicalMaterial({ color: "#a6b2b7", metalness: 1, roughness: 0.26 }),
    dark: new THREE.MeshPhysicalMaterial({ color: "#22282b", metalness: 0.9, roughness: 0.42 }),
    light: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.95, 2.15) }),
    faint: new THREE.MeshBasicMaterial({ color: "#456570" }),
    tube: new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uHall: { value: 1 } },
      vertexShader: `varying vec3 vN, vV; varying float vD; varying float vY; void main(){ vec4 w = instanceMatrix * vec4(position,1.); vec4 p = modelViewMatrix * w; vN = normalMatrix * mat3(instanceMatrix) * normal; vV = -p.xyz; vD = -p.z; vY = position.y; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform float uHall; varying vec3 vN, vV; varying float vD, vY; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(.42,.6,.68) * (pow(f, 3.5) * .55 + .02) * (.35 + .65 * smoothstep(-1.2, 1., vY)) * exp(-vD * .16) * 2.1 * uHall, 1.); }` }),
    floor: floorMaterial(), beam: beamMaterial(),
  }), []);
  const spots = useMemo(() => { const o: [number, number][] = []; for (let i = 0; i < far; i++) { const z = -1.9 - i * 1.75; o.push([-2.15 - i * 0.12, z], [2.15 + i * 0.12, z]); } return o; }, [far]);
  const tube = useRef<THREE.InstancedMesh>(null!), caps = useRef<THREE.InstancedMesh>(null!), glow = useRef<THREE.InstancedMesh>(null!);
  useEffect(() => {
    const m = new THREE.Matrix4();
    spots.forEach(([x, z], i) => {
      tube.current.setMatrixAt(i, m.makeTranslation(x, -0.12, z));
      caps.current.setMatrixAt(i * 2, m.makeTranslation(x, 1.08, z)); caps.current.setMatrixAt(i * 2 + 1, m.makeTranslation(x, -1.3, z));
      glow.current.setMatrixAt(i, m.makeTranslation(x, 1.0, z));
    });
    for (const r of [tube, caps, glow]) { r.current.instanceMatrix.needsUpdate = true; r.current.computeBoundingSphere(); }
  }, [spots]);
  const dust = useRef<THREE.Points>(null!);
  const pts = useMemo(() => { const a = new Float32Array(260 * 3); for (let i = 0; i < 260; i++) { a[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 2.6; a[i * 3 + 1] = (Math.sin(i * 78.233) * 12543.123 % 1) * 1.3; a[i * 3 + 2] = (Math.sin(i * 39.425) * 24634.634 % 1) * 1.8; } return a; }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    dust.current.rotation.y = t * 0.014; dust.current.position.y = Math.sin(t * 0.12) * 0.12;
    mat.tube.uniforms.uHall.value = live.hall; mat.floor.uniforms.uHall.value = live.hall; mat.beam.uniforms.uAmount.value = 0.35 + live.hall * 0.65;
  });
  const { r, top, base, floor } = CHAMBER;
  return (
    <>
      <mesh position-y={floor} rotation-x={-Math.PI / 2} material={mat.floor}><circleGeometry args={[26, 64]} /></mesh>
      {/* Chamber collars */}
      <mesh position-y={base - 0.03} material={mat.steel}><cylinderGeometry args={[r + 0.03, r + 0.05, 0.06, 96]} /></mesh>
      <mesh position-y={base - 0.09} material={mat.dark}><cylinderGeometry args={[r + 0.1, r + 0.12, 0.06, 96]} /></mesh>
      <mesh position-y={base + 0.02} rotation-x={Math.PI / 2} material={mat.light}><torusGeometry args={[r - 0.05, 0.005, 8, 120]} /></mesh>
      <mesh position-y={top + 0.035} material={mat.steel}><cylinderGeometry args={[r + 0.03, r + 0.03, 0.07, 96, 1, true]} /></mesh>
      <mesh position-y={top + 0.11} material={mat.dark}><cylinderGeometry args={[r + 0.005, r + 0.02, 0.08, 96]} /></mesh>
      <mesh position-y={top + 0.004} rotation-x={Math.PI / 2} material={mat.light}><torusGeometry args={[r - 0.06, 0.012, 10, 120]} /></mesh>
      {[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2 + 0.5; return <mesh key={i} position={[Math.sin(a) * 0.3, top + 1.1, Math.cos(a) * 0.3]} material={mat.dark}><cylinderGeometry args={[0.018, 0.018, 2, 16]} /></mesh>; })}
      <mesh position-y={(top + base) / 2} material={mat.beam} renderOrder={0}><cylinderGeometry args={[r * 0.42, r * 0.86, top - base, 64, 1, true]} /></mesh>
      <instancedMesh ref={tube} args={[undefined, undefined, spots.length]} material={mat.tube}><cylinderGeometry args={[r, r, 2.28, 40, 1, true]} /></instancedMesh>
      <instancedMesh ref={caps} args={[undefined, undefined, spots.length * 2]} material={mat.dark}><cylinderGeometry args={[r + 0.04, r + 0.04, 0.12, 40]} /></instancedMesh>
      <instancedMesh ref={glow} args={[undefined, undefined, spots.length]} material={mat.faint}><cylinderGeometry args={[r - 0.1, r - 0.1, 0.01, 40]} /></instancedMesh>
      <points ref={dust}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pts, 3]} /></bufferGeometry><pointsMaterial color="#bfe0ea" size={0.006} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} /></points>
    </>
  );
}

function Wordmark() {
  const { width, height } = useThree((s) => s.size), tall = width / height < 0.85;
  const group = useRef<THREE.Group>(null!);
  const words = useMemo(() => [word("FAI", 0.14, 0.01), word("LAB", 0.14, 0.01)], []);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: "#b7c4c9", metalness: 1, roughness: 0.24, envMapIntensity: 0.72 }), []);
  useFrame(() => {
    const o = live.letters;
    group.current.visible = o > 0.01;
    const z = -1.15, vh = 2 * (rest0.camZ(tall) - z) * Math.tan((30 * Math.PI) / 360), vw = (vh * width) / height;
    group.current.children.forEach((c, i) => {
      const w = words[i].width, s = tall ? (vw * 0.915) / (words[0].width + words[1].width + 0.3) : (vw * 0.475 - 0.74) / words[1].width;
      c.scale.setScalar(s);
      if (tall) c.position.set(i ? vw * 0.4575 - w * s : -vw * 0.4575, 0.314 + vh * (0.5 - 112 / height), z);
      else c.position.set(i ? vw * 0.475 - w * s : -vw * 0.475, 0.16, z);
      c.position.y += (1 - o) * 2.6; c.position.x += input.x * 0.02;
    });
  });
  return <group ref={group}>{words.map((w, n) => <group key={n}>{w.letters.map((l, i) => <mesh key={i} geometry={l.g} material={mat} position-x={l.x} />)}</group>)}</group>;
}
const rest0 = { camZ: (tall: boolean) => (tall ? 6.1 : 5) };

/** Eases the pose, then draws: scene, glow, lens. Lowers its own resolution if a device struggles. */
function Director({ glow, samples }: { glow: boolean; samples: number }) {
  const { gl, scene, camera, size } = useThree();
  const s = useMemo(() => {
    const opt = { type: THREE.HalfFloatType, depthBuffer: true, samples };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lensMaterial());
    quad.frustumCulled = false;
    const post = new THREE.Scene(); post.add(quad);
    return { main: new THREE.WebGLRenderTarget(4, 4, opt), a: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), b: new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), quad, post, lens: quad.material as THREE.ShaderMaterial, glow: glowMaterial(), cam: new THREE.Camera(), scale: 1, slow: 0, n: 0 };
  }, [samples]);
  const fit = () => {
    const w = Math.max(2, Math.floor(gl.domElement.width * s.scale)), h = Math.max(2, Math.floor(gl.domElement.height * s.scale));
    s.main.setSize(w, h); s.a.setSize(w >> 2 || 1, h >> 2 || 1); s.b.setSize(w >> 2 || 1, h >> 2 || 1);
  };
  useEffect(fit, [size.width, size.height]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { s.main.dispose(); s.a.dispose(); s.b.dispose(); }, [s]);
  const first = useRef(true);
  useFrame(({ clock, pointer }, raw) => {
    const dt = Math.min(raw, 0.08), k = first.current ? 1 : 1 - Math.exp(-dt * 4.2);
    first.current = false;
    for (const key of Object.keys(world) as (keyof Pose)[]) live[key] += (world[key] - live[key]) * k;
    input.x += (pointer.x - input.x) * (1 - Math.exp(-dt * 3)); input.y += (pointer.y - input.y) * (1 - Math.exp(-dt * 3));
    camera.position.set(live.camX + input.x * 0.09 * Math.min(1, live.camZ / 3), live.camY + input.y * 0.05, live.camZ);
    camera.lookAt(live.camX, live.look, 0);
    camera.updateMatrixWorld();

    if (++s.n > 30) { s.slow = s.slow * 0.95 + raw * 0.05; if (s.slow > 0.03 && s.n > 90 && s.scale > 0.55) { s.scale -= 0.15; s.n = 31; s.slow = 0.016; fit(); } }

    gl.setRenderTarget(s.main); gl.clear(); gl.render(scene, camera);
    if (glow) {
      s.quad.material = s.glow; const u = s.glow.uniforms, px = 1.6;
      u.t.value = s.main.texture; u.first.value = 1; u.d.value.set(px / s.a.width, 0); gl.setRenderTarget(s.a); gl.render(s.post, s.cam);
      u.t.value = s.a.texture; u.first.value = 0; u.d.value.set(0, px / s.a.height); gl.setRenderTarget(s.b); gl.render(s.post, s.cam);
      s.quad.material = s.lens;
    }
    const u = s.lens.uniforms;
    u.tScene.value = s.main.texture; u.tGlow.value = s.b.texture; u.uGlow.value = glow ? 0.5 : 0; u.uGlass.value = live.glass; u.uTime.value = clock.elapsedTime; u.uDim.value = live.dim; u.uAspect.value = size.width / size.height;
    u.uInv.value.copy(camera.projectionMatrixInverse); u.uWorld.value.copy(camera.matrixWorld); u.uViewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.uEye.value.copy(camera.position); u.uLight.value.set(input.x, input.y);
    gl.setRenderTarget(null); gl.render(s.post, s.cam);
  }, 1);
  return null;
}

export default function WorldScene({ active, light }: { active: boolean; light: boolean }) {
  return (
    <Canvas aria-hidden dpr={light ? [1, 1.5] : [1, 1.75]} frameloop={active ? "always" : "never"} camera={{ fov: 30, position: [0, 0.1, 5], near: 0.05, far: 40 }}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }} onCreated={({ gl }) => gl.setClearColor("#040506", 1)}
      eventSource={typeof document === "undefined" ? undefined : document.body} eventPrefix="client" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <fogExp2 attach="fog" args={["#040506", 0.13]} />
      <Suspense fallback={null}>
        <Studio turn={0.25} />
        <Subject /><Hall far={light ? 3 : 5} /><Wordmark />
        <spotLight position={[0, 4.5, 0.6]} angle={0.5} penumbra={1} intensity={34} color="#e2f4fb" />
        <directionalLight position={[-3, 2, 4]} intensity={0.7} color="#cfe8f2" />
        <Director glow samples={light ? 2 : 4} />
      </Suspense>
    </Canvas>
  );
}
