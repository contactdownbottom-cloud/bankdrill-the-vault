import * as THREE from 'three';
import type { WeatherKind } from '../core/types';

export class WeatherSystem {
  kind: WeatherKind = 'rain';
  timeOfDay = 0.84;
  cycleEnabled = true;
  weatherTimer = 0;
  lightning = 0;
  rain: THREE.Points;
  private rainPositions: Float32Array;
  private rainCount: number;
  fog: THREE.FogExp2;
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  sky: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;
  scene: THREE.Scene;

  constructor(scene: THREE.Scene, particleScale: number) {
    this.scene = scene;
    this.rainCount = Math.floor(1800 * particleScale);
    this.rainPositions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 180;
      this.rainPositions[i * 3 + 1] = Math.random() * 50;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 180;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xa8c4dc,
      size: 0.08,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.rain = new THREE.Points(geo, mat);
    scene.add(this.rain);

    this.fog = new THREE.FogExp2(0x0b1018, 0.012);
    scene.fog = this.fog;

    this.hemi = new THREE.HemisphereLight(0x9eb6d4, 0x2a2418, 0.85);
    scene.add(this.hemi);
    const ambient = new THREE.AmbientLight(0x6d7c90, 0.28);
    scene.add(ambient);

    this.sun = new THREE.DirectionalLight(0xffe2b0, 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 180;
    this.sun.shadow.camera.left = -70;
    this.sun.shadow.camera.right = 70;
    this.sun.shadow.camera.top = 70;
    this.sun.shadow.camera.bottom = -70;
    this.sun.shadow.bias = -0.00025;
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.fill = new THREE.DirectionalLight(0x6f8fb8, 0.35);
    this.fill.position.set(-30, 20, 10);
    scene.add(this.fill);

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x0b1220) },
        bottomColor: { value: new THREE.Color(0x1a140e) },
        sunDir: { value: new THREE.Vector3(0.3, 0.4, 0.2) },
        sunColor: { value: new THREE.Color(0xffc27a) },
      },
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = normalize(w.xyz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        varying vec3 vWorld;
        void main() {
          float h = clamp(vWorld.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(bottomColor, topColor, pow(h, 0.85));
          float sun = pow(max(dot(normalize(vWorld), normalize(sunDir)), 0.0), 180.0);
          col += sunColor * sun * 1.8;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), this.skyMat);
    scene.add(this.sky);
  }

  setShadowSize(size: number): void {
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  setWeather(kind: WeatherKind): void {
    this.kind = kind;
  }

  timeName(): string {
    const t = this.timeOfDay;
    if (t < 0.22 || t > 0.92) return 'Night';
    if (t < 0.32) return 'Dawn';
    if (t < 0.68) return 'Day';
    if (t < 0.8) return 'Golden Hour';
    return 'Night';
  }

  update(dt: number, focus: THREE.Vector3, rainEnabled: boolean, onThunder?: () => void): void {
    if (this.cycleEnabled) {
      this.timeOfDay = (this.timeOfDay + dt * 0.0045) % 1;
    }
    this.weatherTimer += dt;
    if (this.weatherTimer > 55) {
      this.weatherTimer = 0;
      const order: WeatherKind[] = ['clear', 'rain', 'storm', 'fog'];
      this.kind = order[(order.indexOf(this.kind) + 1) % order.length];
    }

    const t = this.timeOfDay;
    const sunAngle = t * Math.PI * 2 - Math.PI * 0.5;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle);
    this.sun.position.set(focus.x + sunX * 80, Math.max(8, sunY * 90), focus.z + 30);
    this.sun.target.position.copy(focus);

    const night = sunY < 0.05;
    const golden = sunY > 0.05 && sunY < 0.28;
    const dayColor = golden ? 0xffc27a : night ? 0x8aa0c8 : 0xfff1d2;
    this.sun.color.setHex(dayColor);
    this.sun.intensity = night ? 0.55 : golden ? 1.7 : 2.4;
    this.hemi.intensity = night ? 0.62 : 0.7;
    this.hemi.color.setHex(night ? 0x8aa0c4 : 0xb9cce0);

    const top = night ? 0x070b14 : golden ? 0x2a1a28 : 0x4d7fb0;
    const bot = night ? 0x14100c : golden ? 0xc47a3a : 0xc9d6e4;
    (this.skyMat.uniforms.topColor.value as THREE.Color).setHex(top);
    (this.skyMat.uniforms.bottomColor.value as THREE.Color).setHex(bot);
    (this.skyMat.uniforms.sunDir.value as THREE.Vector3).set(sunX, Math.max(0.05, sunY), 0.25);
    (this.skyMat.uniforms.sunColor.value as THREE.Color).setHex(golden || night ? 0xffb060 : 0xfff2cc);

    const raining = rainEnabled && (this.kind === 'rain' || this.kind === 'storm');
    this.rain.visible = raining;
    if (raining) {
      const speed = this.kind === 'storm' ? 38 : 26;
      for (let i = 0; i < this.rainCount; i++) {
        this.rainPositions[i * 3 + 1] -= speed * dt;
        this.rainPositions[i * 3] += dt * 4;
        if (this.rainPositions[i * 3 + 1] < 0) {
          this.rainPositions[i * 3] = focus.x + (Math.random() - 0.5) * 160;
          this.rainPositions[i * 3 + 1] = 28 + Math.random() * 24;
          this.rainPositions[i * 3 + 2] = focus.z + (Math.random() - 0.5) * 160;
        }
      }
      (this.rain.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
    }

    if (this.kind === 'storm' && Math.random() < dt * 0.18) {
      this.lightning = 1;
      onThunder?.();
    }
    this.lightning = Math.max(0, this.lightning - dt * 3.5);
    if (this.lightning > 0) this.sun.intensity += this.lightning * 4;

    if (this.kind === 'fog') this.fog.density = night ? 0.028 : 0.02;
    else if (this.kind === 'storm') this.fog.density = 0.016;
    else if (this.kind === 'rain') this.fog.density = 0.012;
    else this.fog.density = night ? 0.007 : 0.005;
    this.fog.color.setHex(night ? 0x0b1018 : golden ? 0x3a2a22 : 0x8aa0b4);
    this.scene.background = this.fog.color;
  }
}
