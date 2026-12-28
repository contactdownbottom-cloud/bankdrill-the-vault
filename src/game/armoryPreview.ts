import * as THREE from 'three';
import { animateHumanoid, attachWeapon, createHumanoid, createWeaponMesh, type HumanoidRig } from '../characters/Humanoid';
import type { AnimState, CharacterId, SaveData } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';

export class ArmoryPreview {
  open = false;
  action: AnimState = 'idle';
  time = 0;
  rig: HumanoidRig | null = null;
  renderer: THREE.WebGLRenderer | null = null;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);

  setOpen(open: boolean, root: HTMLElement, save: SaveData, mats: MaterialLibrary): void {
    this.open = open;
    const canvas = root.querySelector('#armory-action-canvas') as HTMLCanvasElement | null;
    canvas?.classList.toggle('hidden', !open);
    if (!open) return;
    this.action = 'idle';
    this.ensure(root);
    this.rebuild(save, mats);
  }

  ensure(root: HTMLElement): void {
    const canvas = root.querySelector('#armory-action-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    if (!this.renderer) {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.scene.background = new THREE.Color(0x0b0d12);
      const hemi = new THREE.HemisphereLight(0xdde6f4, 0x2a2418, 1.45);
      const key = new THREE.DirectionalLight(0xffe2b8, 2.1);
      key.position.set(2.2, 3.4, 2.8);
      const fill = new THREE.DirectionalLight(0x8aa4c8, 0.85);
      fill.position.set(-2.4, 1.6, 1.2);
      const rim = new THREE.DirectionalLight(0xffffff, 0.55);
      rim.position.set(0, 2.2, -2.4);
      this.scene.add(hemi, key, fill, rim);
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(1.35, 32),
        new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.92, metalness: 0.04 }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.001;
      this.scene.add(floor);
      this.camera.position.set(0.55, 1.14, 4.05);
      this.camera.lookAt(0, 0.94, 0);
    }
    const width = Math.max(280, canvas.clientWidth || 420);
    const height = Math.max(240, canvas.clientHeight || 300);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  rebuild(save: SaveData, mats: MaterialLibrary): void {
    if (this.rig) {
      this.scene.remove(this.rig.root);
      this.rig = null;
    }
    const id: CharacterId = save.selectedCharacter;
    const rig = createHumanoid(id, mats, { maskOn: save.loadouts[id].maskOn });
    attachWeapon(rig, createWeaponMesh(save.loadouts[id].primary, mats));
    rig.root.rotation.y = 0;
    this.scene.add(rig.root);
    this.rig = rig;
  }

  update(dt: number, root: HTMLElement, save: SaveData, mats: MaterialLibrary): void {
    const armory = root.querySelector('#screen-armory');
    if (!this.open || !armory || armory.classList.contains('hidden')) return;
    this.ensure(root);
    if (!this.rig || this.rig.root.userData.kind !== save.selectedCharacter) this.rebuild(save, mats);
    if (!this.rig || !this.renderer) return;
    this.time += dt;
    animateHumanoid(this.rig, this.action, this.time, 0, -0.08);
    this.rig.root.rotation.y = 0;
    if (this.action === 'downed') {
      this.camera.position.set(2.35, 1.42, 1.55);
      this.camera.lookAt(0, 0.32, 0);
    } else if (this.action === 'mantle' || this.action === 'climb') {
      this.camera.position.set(0.28, 1.28, 4.2);
      this.camera.lookAt(0, 1.08, 0);
    } else {
      this.camera.position.set(0.22, 1.16, 3.85);
      this.camera.lookAt(0, 0.96, 0);
    }
    this.renderer.render(this.scene, this.camera);
  }
}
