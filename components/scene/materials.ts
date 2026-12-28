import * as THREE from "three";

/** Rim-lit film material: nearly clear face-on, dense at the edges, like tissue on a radiograph. */
export function filmMaterial(power = 1.9, strength = 0.8) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color("#cfeaf2") }, uOpacity: { value: 1 }, uPower: { value: power }, uStrength: { value: strength } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity, uPower, uStrength; varying vec3 vN; varying vec3 vV;
      void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV)));
        float a = (pow(f, uPower) * uStrength + .035) * uOpacity;
        gl_FragColor = vec4(uColor, clamp(a, 0., 1.));
        #include <colorspace_fragment>
      }`,
  });
}
