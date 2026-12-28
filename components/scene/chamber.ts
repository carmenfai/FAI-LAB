import * as THREE from "three";

export const CHAMBER = { r: 0.56, top: 1.0, base: -1.24, floor: -1.36 };

/** Glass anatomy: rim light, two studio highlights, a travelling scan and fine contour lines. */
export function tissueMaterial(side: THREE.Side) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side, blending: THREE.AdditiveBlending,
    uniforms: { uScan: { value: 0 }, uScanOn: { value: 1 }, uContour: { value: 0.1 }, uCut: { value: 2 }, uGain: { value: side === THREE.BackSide ? 0.16 : 0.62 }, uGrow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `uniform float uGrow; varying vec3 vN, vV, vP, vW;
      void main(){ vec3 q = position + normal * uGrow; vP = position; vec4 w = modelMatrix * vec4(q,1.); vW = mat3(modelMatrix) * normal; vec4 p = viewMatrix * w; vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float uScan, uScanOn, uContour, uCut, uGain, uTime; varying vec3 vN, vV, vP, vW;
      float line(float x, float w){ float d = abs(fract(x - .5) - .5) / fwidth(x); return 1. - smoothstep(w, w + 1., d); }
      void main(){
        float over = vP.y - uCut; if (over > 0.) discard;
        vec3 n = normalize(vN), v = normalize(vV); if (!gl_FrontFacing) n = -n;
        float f = 1. - clamp(dot(n, v), 0., 1.);
        vec3 r = reflect(-v, n);
        float key = pow(max(dot(r, normalize(vec3(-.55,.62,.56))), 0.), 26.);
        float top = pow(max(dot(r, normalize(vec3(.35,.9,.15))), 0.), 9.);
        float side = pow(max(dot(r, normalize(vec3(.95,.1,.2))), 0.), 14.);
        float body = max(dot(n, normalize(vec3(-.4,.75,.5))), 0.);
        float d = vP.y - uScan;
        float band = uScanOn * (exp(-abs(d) * 90.) * 1.1 + exp(-max(-d, 0.) * 9.) * step(d, 0.) * .32);
        float lines = line(vP.y * 105., .1) * (uContour + band) * (.35 + f * .65);
        vec3 ice = vec3(.62,.86,.95), frost = vec3(.93,.98,1.);
        vec3 c = ice * (pow(f, 2.3) * .95 + body * .035 + .006) + frost * (key * .5 + top * .14 + side * .26);
        c += ice * band * (.16 + f * .5) + frost * lines * .55;
        c += frost * exp(over * 120.) * step(uCut, 1.) * 1.5;
        gl_FragColor = vec4(c * uGain, 1.);
      }`,
  });
}

/** Light falling from the ceiling ring. */
export const beamMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uAmount: { value: 1 } },
  vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform float uAmount; varying vec2 vUv; varying vec3 vN, vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(.6,.82,.92) * pow(max(vUv.y, 0.), 2.2) * pow(f, 2.5) * .15 * uAmount, 1.); }`,
});

/** Polished floor: a pool of light and fine survey rings. */
export const floorMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uHall: { value: 1 } },
  vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform float uHall; varying vec3 vP;
    float line(float x){ float d = abs(fract(x - .5) - .5) / fwidth(x); return 1. - smoothstep(.2, 1.2, d); }
    void main(){ float r = length(vP.xz); float a = atan(vP.x, vP.z);
      vec3 c = vec3(.0045,.006,.007) + vec3(.09,.125,.14) * exp(-r * r * .42) * uHall;
      float ring = line(r * 2.5) * .10 + line(a * 11.4592) * step(.9, r) * step(r, 1.0) * .5;
      c += vec3(.55,.75,.84) * ring * exp(-r * .8) * uHall;
      gl_FragColor = vec4(c, 1.); }`,
});

/**
 * Final image. The scene is drawn once, then every pixel is traced against the glass cylinder and the floor:
 * the tube bends and splits the picture near its edges, and the floor mirrors it.
 */
