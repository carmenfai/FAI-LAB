"use client";
import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber";
import { Suspense, use, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { tissueMaterial } from "./chamber";
import { paneMaterial, shadowMaterial, touchMaterial } from "./glass";
import { Studio } from "./Studio";
import { unpack } from "@/lib/geometry";
import { figure, kindOf, metres, sizeOf, vertebrae } from "@/lib/models";

/** Shared with the page: pointer in 0..1 over the pane, how far the glass has dissolved, and whether a real person is touching. */
export type Touch = { x: number; y: number; on: boolean; used: number; flood: number };

function Pane({ touch, onReady }: { touch: RefObject<Touch>; onReady: () => void }) {
  const [fig, spine] = [use(figure("press")), use(vertebrae())];
  const { gl, size, camera } = useThree();
  const s = useMemo(() => {
    const shadow = new THREE.Scene(), truth = new THREE.Scene(), post = new THREE.Scene();
    truth.background = new THREE.Color("#010405");
    const rt = (w: number, h: number, o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; post.add(quad);
    return {
      shadow, truth, post, quad, cam: new THREE.Camera(), sm: shadowMaterial(), tm: touchMaterial(), pm: paneMaterial(),
      a: rt(4, 4, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }), b: rt(4, 4, { samples: 4 }), t0: rt(4, 4, { depthBuffer: false }), t1: rt(4, 4, { depthBuffer: false }),
      last: new THREE.Vector2(-9, -9), born: 0,
    };
  }, []);
  useEffect(() => {
    const w = gl.domElement.width, h = gl.domElement.height, k = Math.min(1, 900 / h);
    s.a.setSize(Math.round(w * k), Math.round(h * k)); s.b.setSize(w, h);
    const th = 256, tw = Math.max(64, Math.round((th * w) / h)); s.t0.setSize(tw, th); s.t1.setSize(tw, th); s.tm.uniforms.uPx.value.set(1 / tw, 1 / th);
  }, [size.width, size.height, gl, s]);
  useEffect(() => () => { for (const r of [s.a, s.b, s.t0, s.t1]) r.dispose(); }, [s]);
  const geo = useMemo(() => ({ body: metres(fig.body), bones: metres(fig.bones), lumbar: unpack(spine.lumbar), thoracic: unpack(spine.thoracic), cervical: unpack(spine.cervical), disc: new THREE.SphereGeometry(1, 20, 10) }), [fig, spine]);
  const mat = useMemo(() => {
    const front = tissueMaterial(THREE.FrontSide), back = tissueMaterial(THREE.BackSide);
    front.uniforms.uGain.value = 0.36; back.uniforms.uGain.value = 0.12;
    return { front, back, bone: new THREE.MeshPhysicalMaterial({ color: "#9fb6bd", metalness: 0.55, roughness: 0.38, envMapIntensity: 0.7 }), steel: new THREE.MeshPhysicalMaterial({ color: "#e6f1f4", metalness: 1, roughness: 0.13, envMapIntensity: 1.5 }), disc: new THREE.MeshPhysicalMaterial({ color: "#7fc3d8", roughness: 0.3, transparent: true, opacity: 0.6 }) };
  }, []);
  const A = useRef<THREE.Group>(null!), B = useRef<THREE.Group>(null!);
  const pos = useRef({ x: 0, z: -0.06 });
  const first = useRef(true);

  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.06), t = clock.elapsedTime, m = touch.current;
    if (first.current) { first.current = false; s.born = t; onReady(); }
    const tall = size.width / size.height < 0.8;
    // Framing: hands, head and chest on any screen.
    const cam = camera as THREE.PerspectiveCamera; const z = tall ? 3.15 : 2.55; cam.position.set(0, tall ? 0.36 : 0.42, z); cam.lookAt(0, tall ? 0.36 : 0.42, -0.3); cam.updateMatrixWorld();

    // The figure drifts toward your hand, and lifts off the pane now and then.
    if (m.on) m.used = t;
    const idle = t - m.used > 2.5;
    const reach = idle ? Math.sin(t * 0.21) * 0.07 : (m.x - 0.5) * (tall ? 0.22 : 0.62);
    pos.current.x += (reach - pos.current.x) * (1 - Math.exp(-dt * 1.3));
    const lift = Math.max(0, Math.sin(t * 0.33 - 0.6) - 0.35) * 0.16 * (idle ? 1 : 0.15);
    pos.current.z += (-lift - pos.current.z) * (1 - Math.exp(-dt * 1.8));
    for (const g of [A.current, B.current]) { g.position.set(pos.current.x, Math.sin(t * 0.7) * 0.006, pos.current.z - 0.362); g.rotation.set(0, 0.148, Math.sin(t * 0.3) * 0.012); }
    const u = mat.front.uniforms, v = mat.back.uniforms; u.uScan.value = v.uScan.value = 0.95 - ((t * 0.2) % 1) * 1.9; u.uContour.value = 0.28; v.uContour.value = 0;

    gl.setRenderTarget(s.a); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(s.shadow, cam);
    gl.setRenderTarget(s.b); gl.clear(); gl.render(s.truth, cam);

    // Touch trail. Until someone touches, a slow stroke shows that the glass can be cleared.
    const q = s.tm.uniforms; let on = m.on, x = m.x, y = m.y;
    const demo = m.used < 0 && t - s.born > 1.4;
    if (demo) { const k = (t - s.born - 1.4) * 0.42, e = Math.min(1, k / 1.6); x = tall ? 0.5 + Math.sin(k * 1.9) * 0.2 : 0.5 + Math.sin(k * 1.9) * 0.1; y = 0.74 - ((k * 0.22) % 0.62); on = e > 0.05; }
    if (on) { if (s.last.x < -1) s.last.set(x, y); q.uA.value.copy(s.last); q.uB.value.set(x, y); s.last.set(x, y); } else s.last.set(-9, -9);
    q.t.value = s.t0.texture; q.uOn.value = on ? 1 : 0; q.uDt.value = dt; q.uAspect.value = size.width / size.height; q.uR.value = tall ? 0.06 : 0.085;
    s.quad.material = s.tm; gl.setRenderTarget(s.t1); gl.render(s.post, s.cam); [s.t0, s.t1] = [s.t1, s.t0];

    const p = s.pm.uniforms; p.tShadow.value = s.a.texture; p.tTruth.value = s.b.texture; p.tTouch.value = s.t0.texture; p.uTime.value = t; p.uAspect.value = size.width / size.height; p.uFlood.value += (m.flood - p.uFlood.value) * (1 - Math.exp(-dt * 9)); p.uIn.value = Math.min(1, (t - s.born) / 1.8); p.uLight.value.set(m.x - 0.5, m.y - 0.5);
    s.quad.material = s.pm; gl.setRenderTarget(null); gl.render(s.post, s.cam);
  }, 1);

  return (<>
    {createPortal(<group ref={A}><mesh geometry={geo.body} material={s.sm} frustumCulled={false} /></group>, s.shadow)}
    {createPortal(<>
      <group ref={B}>
        <mesh geometry={geo.body} material={mat.back} renderOrder={1} /><mesh geometry={geo.bones} material={mat.bone} />
        {fig.spine.map(([y, z, deg], i) => <group key={i} position={[0, y, z]} rotation-x={(deg * Math.PI) / 180}><mesh geometry={geo[kindOf(i) as "lumbar"]} material={mat.steel} scale={sizeOf(i)} /><mesh geometry={geo.disc} material={mat.disc} position-y={i < 5 ? 0.017 : i < 17 ? 0.0122 : 0.0083} scale={[0.2 * sizeOf(i), 0.05 * sizeOf(i), 0.15 * sizeOf(i)]} renderOrder={2} /></group>)}
        <mesh geometry={geo.body} material={mat.front} renderOrder={3} />
      </group>
      <directionalLight position={[-2, 3, 3]} intensity={1.1} color="#dff4fb" />
      <Studio turn={0.3} />
    </>, s.truth)}
  </>);
}

export default function GlassScene({ touch, active, onReady }: { touch: RefObject<Touch>; active: boolean; onReady: () => void }) {
  return (
    <Canvas aria-hidden dpr={[1, 1.6]} frameloop={active ? "always" : "never"} camera={{ fov: 30, near: 0.1, far: 20 }} gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Suspense fallback={null}><Pane touch={touch} onReady={onReady} /></Suspense>
    </Canvas>
  );
}
