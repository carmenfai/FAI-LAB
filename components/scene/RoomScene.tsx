"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, use, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Calm } from "./Calm";
import { small } from "@/lib/motion";
import { loadHer, still } from "./her";

const R = 6, ARC = Math.PI * 1.36;
/** A curved steel room. The words are pressed into the wall as relief, so the light you carry finds their edges. */
function Room({ at, tall }: { at: RefObject<number>; tall: boolean }) {
  const her = use(loadHer()), TALL = tall ? 6.9 : 4.6;
  const relief = useMemo(() => {
    const c = document.createElement("canvas"); const z = small ? 0.5 : 1; c.width = 4096 * z; c.height = 1100 * z;
    const t = new THREE.CanvasTexture(c); t.anisotropy = small ? 4 : 16; t.colorSpace = THREE.NoColorSpace;
    const draw = () => {
      const g = c.getContext("2d")!; g.setTransform(z, 0, 0, z, 0, 0); g.filter = "none"; g.fillStyle = "#fff"; g.fillRect(0, 0, 4096, 1100);
      if ("fontStretch" in g) (g as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = "expanded";
      g.fillStyle = "#000"; g.textBaseline = "alphabetic"; g.filter = "blur(2.5px)";
      const put = (s: string, x: number, y: number, w: number, px: number) => { g.font = `900 ${px}px Archivo, sans-serif`; const k = w / g.measureText(s).width; g.font = `900 ${px * k}px Archivo, sans-serif`; g.fillText(s, x, y); };
      if (tall) { put("IDENTITY", 700, 300, 600, 150); put("IS NOT", 700, 455, 470, 150); put("DECLARED.", 700, 585, 600, 150); put("IT IS", 2760, 350, 380, 150); put("DEMON-", 2760, 500, 540, 150); put("STRATED.", 2760, 640, 600, 150); }
      else { put("IDENTITY IS", 480, 400, 1040, 160); put("NOT DECLARED.", 480, 575, 1040, 160); put("IT IS", 2530, 380, 400, 160); put("DEMONSTRATED.", 2530, 560, 1040, 160); g.font = "600 34px Archivo, sans-serif"; g.fillText("Build the evidence", 2534, 660); }
      for (const x of [180, 1810, 2250, 3880]) g.fillRect(x, 0, 5, 1100); t.needsUpdate = true;
    };
    draw(); void document.fonts?.load("900 200px Archivo").then(draw); return t;
  }, [tall]);
  const mat = useMemo(() => ({
    wall: new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: relief }, uL: { value: new THREE.Vector3() }, uL2: { value: new THREE.Vector3() } },
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform sampler2D t; uniform vec3 uL, uL2; varying vec2 vUv; varying vec3 vW;
        float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i), h1(i+1.), f); }
        float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        void main(){ vec2 uv = vec2(1. - vUv.x, vUv.y); vec2 e = vec2(1.6 / 4096., 1.6 / 1100.);
          float c = texture2D(t, uv).r, dx = texture2D(t, uv + vec2(e.x, 0.)).r - texture2D(t, uv - vec2(e.x, 0.)).r, dy = texture2D(t, uv + vec2(0., e.y)).r - texture2D(t, uv - vec2(0., e.y)).r;
          vec3 N = -normalize(vec3(vW.x, 0., vW.z)), T = normalize(cross(vec3(0.,1.,0.), N)), B = vec3(0.,1.,0.);
          float brush = (n1(vUv.x * 2600.) - .5) * .5 + (n1(vUv.x * 700.) - .5) * .35;
          vec3 n = normalize(N + T * (dx * 1.7 + brush * .05) - B * dy * 1.7);
          vec3 V = normalize(cameraPosition - vW);
          float o = 0.; for (int i = 0; i < 2; i++) { vec3 L = (i == 0 ? uL : uL2) - vW; float d2 = dot(L, L); L = normalize(L); vec3 H = normalize(L + V); float nh = dot(n, H), th = dot(T, H); float an = exp(-(th * th) * 26.) * exp(-pow(max(0., 1. - nh), 1.) * 2.5); o += (max(dot(n, L), 0.) * .34 + an * .62) * (i == 0 ? 5.2 : 7.5) / (1.6 + d2 * .42); }
          float up = smoothstep(-.1, 1., vUv.y); vec3 base = mix(vec3(.36,.45,.475), vec3(.68,.775,.80), pow(up, 1.25)); float wide = .82 + .18 * n1(vUv.x * 22.);
          vec3 col = base * (.52 + o * .46) * wide; col *= mix(.30, 1., c); col += vec3(.85,.97,1.) * max(-dy, 0.) * 1.1; col += vec3(.75,.92,.97) * pow(up, 11.) * .4; col += (h2(gl_FragCoord.xy) - .5) * .02;
          col *= smoothstep(-.02, .10, vUv.y) * .4 + .6;
          gl_FragColor = vec4(pow(clamp(col, 0., 1.), vec3(.88)), 1.); }` }),
    floor: new THREE.ShaderMaterial({ uniforms: { uL: { value: new THREE.Vector3() } }, vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uL; varying vec3 vW; float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
        void main(){ float r = length(vW.xz), s = n2(vW.xz * 1.7) * .5 + n2(vW.xz * 6.) * .3 + n2(vW.xz * 23.) * .2; float near = exp(-length(vW.xz - uL.xz) * .55);
          vec3 c = mix(vec3(.30,.38,.40), vec3(.62,.72,.74), smoothstep(6., 2., r)) * (.78 + s * .3) + near * .22; c = mix(c, vec3(.50,.60,.625), smoothstep(4.4, 6., r) * .55) ; c += (h2(gl_FragCoord.xy) - .5) * .02; gl_FragColor = vec4(c * .86, 1.); }` }),
    top: new THREE.MeshBasicMaterial({ color: "#eef8fa", toneMapped: false }), person: new THREE.MeshStandardMaterial({ color: "#010203", roughness: 0.6 }), hair: new THREE.LineBasicMaterial({ color: "#020405" }),
    under: new THREE.MeshBasicMaterial({ color: "#0b1417", transparent: true, opacity: 0.32, depthWrite: false }),
  }), [relief]);
  const body = useMemo(() => still(her, "turn", 0.0846), [her]);
  const p = useRef(0), who = useRef<THREE.Group>(null!), l = useRef({ x: 0, y: 0 });
  useEffect(() => () => relief.dispose(), [relief]);
  useFrame(({ camera, pointer, clock }, raw) => {
    const dt = Math.min(raw, 0.05), k = 1 - Math.exp(-dt * 5); p.current += (at.current - p.current) * k; l.current.x += (pointer.x - l.current.x) * k; l.current.y += (pointer.y - l.current.y) * k;
    const ang = THREE.MathUtils.lerp(tall ? -1.08 : -1.1, tall ? 1.05 : 1.04, THREE.MathUtils.smoothstep(p.current, 0.08, 0.86));
    camera.position.set(-Math.sin(ang) * (tall ? 2.6 : 1.4), 1.55, Math.cos(ang) * (tall ? 2.6 : 1.4)); camera.lookAt(Math.sin(ang) * R, tall ? 2.75 : 2.0, -Math.cos(ang) * R); (camera as THREE.PerspectiveCamera).fov = tall ? 58 : 44; camera.updateProjectionMatrix();
    const a = ang + l.current.x * (tall ? 0.34 : 0.62) + Math.sin(clock.elapsedTime * 0.4) * 0.07, L = mat.wall.uniforms.uL.value; L.set(Math.sin(a) * 4.7, 2.1 + l.current.y * 1.5, -Math.cos(a) * 4.7); mat.wall.uniforms.uL2.value.set(Math.sin(ang * 0.4) * 2, 4.3, -Math.cos(ang * 0.4) * 2); mat.floor.uniforms.uL.value.copy(L);
    const w = ang + (tall ? 0.16 : 0.44) - ang * 0.18; who.current.position.set(Math.sin(w) * 4.7, 0, -Math.cos(w) * 4.7); who.current.rotation.y = -w + Math.PI + 0.5;
  });
  return (<>
    <ambientLight intensity={0.5} /><directionalLight position={[0, 5, 0]} intensity={2} color="#dff2f6" />
    <mesh material={mat.wall} position-y={TALL / 2} rotation-y={Math.PI - ARC / 2}><cylinderGeometry args={[R, R, TALL, 160, 1, true, 0, ARC]} /></mesh>
    <mesh material={mat.floor} rotation-x={-Math.PI / 2}><circleGeometry args={[9, 96]} /></mesh>
    <mesh material={mat.top} rotation-x={Math.PI / 2} position-y={TALL}><circleGeometry args={[8.5, 96]} /></mesh>
    <group ref={who}><mesh geometry={body.body} material={mat.person} /><lineSegments geometry={body.hair} material={mat.hair} /><mesh material={mat.under} rotation-x={-Math.PI / 2} position-y={0.004}><circleGeometry args={[0.36, 40]} /></mesh></group>
  </>);
}
function Fit({ at }: { at: RefObject<number> }) { const tall = useThree((s) => s.size.width / s.size.height < 0.8); return <Room key={String(tall)} at={at} tall={tall} />; }
export default function RoomScene({ at, active }: { at: RefObject<number>; active: boolean }) {
  return (
    <Canvas aria-hidden flat linear dpr={small ? [1, 1.25] : [1, 1.6]} frameloop={active ? "always" : "never"} camera={{ fov: 44, near: 0.1, far: 40 }} gl={{ antialias: true }} eventSource={typeof document === "undefined" ? undefined : document.body} eventPrefix="client" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Suspense fallback={null}><Calm /><Fit at={at} /></Suspense>
    </Canvas>
  );
}