export const lensMaterial = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, toneMapped: true,
  uniforms: {
    tScene: { value: null }, tGlow: { value: null }, uGlass: { value: 1 }, uTime: { value: 0 }, uDim: { value: 1 }, uGlow: { value: 1 }, uNeg: { value: 1 },
    uInv: { value: new THREE.Matrix4() }, uWorld: { value: new THREE.Matrix4() }, uViewProj: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uLight: { value: new THREE.Vector2() },
    uCyl: { value: new THREE.Vector4(CHAMBER.r, CHAMBER.base, CHAMBER.top, CHAMBER.floor) }, uAspect: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D tScene, tGlow; uniform float uGlass, uTime, uDim, uGlow, uAspect, uNeg; uniform mat4 uInv, uWorld, uViewProj; uniform vec3 uEye; uniform vec2 uLight; uniform vec4 uCyl; varying vec2 vUv;
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float strip(float a, float c, float w){ float d = abs(atan(sin(a - c), cos(a - c))); return smoothstep(w, w * .55, d); }
    float studio(vec3 r){ float a = atan(r.x, r.z) + uLight.x * .35; float v = smoothstep(-.75, -.2, r.y) * smoothstep(1., .5, r.y + uLight.y * .1);
      return (strip(a, -1.05, .085) * 1. + strip(a, -1.32, .02) * .7 + strip(a, 1.25, .05) * .6 + strip(a, 2.45, .16) * .25 + strip(a, -2.5, .1) * .3) * v; }
    void main(){
      vec4 h = uInv * vec4(vUv * 2. - 1., 1., 1.); vec3 rd = normalize(mat3(uWorld) * (h.xyz / h.w)), ro = uEye;
      vec2 uv = vUv; vec3 add = vec3(0.); float shade = 1., split = 0.; float bend = 0.;
      float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz) - uCyl.x * uCyl.x, q = b * b - a * c;
      bool tube = false;
      if (q > 0. && c > 0. && uGlass > .001) {
        float s = sqrt(q), t0 = (-b - s) / a, t1 = (-b + s) / a; vec3 p = ro + rd * t0, p1 = ro + rd * t1;
        if (t0 > 0. && p.y > uCyl.y && p.y < uCyl.z) {
          tube = true; vec3 n = vec3(p.x, 0., p.z) / uCyl.x; float cs = clamp(dot(n, -rd), 0., 1.), f = pow(1. - cs, 3.);
          vec3 right = normalize(cross(rd, vec3(0.,1.,0.))); float sx = dot(n, right);
          bend = -sx * pow(abs(sx), 5.) * .085 * uGlass; split = pow(abs(sx), 7.) * .012 * uGlass;
          shade = mix(1., mix(1., .42, smoothstep(.80, 1., abs(sx))), uGlass);
          float edge = smoothstep(.93, .985, abs(sx)) * smoothstep(1., .992, abs(sx));
          add += vec3(.8,.93,1.) * (studio(reflect(rd, n)) * (.05 + f * .75) + edge * .22) * uGlass;
          if (p1.y > uCyl.y && p1.y < uCyl.z) { vec3 n1 = -vec3(p1.x, 0., p1.z) / uCyl.x; add += vec3(.6,.8,.9) * studio(reflect(rd, n1)) * .045 * uGlass; }
          add += vec3(.5,.7,.8) * (smoothstep(.02, 0., uCyl.z - p.y) + smoothstep(.03, 0., p.y - uCyl.y)) * .12 * uGlass;
        }
      }
      uv.x += bend / uAspect;
      vec3 col = vec3(texture2D(tScene, uv + vec2(split, 0.)).r, texture2D(tScene, uv).g, texture2D(tScene, uv - vec2(split, 0.)).b) * shade + add;
      if (!tube && rd.y < -.001) {
        float t = (uCyl.w - ro.y) / rd.y; vec3 p = ro + rd * t; vec2 d2 = normalize(rd.xz); float s = dot(-p.xz, d2) / max(length(rd.xz), .001);
        if (s > 0.) {
          vec3 r = vec3(rd.x, -rd.y, rd.z); vec3 m = vec3(0.); float w = .004 + .012 * length(p.xz);
          for (int i = 0; i < 5; i++) { vec4 k = uViewProj * vec4(p + r * s, 1.); vec2 g = k.xy / k.w * .5 + .5 + vec2(float(i) - 2., (hash(vUv * 900. + float(i)) - .5) * 3.) * w * .35; if (g.x > 0. && g.x < 1. && g.y < 1.) m += min(texture2D(tScene, g).rgb, 1.5); }
          col += m / 5. * (.16 + .5 * pow(1. - abs(rd.y), 4.)) * exp(-max(length(p.xz) - .6, 0.) * .55);
        }
      }
      col += texture2D(tGlow, uv).rgb * uGlow;
      vec2 e = vUv - .5; col *= 1. - dot(e, e) * .75; col *= uDim;
      gl_FragColor = vec4(col, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 pos = vec3(.935,.968,.972) - gl_FragColor.rgb * vec3(.95,.84,.80); pos -= dot(e, e) * vec3(.26,.18,.16);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, clamp(pos, 0., 1.), uNeg);
      gl_FragColor.rgb += (hash(gl_FragCoord.xy + fract(uTime) * 431.) - .5) * .034;
    }`,
});

export const glowMaterial = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() }, first: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D t; uniform vec2 d; uniform float first; varying vec2 vUv;
    vec3 s(vec2 u){ vec3 c = min(texture2D(t, u).rgb, 4.); return first > .5 ? c * smoothstep(.8, 2.2, max(c.r, max(c.g, c.b))) : c; }
    void main(){ vec3 c = s(vUv) * .2; c += (s(vUv + d) + s(vUv - d)) * .16; c += (s(vUv + d*2.2) + s(vUv - d*2.2)) * .12; c += (s(vUv + d*3.6) + s(vUv - d*3.6)) * .08; c += (s(vUv + d*5.2) + s(vUv - d*5.2)) * .04; gl_FragColor = vec4(c, 1.); }`,
});
