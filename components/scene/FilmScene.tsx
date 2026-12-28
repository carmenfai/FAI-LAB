"use client";
import { MeshReflectorMaterial } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, use, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Calm } from "./Calm";
import { bodyMaterial, light, loadHer, Performer } from "./her";
import { Studio } from "./Studio";
import { isStill } from "@/lib/motion";
import { word } from "@/lib/geometry";
import { asset } from "@/lib/store";

/** Shared with the page. `t` is film time in seconds; the page reads it to place captions. */
export type Reel = { t: number; end: boolean; x: number; y: number; held: number; scan: number; out: number; freeze: number | null; marks: { x: number; y: number; v: number }[] };
export const CUT = { a: 0.4, b: 5.2, c: 10.3, d: 14.7, done: 19.2 };
const ease = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b), mix = THREE.MathUtils.lerp;
const soft = (a: number, b: number, x: number) => { const k = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); };

const noise = /* glsl */ `float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); } float fbm(vec2 p){ return n2(p) * .5 + n2(p * 2.1 + 3.) * .27 + n2(p * 4.3 + 9.) * .15 + n2(p * 9.1) * .08; }`;
const wallMaterial = () => new THREE.ShaderMaterial({ uniforms: { ...light, uOpen: { value: 1 }, uCore: { value: new THREE.Vector2(0.5, 0.55) }, uSpread: { value: new THREE.Vector2(0.3, 0.42) }, uEdge: { value: 0 }, uGain: { value: 1 } }, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uTime, uOpen, uScan, uEdge, uGain; uniform vec2 uRes, uPointer, uCore, uSpread; varying vec2 vUv; varying vec3 vP; ${noise}
    float line(float x, float gap){ float d = abs(fract(x / gap - .5) - .5) * gap; return 1. - smoothstep(.4, 1.3, d / max(fwidth(x), 1e-5)); }
    void main(){
      vec2 c = uCore + uPointer * vec2(.07, .05), d = (vUv - c) / uSpread; float r = dot(d, d);
      float haze = fbm(vUv * vec2(5., 3.) + vec2(uTime * .02, -uTime * .012));
      float glow = exp(-r * 1.15) * (.86 + haze * .28) + exp(-r * .28) * .16;
      vec3 col = mix(vec3(.030, .046, .054), vec3(.74, .84, .875), pow(clamp(glow, 0., 1.), 1.25)) * smoothstep(0., .3, glow);
      // A panel with real edges: light falls off into the frame, and seams break it up
      vec2 e = smoothstep(vec2(0.), vec2(.012, .012), vUv) * smoothstep(vec2(0.), vec2(.012, .012), 1. - vUv);
      if (uEdge > .5) { col = mix(vec3(.17, .235, .26), vec3(.80, .89, .92), exp(-r * 1.1)) * (.84 + haze * .26) * e.x * e.y; }
      float gate = smoothstep(uOpen * .5, uOpen * .5 - .012 * (.2 + uOpen), abs(vUv.x - .5)); col *= gate; col += vec3(.9,.97,1.) * gate * (1. - smoothstep(0., .22, uOpen)) * .8;
      vec3 m = vec3(.0025, .0055, .007) + vec3(.012, .030, .038) * exp(-r * .7) + vec3(.05, .11, .135) * line(vP.y, 2.) * exp(-r * .5) * .55;
      float s = uScan < 0. ? 0. : step(gl_FragCoord.x / uRes.x, uScan);
      gl_FragColor = vec4(mix(col * uGain, m, s) + (h2(gl_FragCoord.xy + fract(uTime)) - .5) * .012, 1.);
      #include <colorspace_fragment>
    }` });
/** Air between the lens and the light: lifts the blacks a little where the wall is brightest. */
const airMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { ...light, uAmt: { value: 0.05 }, uAt: { value: new THREE.Vector2(0.5, 0.55) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform float uAmt, uTime, uScan; uniform vec2 uAt, uPointer; varying vec2 vUv; ${noise} void main(){ vec2 d = (vUv - uAt - uPointer * .05) * vec2(1.5, 1.7); float g = exp(-dot(d, d) * 2.6) * (.7 + fbm(vUv * vec2(3., 4.) + uTime * .03) * .7); float s = uScan < 0. ? 0. : step(vUv.x, uScan); gl_FragColor = vec4(vec3(.62, .78, .84) * g * uAmt * (1. - s), 1.); }` });

