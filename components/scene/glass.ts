import * as THREE from "three";

/**
 * How frosted glass works here: the body is drawn once as three coverage maps, sorted by distance from the pane.
 * What touches the glass stays sharp and dark. What stands behind it dissolves.
 */
export const shadowMaterial = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true,
  blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  vertexShader: `varying float vD; void main(){ vec4 w = modelMatrix * vec4(position,1.); vD = -w.z; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying float vD; void main(){
    float a = 1. - smoothstep(.004, .05, vD), b = smoothstep(.0, .03, vD) * (1. - smoothstep(.1, .24, vD)), c = smoothstep(.06, .16, vD);
    gl_FragColor = vec4(a, b, c, 1.); }`,
});

/** Where the glass has been touched. Red is cleared glass, green is fresh warmth. Both fade. */
export const touchMaterial = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { t: { value: null }, uA: { value: new THREE.Vector2(-9, -9) }, uB: { value: new THREE.Vector2(-9, -9) }, uAspect: { value: 1 }, uR: { value: 0.07 }, uOn: { value: 0 }, uDt: { value: 0.016 }, uPx: { value: new THREE.Vector2() } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D t; uniform vec2 uA, uB, uPx; uniform float uAspect, uR, uOn, uDt; varying vec2 vUv;
    void main(){ vec2 k = vec2(uAspect, 1.); vec2 p = vUv * k, a = uA * k, b = uB * k, d = b - a;
      float h = clamp(dot(p - a, d) / max(dot(d, d), 1e-6), 0., 1.); float r = length(p - a - d * h);
      vec4 o = texture2D(t, vUv); vec4 n = (texture2D(t, vUv + vec2(uPx.x, 0.)) + texture2D(t, vUv - vec2(uPx.x, 0.)) + texture2D(t, vUv + vec2(0., uPx.y)) + texture2D(t, vUv - vec2(0., uPx.y))) * .25;
      float clear = mix(o.r, n.r, .06) - uDt * .085; float heat = o.g * exp(-uDt * 1.7);
      clear = max(clear, uOn * smoothstep(uR, uR * .35, r)); heat = max(heat, uOn * smoothstep(uR * 1.2, 0., r));
      gl_FragColor = vec4(max(clear, 0.), heat, 0., 1.); }`,
});

export const paneMaterial = () => new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: { tShadow: { value: null }, tTruth: { value: null }, tTouch: { value: null }, uFlood: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 }, uLight: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() }, uIn: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `uniform sampler2D tShadow, tTruth, tTouch; uniform float uFlood, uTime, uAspect, uIn; uniform vec2 uLight, uPx; varying vec2 vUv;
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
    vec3 film(float d){ vec3 a = vec3(.925,.962,.965), b = vec3(.60,.735,.765), c = vec3(.205,.36,.41), e = vec3(.012,.035,.045);
      return d < .34 ? mix(a, b, d / .34) : d < .68 ? mix(b, c, (d - .34) / .34) : mix(c, e, (d - .68) / .32); }
    float open(vec2 uv){ float n = noise(uv * vec2(uAspect, 1.) * 5.) * .5 + noise(uv * vec2(uAspect, 1.) * 17.) * .16; return max(texture2D(tTouch, uv).r, smoothstep(0., .42, uFlood * 1.75 - .3 + (n - .33) * .7 - length((uv - vec2(.5, .55)) * vec2(uAspect, 1.)) * .32)); }
    void main(){
      vec2 uv = vUv; float g = hash(gl_FragCoord.xy + fract(uTime) * 61.);
      vec3 dark = vec3(0.); float turn = g * 6.2832; vec2 asp = vec2(1. / uAspect, 1.);
      for (int i = 0; i < 9; i++) { float f = (float(i) + .5) / 9., a = float(i) * 2.39996 + turn; vec2 o = vec2(cos(a), sin(a)) * sqrt(f) * asp;
        dark.r += textureLod(tShadow, uv + o * .0045, .5).r; dark.g += textureLod(tShadow, uv + o * .019, 2.6).g; dark.b += textureLod(tShadow, uv + o * .062, 4.6).b; }
      dark /= 9.;
      float d = 1. - (1. - dark.r * .97) * (1. - dark.g * .60) * (1. - dark.b * .47);
      vec2 c = (uv - vec2(.5 + uLight.x * .06, .6 + uLight.y * .05)) * vec2(uAspect, 1.);
      float back = 1. - exp(-dot(c, c) * 1.15);
      vec3 frost = film(clamp(d * .96 + back * .30 * (1. - d), 0., 1.));
      frost += (noise(uv * vec2(uAspect,1.) * 240.) - .5) * .022;
      float o = open(uv), edge = .012; vec2 gr = vec2(open(uv + vec2(edge / uAspect, 0.)) - open(uv - vec2(edge / uAspect, 0.)), open(uv + vec2(0., edge)) - open(uv - vec2(0., edge)));
      float clear = smoothstep(.18, .5, o);
      vec3 truth = texture2D(tTruth, uv - gr * .035).rgb; truth = truth / (truth + .82) * 1.62; truth = pow(max(truth, 0.), vec3(.4545));
      truth = mix(vec3(dot(truth, vec3(.3,.5,.2))), truth, .62) * .86; vec3 room = vec3(.085,.185,.215) * exp(-dot(c, c) * 2.4) + vec3(.012,.03,.037); truth = 1. - (1. - clamp(truth, 0., 1.)) * (1. - room);
      vec3 col = mix(frost, truth, clear);
      float rim = smoothstep(.12, .3, o) * smoothstep(.62, .36, o); float lit = dot(normalize(gr + 1e-5), normalize(vec2(-.5, .8)));
      col += rim * (.10 + max(lit, 0.) * .5) * vec3(.9,.98,1.) * (1. - uFlood); col -= rim * max(-lit, 0.) * .22;
      float heat = texture2D(tTouch, uv).g; col += vec3(.72,.92,1.) * heat * heat * .42 * clear;
      col = mix(vec3(.925,.962,.965), col, uIn);
      col += (g - .5) * .045;
      gl_FragColor = vec4(col, 1.); }`,
});
