"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, use, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Calm } from "./Calm";
import { chrome, dataMaterial, film, plates, shards, sheet, studio } from "./data";
import { light, loadHer, Performer } from "./her";
import { word } from "@/lib/geometry";
import { isStill } from "@/lib/motion";

/** Shared with the page. `t` is film time in seconds. */
export type Reel = { t: number; end: boolean; x: number; y: number; push: number; out: number; freeze: number | null };
/** Three and a half seconds, start to finish. */
export const END = 3.4;
const lerp = THREE.MathUtils.lerp, ease = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
const fast = (a: number, b: number, x: number) => 1 - Math.pow(1 - THREE.MathUtils.clamp((x - a) / (b - a), 0, 1), 4), late = (a: number, b: number, x: number) => Math.pow(THREE.MathUtils.clamp((x - a) / (b - a), 0, 1), 3);
const bump = (a: number, m: number, b: number, x: number) => (x < m ? ease(a, m, x) : 1 - ease(m, b, x));

const skyMaterial = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: film,
  vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform float uDay, uT; varying vec3 vD; ${studio} void main(){ vec3 d = normalize(vD); float a = atan(d.x, d.z) / 6.28318;
    float tube = strip(a, 22., .16) * smoothstep(-.02, .03, d.y) * smoothstep(.40, .34, d.y), halo = strip(a, 22., .9) * smoothstep(-.08, .1, d.y) * smoothstep(.6, .2, d.y);
    vec3 day = mix(vec3(.70, .775, .80), vec3(.865, .915, .93), smoothstep(-.35, .12, d.y)); day = mix(day, vec3(.93, .965, .975), halo * .45); day = mix(day, vec3(1.), tube * .85); day *= 1. - .10 * smoothstep(.3, .8, d.y);
    gl_FragColor = vec4(mix(vec3(.004, .007, .009), day, uDay), 1.); }` });
const shadowMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: film, vertexShader: `varying vec2 vU; void main(){ vU = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `uniform float uDay; varying vec2 vU; void main(){ float r = length(vU) * 2.; gl_FragColor = vec4(.10, .16, .19, exp(-r * r * 7.) * .62 * smoothstep(1., .8, r) * uDay); }` });
/** The lens: speed, colour fringing and one soft bloom of white, all in a single pass. */
const lensMaterial = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, uBlur: { value: 0 }, uTwist: { value: 0 }, uWhite: { value: 0 }, uDark: { value: 0 }, uAspect: { value: 1 }, uFocus: { value: new THREE.Vector2(0.5, 0.52) }, uT: film.uT },
  vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float uBlur, uTwist, uWhite, uDark, uAspect, uT; uniform vec2 uFocus; varying vec2 vU;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uT) * 43758.5453); }
    void main(){ vec3 c = vec3(0.); vec2 d = vU - uFocus;
      if (uBlur < .004) { c = texture2D(map, vU).rgb; }
      else { float j = h(gl_FragCoord.xy); vec3 w = vec3(0.); for (int i = 0; i < 12; i++) { float t = (float(i) + j) / 12., k = 1. - t * uBlur * .42, a = (t - .5) * uTwist; vec2 q = vec2(d.x * uAspect, d.y) * k; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; q.x /= uAspect; vec3 g = max(vec3(0.), vec3(1.) - abs(t * 2. - vec3(.35, 1., 1.65))) + 1.5; c += texture2D(map, uFocus + q).rgb * g; w += g; } c /= w; }
      c = mix(c, vec3(.94, .975, .98), uWhite); c *= 1. - uDark; c += (h(gl_FragCoord.xy + 3.) - .5) * .018; gl_FragColor = vec4(c, 1.); }` });

function claim(tall: boolean) {
  const lines = tall ? ["WE ARE", "DATA"] : ["WE ARE DATA"], W = tall ? 1024 : 2048, H = tall ? 520 : 262, c = document.createElement("canvas"); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  const draw = () => { const g = c.getContext("2d")!; g.clearRect(0, 0, W, H); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "alphabetic"; (g as unknown as { fontStretch: string }).fontStretch = "expanded"; lines.forEach((l, i) => { g.font = "900 300px Archivo, sans-serif"; const k = Math.min(2.2, (W - 30) / g.measureText(l).width); g.save(); g.translate(W / 2, tall ? 236 + i * 256 : 238); g.scale(k, 1); g.fillText(l, 0, 0); g.restore(); }); t.needsUpdate = true; };
  draw(); void document.fonts?.load("900 300px Archivo").then(draw); return { t, r: W / H };
}
function lathe(p: number[][]) { return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 72); }

function Film({ reel, tall, light: small }: { reel: RefObject<Reel>; tall: boolean; light: boolean }) {
  const her = use(loadHer()), { gl, scene } = useThree();
  const set = useMemo(() => {
    const map = sheet(small ? 768 : 1024), body = dataMaterial(map), lead = new Performer(her, body, small ? 800 : 1500, plates(her)), loose = shards(map, small ? 110 : 200), metal = chrome(), letters = chrome(), says = claim(tall);
    letters.uniforms.uTone.value = 0.8; const R = tall ? 5.5 : 6.3;
    const base = lathe([[0.01, 0], [R - 0.75, 0], [R - 0.7, -0.12], [R - 0.2, -0.12], [R - 0.12, 0.1], [R, 0.1], [R, -0.5], [R - 0.12, -0.56], [R - 0.12, -0.72], [R, -0.78], [R, -2.3], [R - 0.16, -2.42]].reverse());
    const halo = lathe([[R - 1.5, 0.1], [R - 1.42, -0.1], [R - 0.3, -0.1], [R - 0.12, 0.05], [R, 0.05], [R, 1.0], [R - 0.12, 1.06], [R - 0.12, 1.2], [R, 1.26], [R, 1.7], [R - 1.2, 1.85]]);
    const cables = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.35, r = R - 1.2 - (i % 3) * 0.5, x = Math.sin(a) * r, z = Math.cos(a) * r * 0.8 - 0.8, low = i % 2 ? 1 : 0; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, 23.2, z], [x * 1.05, 19.5 - (i % 4), z - 0.3], [x * (0.8 - low * 0.15), 14.5 - (i % 3) * 1.2, z * 0.7 - 1.6], [x * 0.12, 14.6 - i * 0.34, -1.15]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 30, 0.045 + (i % 3) * 0.022, 5); });
    const words = [word("FAI", 0.2, 0.014), word("LAB", 0.2, 0.014)];
    const target = new THREE.WebGLRenderTarget(4, 4, { samples: 4 }), lens = lensMaterial(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), post = new THREE.Scene(); quad.frustumCulled = false; post.add(quad);
    return { map, body, lead, loose, metal, letters, says, base, halo, cables, words, target, lens, post, flat, sky: skyMaterial(), shade: shadowMaterial(), print: new THREE.MeshBasicMaterial({ map: says.t, color: "#071a22", transparent: true, depthWrite: false, toneMapped: false }) };
  }, [her, tall, small]);
  useEffect(() => () => { set.lead.dispose(); set.map.dispose(); set.says.t.dispose(); set.target.dispose(); [set.base, set.halo, ...set.cables].forEach((g) => g.dispose()); }, [set]);
  useEffect(() => { scene.background = null; gl.autoClear = true; }, [scene, gl]);
  const title = useRef<THREE.Group>(null!), text = useRef<THREE.Mesh>(null!), rig = useRef<THREE.Group>(null!), was = useRef({ stage: "", frames: 0, x: 0, y: 0, pull: 0, touch: 9 });
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), eye: new THREE.Vector3(), aim: new THREE.Vector3() }), []);

  useFrame(({ camera, clock, size }, raw) => {
    const R = reel.current, L = was.current, cam = camera as THREE.PerspectiveCamera, dt = Math.min(raw, 0.05), run = clock.elapsedTime, lead = set.lead;
    // The clock starts once the first frames are truly on screen
    if (R.freeze !== null) R.t = R.freeze; else if (++L.frames > 3 && !R.end && !(isStill() && R.t < 0.01)) R.t += Math.min(raw, 0.12);
    if (R.t >= END) { R.t = END; R.end = true; } const T = R.t, k = 1 - Math.exp(-dt * 5);
    L.x += (R.x - L.x) * k; L.y += (R.y - L.y) * k; light.uTime.value = film.uT.value = run; light.uScan.value = -1; light.uPointer.value.set(L.x, L.y); light.uBack.value.set(0, 0, -1); gl.getDrawingBufferSize(light.uRes.value);

    // Performance: gathered, thrown open, landed
    const open = fast(0.78, 1.28, T), land = ease(1.98, 2.5, T), stage = T < 0.78 ? "gather" : T < 1.98 ? "burst" : "land", breath = Math.sin(run * 1.3);
    if (land > 0) lead.pose("burst", "turn", land, breath * land); else lead.pose("gather", "burst", open, 0);
    const hover = open * (1 - land) * 3.4; lead.group.position.set(0, hover, 0); lead.group.rotation.set(0, lerp(lerp(-0.5, 0.35, open) + ease(1.1, 2.1, T) * 0.5, L.x * 0.28 + Math.sin(run * 0.31) * 0.07, land), 0); lead.group.updateMatrixWorld(true);
    film.uBurst.value = Math.min(1.08, fast(0.86, 1.2, T) * 0.86 + ease(1.1, 2.0, T) * 0.22) * (1 - late(1.98, 2.36, T)) + R.out * 1.1;
    film.uDay.value = ease(0.84, 1.02, T); film.uFlow.value = T < 1 ? T * 0.42 : 0.42 + run * 0.012; set.body.uniforms.uCentre.value.setFromMatrixPosition(lead.bone("spine03").matrixWorld);
    set.loose.visible = T > 0.85; (set.loose.material as THREE.ShaderMaterial).uniforms.uOut.value = Math.max(T < 2.7 ? fast(0.86, 2.7, T) : 1, 0) * (R.out > 0.02 ? 0 : 1) + (R.out > 0.02 ? R.out * 0.8 : 0);

    // Lens and camera
    const near = 1 - fast(0.74, 1.1, T), settle = soft5(1.95, 2.75, T);
    const arm = v.a.setFromMatrixPosition(lead.bone("lowerarm01.L").matrixWorld), sh = v.b.setFromMatrixPosition(lead.bone("upperarm01.L").matrixWorld), back = v.c.setFromMatrixPosition(lead.bone("spine01").matrixWorld), m = ease(0, 0.8, T);
    const orbit = lerp(0.95, 0.55, ease(0.9, 2.1, T)), D = tall ? 74 : 50, roll = (1 - settle) * (0.16 - ease(1, 2, T) * 0.1);
    const E = v.eye.set(Math.sin(orbit) * D, 13 - ease(1, 2, T) * 3, Math.cos(orbit) * D), A = v.aim.set(0, 12.6, 0);
    const fx = tall ? 0 : 0, fy = tall ? 10.0 : 10.7, fz = tall ? 64 : 62; E.lerp(new THREE.Vector3(fx + L.x * 2.2, fy + 1.4 + L.y * 1.2, fz - R.out * 46), settle); A.lerp(new THREE.Vector3(0, fy + R.out * 3, 0), settle);
    if (near > 0) { const p = arm.lerp(sh, Math.min(1, m * 1.5)).lerp(back, ease(0.5, 1, m) * 0.55); E.lerp(new THREE.Vector3(p.x + 1.75, p.y + 0.4 - m * 0.3, p.z + 1.7 + m * 0.5), near); A.lerp(p, near); }
    cam.fov = lerp(28, 46, near); cam.position.copy(E); cam.up.set(Math.sin(roll + near * 0.5), Math.cos(roll + near * 0.5), 0); cam.lookAt(A); cam.near = near > 0.5 ? 0.1 : 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld();

    // Where the visitor touches, she opens
    if (R.end) { v.a.set(L.x, L.y, 0.5).unproject(cam).sub(cam.position); const y = cam.position.y + v.a.y * (-cam.position.z / v.a.z); L.touch += ((L.pull > 0.04 ? y : 9 + Math.sin(run * 0.4) * 6) - L.touch) * k; }
    R.push *= Math.exp(-dt * 1.5); L.pull += (Math.min(1, R.push) - L.pull) * (1 - Math.exp(-dt * 6)); film.uTouch.value = L.touch; film.uPull.value = R.end ? Math.max(L.pull, 0.13 + 0.09 * Math.sin(run * 0.9)) : 0;

    // The claim
    const say = ease(1.0, 1.14, T) * (1 - ease(2.12, 2.34, T)); text.current.visible = say > 0.01;
    if (say > 0.01) { const d = D + 13, h = 2 * d * Math.tan((cam.fov * Math.PI) / 360), w = h * cam.aspect * (tall ? 0.94 : 0.93) * (1.12 - fast(1, 1.35, T) * 0.12 + late(2.05, 2.4, T) * 1.3); v.a.copy(cam.position).sub(A).normalize(); text.current.position.copy(cam.position).addScaledVector(v.a, -d); if (tall) text.current.position.y += h * 0.21; text.current.quaternion.copy(cam.quaternion); text.current.scale.set(w, w / set.says.r, 1); set.print.opacity = say; }
    // The name, letter by letter, out of the blur
    title.current.visible = T > 2.3; title.current.children.forEach((g, n) => g.children.forEach((l, i) => { const j = n * 3 + i, q = fast(2.36 + j * 0.05, 3.0 + j * 0.06, T); l.position.z = (1 - q) * (tall ? 7 : 5.5); l.rotation.y = (1 - q) * (n ? -1.1 : 1.1); })); set.letters.uniforms.uShow.value = ease(2.34, 2.7, T) * (1 - R.out * 1.6);
    rig.current.children[1].position.y = 22.6 + (1 - fast(2.0, 2.7, T)) * 16; rig.current.children[0].position.y = -(1 - fast(2.0, 2.6, T)) * 12; rig.current.children[2].visible = T > 2.35; set.metal.uniforms.uShow.value = 1;
    rig.current.visible = T > 1.95;

    if (L.stage !== stage || R.freeze !== null) { if (stage === "gather" || R.freeze !== null || R.end) lead.hair.reset(); L.stage = stage; } else lead.hair.update(dt, (stage === "land" ? 1.2 + breath : 6) + L.x * 8);
    const U = set.lens.uniforms; U.uBlur.value = Math.max(0.16 * near, bump(0.74, 0.94, 1.22, T) * 1, bump(2.0, 2.24, 2.75, T) * 0.7, R.out * 0.9); U.uTwist.value = bump(0.74, 0.96, 1.3, T) * 0.5 - bump(2.0, 2.24, 2.7, T) * 0.22; U.uWhite.value = bump(0.86, 0.97, 1.16, T) * 0.75 + ease(0.45, 1, R.out); U.uDark.value = 1 - ease(0, 0.14, T); U.uAspect.value = size.width / size.height;
    const px = light.uRes.value; if (set.target.width !== px.x || set.target.height !== px.y) set.target.setSize(px.x, px.y);
    gl.setRenderTarget(set.target); gl.render(scene, cam); gl.setRenderTarget(null); U.map.value = set.target.texture; gl.render(set.post, set.flat);
  }, 1);

  const S = tall ? 4.6 : 8.2, gap = 3.9;
  return (<>
    <mesh material={set.sky} renderOrder={-10} position={[0, 9, 0]}><sphereGeometry args={[130, 48, 24]} /></mesh>
    <mesh material={set.shade} rotation-x={-Math.PI / 2} position-y={-2.45}><planeGeometry args={[34, 34]} /></mesh>
    <primitive object={set.lead.group} /><primitive object={set.lead.hair.mesh} /><primitive object={set.loose} />
    <mesh ref={text} material={set.print} renderOrder={-5}><planeGeometry args={[1, 1]} /></mesh>
    <group ref={rig}><mesh geometry={set.base} material={set.metal} /><mesh geometry={set.halo} material={set.metal} /><group>{set.cables.map((g, i) => <mesh key={i} geometry={g} material={set.metal} />)}</group></group>
    <group ref={title} position={tall ? [0, 0, 7] : [0, 12.4, -4]}>{set.words.map((w, n) => <group key={n} scale={S} position={tall ? [(-w.width * S) / 2, 5.2 - n * 3.7, 0] : [n ? gap : -gap - w.width * S, -S * 0.34, 0]}>{w.letters.map((l, i) => <mesh key={i} geometry={l.g} material={set.letters} position-x={l.x} />)}</group>)}</group>
  </>);
}
function soft5(a: number, b: number, x: number) { const k = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); }
function Fit({ reel, small }: { reel: RefObject<Reel>; small: boolean }) { const tall = useThree((s) => s.size.width / s.size.height < 0.8); return <Film key={String(tall)} reel={reel} tall={tall} light={small} />; }

export default function FilmScene({ reel, active, small }: { reel: RefObject<Reel>; active: boolean; small: boolean }) {
  return (
    <Canvas aria-hidden flat linear dpr={small ? [1, 1.3] : [1, 1.6]} frameloop={active ? "always" : "never"} camera={{ fov: 28, near: 1, far: 300, position: [0, 10, 55] }} gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <Suspense fallback={null}><Calm /><Fit reel={reel} small={small} /></Suspense>
    </Canvas>
  );
}
