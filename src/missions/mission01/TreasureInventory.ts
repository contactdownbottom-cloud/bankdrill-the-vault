import * as THREE from 'three';
import type { MaterialLibrary } from '../../gfx/Materials';
import type { IntruderId, TreasureItem } from './types';

const STASHES: { id: string; label: string; kind: 'gold' | 'cash'; x: number; y: number; z: number }[] = [
  { id: 'stash-lobby-gold', label: 'Lobby gold case', kind: 'gold', x: -4.2, y: 0, z: -40 },
  { id: 'stash-lobby-cash', label: 'Lobby cash bag', kind: 'cash', x: 4.4, y: 0, z: -44 },
  { id: 'stash-vault-gold', label: 'Vault gold pallet', kind: 'gold', x: -8, y: -10, z: -62 },
  { id: 'stash-vault-cash', label: 'Vault cash pallet', kind: 'cash', x: 8, y: -10, z: -66 },
];

export class TreasureInventory {
  items: TreasureItem[] = [];
  recovered = 0;
  readonly total = 8;
  private group = new THREE.Group();
  private mats: MaterialLibrary;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene, mats: MaterialLibrary) {
    this.scene = scene;
    this.mats = mats;
    this.group.name = 'mission01-treasure';
    this.scene.add(this.group);
  }

  reset(): void {
    this.clear();
    this.recovered = 0;
    for (const stash of STASHES) {
      this.spawnItem(stash.id, stash.label, stash.kind, new THREE.Vector3(stash.x, stash.y, stash.z), null, true);
    }
  }

  attachToIntruder(id: IntruderId, name: string, pos: THREE.Vector3): void {
    this.spawnItem(`carry-${id}`, `${name}'s stolen haul`, id === 'hacker' || id === 'enforcer' ? 'cash' : 'gold', pos.clone(), id, false);
  }

  dropFrom(id: IntruderId, pos: THREE.Vector3): void {
    const item = this.items.find((t) => t.carrier === id && !t.recovered);
    if (!item) return;
    item.carrier = null;
    item.dropped = true;
    item.pos.set(pos.x + 0.6, pos.y, pos.z + 0.4);
    item.mesh.visible = true;
    item.mesh.position.copy(item.pos);
    item.mesh.position.y += 0.2;
  }

  followCarrier(id: IntruderId, pos: THREE.Vector3): void {
    const item = this.items.find((t) => t.carrier === id && !t.recovered);
    if (!item) return;
    item.pos.copy(pos);
    item.mesh.visible = false;
  }

  nearest(from: THREE.Vector3, radius: number): TreasureItem | null {
    let best: TreasureItem | null = null;
    let bestD = radius;
    for (const item of this.items) {
      if (item.recovered || item.carrier) continue;
      const d = Math.hypot(from.x - item.pos.x, from.z - item.pos.z) + Math.abs(from.y - item.pos.y) * 0.5;
      if (d < bestD) {
        best = item;
        bestD = d;
      }
    }
    return best;
  }

  collect(item: TreasureItem): boolean {
    if (item.recovered || item.carrier) return false;
    item.recovered = true;
    item.mesh.visible = false;
    this.recovered += 1;
    return true;
  }

  get allRecovered(): boolean {
    return this.recovered >= this.total;
  }

  clear(): void {
    for (const item of this.items) this.group.remove(item.mesh);
    this.items = [];
  }

  dispose(): void {
    this.clear();
    this.scene.remove(this.group);
  }

  private spawnItem(
    id: string,
    label: string,
    kind: 'gold' | 'cash',
    pos: THREE.Vector3,
    carrier: IntruderId | null,
    visible: boolean,
  ): void {
    const mesh = new THREE.Group();
    const source = kind === 'gold' ? this.mats.gold : this.mats.cash;
    const glowMat = source.clone();
    glowMat.emissive = new THREE.Color(kind === 'gold' ? 0xf3d77a : 0x9ad48a);
    glowMat.emissiveIntensity = 0.55;
    const body = new THREE.Mesh(
      kind === 'gold' ? new THREE.BoxGeometry(0.55, 0.22, 0.32) : new THREE.BoxGeometry(0.48, 0.2, 0.3),
      glowMat,
    );
    body.castShadow = false;
    mesh.add(body);
    mesh.position.copy(pos);
    mesh.position.y += 0.22;
    mesh.visible = visible;
    this.group.add(mesh);
    this.items.push({
      id,
      label,
      kind,
      pos: pos.clone(),
      mesh,
      recovered: false,
      dropped: visible,
      carrier,
    });
  }
}