function Title({ tall }: { tall: boolean }) {
  const mat = useMemo(() => {
    const t = new THREE.TextureLoader().load(asset("textures/steel.jpg")); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6);
    const m = new THREE.MeshPhysicalMaterial({ color: "#c3d0d3", metalness: 1, roughness: 0.24, bumpMap: t, bumpScale: 0.7, envMapIntensity: 1.5 });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uReveal: light.uReveal, uRes: light.uRes, uScan: light.uScan }); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uReveal, uScan; uniform vec2 uRes;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n float sx = gl_FragCoord.x / uRes.x; if (sx > uReveal) discard;").replace("#include <opaque_fragment>", `
      // Against the light the letters are dark steel with lit edges; in the measured half they carry the light themselves
      float lum = dot(outgoingLight, vec3(.3, .5, .2)); float half_ = step(sx, uScan); outgoingLight = mix(outgoingLight * mix(.10, .36, smoothstep(.5, 1.8, lum)), outgoingLight * 1.05, half_);
      #include <opaque_fragment>`); };
    return m;
  }, []);
  const words = useMemo(() => [word("FAI", 0.22, 0.014), word("LAB", 0.22, 0.014)], []);
  const S = tall ? 3.65 : 7.05, gap = tall ? 0 : 3.6;
  return <group position={tall ? [0, 0, 3.6] : [-1.1, 12.6, -3.4]}>{words.map((w, n) => <group key={n} scale={S} position={tall ? [(-w.width * S) / 2, 5.5 - n * 3.05, 0] : [n ? gap : -gap - w.width * S, -S * 0.34, 0]}>{w.letters.map((l, i) => <mesh key={i} geometry={l.g} material={mat} position-x={l.x} />)}</group>)}</group>;
}

