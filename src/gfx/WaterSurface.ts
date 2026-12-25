import * as THREE from 'three';

export function createRiverMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: 0.7 },
      uDeep: { value: new THREE.Color(0x0b2430) },
      uShallow: { value: new THREE.Color(0x1d4d5c) },
      uShine: { value: new THREE.Color(0xd4af37) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 0.18 + uTime * 1.4) * 0.08 + cos(p.y * 0.22 + uTime * 1.1) * 0.06;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uNight;
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uShine;
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        float flow = vUv.y * 8.0 + uTime * 0.35;
        float ripple = sin(vUv.x * 42.0 + flow) * 0.5 + sin(vUv.x * 17.0 - uTime * 1.8 + vUv.y * 9.0) * 0.5;
        float fres = pow(1.0 - abs(normalize(cameraPosition - vWorld).y), 2.2);
        vec3 col = mix(uDeep, uShallow, 0.35 + ripple * 0.12 + fres * 0.4);
        float sparkle = pow(max(0.0, sin(vUv.x * 90.0 + uTime * 3.0) * sin(vUv.y * 70.0 - uTime * 2.2)), 12.0);
        col += uShine * sparkle * (0.18 + uNight * 0.55);
        col += vec3(0.35, 0.42, 0.5) * fres * 0.35;
        gl_FragColor = vec4(col, 0.9);
      }
    `,
  });
}
