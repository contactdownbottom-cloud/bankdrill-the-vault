import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface LightingRig {
  playerFill: THREE.PointLight;
  playerRim: THREE.PointLight;
  partnerFill: THREE.PointLight;
  partnerRim: THREE.PointLight;
  interiorBoost: THREE.HemisphereLight;
}

export function buildImageBasedLighting(
  renderer: THREE.WebGLRenderer,
  pmrem: THREE.PMREMGenerator,
): THREE.Texture {
  const room = new RoomEnvironment();
  const envScene = new THREE.Scene();
  envScene.add(room);
  const sky = new THREE.HemisphereLight(0xd7ecff, 0x8a7a58, 1.35);
  envScene.add(sky);
  const sun = new THREE.DirectionalLight(0xfff1d2, 2.4);
  sun.position.set(6, 10, 4);
  envScene.add(sun);
  const rt = pmrem.fromScene(envScene, 0.02);
  room.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    }
  });
  void renderer;
  return rt.texture;
}

export function createLightingRig(scene: THREE.Scene): LightingRig {
  const playerFill = new THREE.PointLight(0xfff3dc, 3.4, 9.5, 1.6);
  const playerRim = new THREE.PointLight(0xd7e8ff, 2.2, 8.2, 1.7);
  const partnerFill = new THREE.PointLight(0xfff0d4, 2.6, 8.4, 1.6);
  const partnerRim = new THREE.PointLight(0xcfe0ff, 1.7, 7.4, 1.7);
  const interiorBoost = new THREE.HemisphereLight(0xfff1d6, 0x6a5a40, 0.35);
  for (const light of [playerFill, playerRim, partnerFill, partnerRim]) {
    light.userData.lightRole = 'character';
    light.userData.baseIntensity = light.intensity;
  }
  scene.add(playerFill, playerRim, partnerFill, partnerRim, interiorBoost);
  return { playerFill, playerRim, partnerFill, partnerRim, interiorBoost };
}

export function updateCharacterLights(
  rig: LightingRig,
  player: THREE.Vector3 | null,
  partner: THREE.Vector3 | null,
  cameraYaw: number,
  night: boolean,
  indoors: boolean,
): void {
  const fillI = indoors ? 4.2 : night ? 3.6 : 2.4;
  const rimI = indoors ? 2.6 : night ? 2.4 : 1.5;
  rig.playerFill.intensity = player ? fillI : 0;
  rig.playerRim.intensity = player ? rimI : 0;
  rig.partnerFill.intensity = partner ? fillI * 0.82 : 0;
  rig.partnerRim.intensity = partner ? rimI * 0.82 : 0;
  rig.interiorBoost.intensity = indoors ? 0.72 : night ? 0.28 : 0.12;

  if (player) {
    rig.playerFill.position.set(
      player.x + Math.sin(cameraYaw) * 0.7,
      player.y + 2.35,
      player.z + Math.cos(cameraYaw) * 0.7,
    );
    rig.playerRim.position.set(
      player.x - Math.sin(cameraYaw) * 1.15,
      player.y + 1.85,
      player.z - Math.cos(cameraYaw) * 1.15,
    );
  }
  if (partner) {
    rig.partnerFill.position.set(partner.x, partner.y + 2.25, partner.z + 0.45);
    rig.partnerRim.position.set(partner.x + 0.8, partner.y + 1.8, partner.z - 0.7);
  }
}

export function applySceneExposure(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  night: boolean,
  indoors: boolean,
): void {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = night ? 1.08 : indoors ? 1.28 : 1.34;
  scene.environmentIntensity = night ? 0.62 : indoors ? 0.95 : 1.12;
}

export function makeCharacterReadable(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const source = obj.material;
    const list = Array.isArray(source) ? source : [source];
    const next = list.map((mat) => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return mat;
      const cloned = mat.clone();
      cloned.metalness = Math.min(cloned.metalness, 0.35);
      cloned.roughness = Math.max(cloned.roughness, 0.45);
      cloned.envMapIntensity = Math.max(cloned.envMapIntensity ?? 1, 1.15);
      const hsl = { h: 0, s: 0, l: 0 };
      cloned.color.getHSL(hsl);
      if (hsl.l < 0.14) cloned.color.offsetHSL(0, 0, 0.1);
      cloned.needsUpdate = true;
      return cloned;
    });
    obj.material = Array.isArray(source) ? next : next[0];
  });
}