function Film({ reel, tall }: { reel: RefObject<Reel>; tall: boolean }) {
  const her = use(loadHer()), { gl, scene } = useThree();
  const cast = useMemo(() => { const m = bodyMaterial(); return { m, lead: new Performer(her, m, tall ? 1500 : 2200), six: Array.from({ length: 6 }, () => new Performer(her, m, 700)) }; }, [her, tall]);
  useEffect(() => () => { cast.lead.dispose(); cast.six.forEach((s) => s.dispose()); }, [cast]);
  const mats = useMemo(() => ({ wall: wallMaterial(), arc: wallMaterial(), air: airMaterial() }), []);
  const wall = useRef<THREE.Mesh>(null!), arc = useRef<THREE.Mesh>(null!), title = useRef<THREE.Group>(null!), floor = useRef<THREE.Mesh>(null!), air = useRef<THREE.Mesh>(null!), six = useRef<THREE.Group>(null!), solo = useRef<THREE.Group>(null!);
  const last = useRef({ shot: "", x: 0, y: 0, scan: -0.1, t: 0 });
  useEffect(() => { scene.background = new THREE.Color("#010203"); }, [scene]);
  const v = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, clock }, raw) => {
    const R = reel.current, L = last.current, cam = camera as THREE.PerspectiveCamera, dt = Math.min(raw, 0.066);
    if (R.freeze !== null) R.t = R.freeze; else R.t += R.end || isStill() ? 0 : dt;
    if (R.t >= CUT.done && !R.end) R.end = true;
    const T = R.t, run = clock.elapsedTime, k = 1 - Math.exp(-dt * 3.2);
    L.x += (R.x - L.x) * k; L.y += (R.y - L.y) * k; light.uPointer.value.set(L.x, L.y); light.uTime.value = run; gl.getDrawingBufferSize(light.uRes.value);
    const shot = T < CUT.b ? "a" : T < CUT.c ? "b" : T < CUT.d ? "c" : "d", cut = shot !== L.shot; L.shot = shot;
    const lead = cast.lead, W = mats.wall.uniforms, breath = Math.sin(run * 1.35);
    solo.current.visible = shot !== "c"; six.current.visible = arc.current.visible = shot === "c"; wall.current.visible = shot !== "c"; title.current.visible = shot === "d"; floor.current.visible = true;
    light.uScan.value = -1; light.uReveal.value = 2; W.uEdge.value = 0; W.uGain.value = 1; mats.air.uniforms.uAmt.value = 0.05;
    cam.fov = 28; lead.group.position.set(0, 0, 0); lead.group.rotation.set(0, 0, 0);

    if (shot === "a") {
      // A door of light opens. She lifts one arm and the weight goes into one hip.
      const u = T - CUT.a, open = soft(0, 2.6, u); W.uEdge.value = 1; W.uOpen.value = Math.max(0.0, 0.012 * ease(0, 0.25, u) + open); W.uCore.value.set(0.5, 0.5); W.uSpread.value.set(0.6, 0.55);
      wall.current.position.set(0, tall ? 13 : 12.5, -9); wall.current.rotation.set(0, 0, 0); wall.current.scale.set(tall ? 15 : 17, tall ? 28 : 27, 1); light.uBack.value.set(0, 0.05, -1); light.uGlow.value = open;
      lead.pose("stand", "contra", soft(1.3, 4.5, u), breath); lead.group.rotation.y = mix(-0.5, -0.08, soft(0, 4.6, u));
      const z = mix(tall ? 90 : 80, tall ? 66 : 51, soft(0, 5.4, u)); cam.position.set(L.x * 3 + mix(-6, 1, soft(0, 5, u)), mix(6.5, 9, soft(0, 5, u)) + L.y, z); cam.lookAt(0, mix(7.6, tall ? 9.2 : 11.4, soft(0, 5, u)), 0);
      mats.air.uniforms.uAmt.value = 0.02 * open;
    } else if (shot === "b") {
      // Swan, from the floor.
      const u = T - CUT.b; wall.current.position.set(-30, 13, 0); wall.current.rotation.set(0, Math.PI / 2, 0); wall.current.scale.set(130, 44, 1); W.uOpen.value = 2; W.uCore.value.set(mix(0.40, 0.44, ease(0, 5, u)), 0.40); W.uSpread.value.set(0.17, 0.36); light.uBack.value.set(-1, 0.1, 0.1); light.uGlow.value = 1;
      const up = soft(0.35, 2.9, u), leg = soft(2.7, 4.7, u); if (leg > 0) lead.pose("swan", "swanleg", leg, breath); else lead.pose("prone", "swan", up, breath);
      lead.group.position.z = 3;
      const a = tall ? mix(0.34, 0.16, soft(0, 5.4, u)) : mix(0.1, -0.16, soft(0, 5.4, u)), d = tall ? mix(84, 78, soft(0, 5.4, u)) : mix(47, 41, soft(0, 5.4, u)); cam.position.set(Math.cos(a) * d, mix(2.0, 3.4, soft(0, 5, u)) + L.y * 0.7, Math.sin(a) * d + L.x * 3); cam.lookAt(0, tall ? 7.2 : mix(3.8, 4.7, up), tall ? 0.9 : -0.6);
      mats.air.uniforms.uAmt.value = 0.028;
    } else if (shot === "c") {
      // One movement, six moments of it, standing along a curved screen.
      const u = T - CUT.c, C = mats.arc.uniforms; C.uOpen.value = 2; C.uEdge.value = 1; C.uCore.value.set(0.5, 0.45); C.uSpread.value.set(0.9, 0.9); light.uBack.value.set(0, 0, -1); light.uGlow.value = 1;
      cast.six.forEach((s, i) => { const f = THREE.MathUtils.clamp(5.4 - i * 1.0 + soft(0.1, 4.6, u) * 0.9 - 0.4, 0, 6), n = Math.min(5, Math.floor(f)); s.pose(`roll${n}`, `roll${n + 1}`, f - n, breath * 0.5); const th = -0.8 + i * 0.31; s.group.position.set(Math.sin(th) * 34, 0, -Math.cos(th) * 34); s.group.rotation.y = -th + Math.PI / 2 - 0.62; s.group.updateMatrixWorld(true); });
      const q = soft(0, 4.8, u), th = mix(-1.42, -1.24, q), rad = mix(20, 17, q); cam.fov = tall ? 64 : 46; cam.position.set(Math.sin(th) * rad + L.x * 1.5, mix(5.2, 7.4, q) + L.y, -Math.cos(th) * rad); const la = mix(tall ? -0.36 : -0.34, tall ? -0.12 : -0.08, q); cam.lookAt(Math.sin(la) * 34, tall ? 9 : 9.2, -Math.cos(la) * 34);
      mats.air.uniforms.uAmt.value = 0.012;
    } else {
      // The bar passes, and what was a silhouette is measured. The name is what it leaves behind.
      const u = T - CUT.d, S = R.end || u > 4.4; wall.current.position.set(0, 12, -16); wall.current.rotation.set(0, 0, 0); wall.current.scale.set(120, 48, 1); W.uOpen.value = 2; W.uCore.value.set(0.5, 0.46); W.uSpread.value.set(tall ? 0.10 : 0.21, 0.32); light.uBack.value.set(0, 0.05, -1); light.uGlow.value = 1;
      const g = R.end ? 0.5 - 0.5 * Math.cos(run * 0.23) : 0; lead.pose("contra", "turn", R.end ? g : 0, breath); lead.group.rotation.y = mix(-0.25, 0, soft(0, 4, u)) + L.x * 0.22;
      const idle = run - R.held > 3.5; let to = u < 4.2 ? mix(-0.02, 1.02, soft(0.9, 4.0, u)) : idle ? 0.5 + 0.36 * Math.sin(run * 0.33 + 1.2) : R.x * 0.5 + 0.5;
      if (u < 4.2) { L.scan = to; light.uReveal.value = to; } else { L.scan += (to - L.scan) * (1 - Math.exp(-dt * (idle ? 1.1 : 7))); }
      if (R.freeze !== null && S) L.scan = to = 0.44; light.uScan.value = L.scan; R.scan = L.scan;
      const o = R.out; const z = tall ? 48 : mix(55.5, 50.5, soft(0, 4.3, u)); cam.position.set(L.x * 1.6, (tall ? 9.2 : 9.4) + L.y * 0.8 + o * 3, z - o * 24); cam.lookAt(0, (tall ? 9.0 : 9.6) + o * 4, 0);
      mats.air.uniforms.uAmt.value = 0.02; W.uGain.value = 1 - o * 0.9; light.uGlow.value = 1 - o * 0.6;
    }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); mats.air.uniforms.uScan = light.uScan;
    const wind = 9 + breath * 6 + L.x * 30;
    if (shot === "c") cast.six.forEach((s) => { if (cut) s.hair.reset(); else s.hair.update(dt, 4); });
    else { lead.group.updateMatrixWorld(true); if (cut || R.freeze !== null) lead.hair.reset(); else lead.hair.update(dt, wind); }
    // Joint positions for the readouts
    if (shot === "d") ["upperarm01.R", "lowerarm01.L", "upperleg01.R", "lowerleg01.L"].forEach((b, i) => { v.setFromMatrixPosition(lead.bone(b).matrixWorld).project(cam); R.marks[i] = { x: v.x * 0.5 + 0.5, y: 0.5 - v.y * 0.5, v: i === 0 ? lead.angle("clavicle.R", "upperarm01.R", "lowerarm01.R") : i === 1 ? lead.angle("upperarm01.L", "lowerarm01.L", "wrist.L") : i === 2 ? lead.angle("spine03", "upperleg01.R", "lowerleg01.R") : lead.angle("upperleg01.L", "lowerleg01.L", "foot.L") }; });
  });

  return (<>
    <Studio turn={0.3} />
    <mesh ref={wall} material={mats.wall}><planeGeometry args={[1, 1]} /></mesh>
    <mesh ref={arc} material={mats.arc} position={[0, 12.9, 0]}><cylinderGeometry args={[42, 42, 23.5, 96, 1, true, Math.PI - 1.15, 2.4]} /></mesh>
    <group ref={solo}><primitive object={cast.lead.group} /><primitive object={cast.lead.hair.mesh} /></group>
    <group ref={six}>{cast.six.map((s, i) => <group key={i}><primitive object={s.group} /><primitive object={s.hair.mesh} /></group>)}</group>
    <group ref={title}><Title tall={tall} /></group>
    <mesh ref={floor} rotation-x={-Math.PI / 2} position-y={-0.02}><planeGeometry args={[220, 220]} /><MeshReflectorMaterial resolution={tall ? 384 : 640} blur={[260, 60]} mixBlur={0.9} mixStrength={2} mirror={1} color="#7f8b8f" roughness={1} metalness={0} envMapIntensity={0.26} depthScale={0} /></mesh>
    <mesh ref={air} material={mats.air} frustumCulled={false} renderOrder={20}><planeGeometry args={[2, 2]} /></mesh>
  </>);
}
function Fit({ reel }: { reel: RefObject<Reel> }) { const tall = useThree((s) => s.size.width / s.size.height < 0.8); return <Film key={String(tall)} reel={reel} tall={tall} />; }

export default function FilmScene({ reel, active }: { reel: RefObject<Reel>; active: boolean }) {
  return (
    <Canvas aria-hidden dpr={[1, 1.6]} frameloop={active ? "always" : "never"} camera={{ fov: 28, near: 0.5, far: 260, position: [0, 10, 50] }} gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Suspense fallback={null}><Calm /><Fit reel={reel} /></Suspense>
    </Canvas>
  );
}
