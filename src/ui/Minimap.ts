import { LANDMARKS, MAP_BOUNDS, RIVER_HALF, RIVER_X, districtName } from '../world/layout';

export interface MinimapActor {
  x: number;
  z: number;
  yaw: number;
}

export interface MinimapObjective {
  x: number;
  z: number;
  label: string;
}

export class Minimap {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  zoneEl: HTMLElement;
  warnEl: HTMLElement;

  constructor(root: HTMLElement) {
    this.canvas = root.querySelector('#minimap') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.zoneEl = root.querySelector('#hud-zone') as HTMLElement;
    this.warnEl = root.querySelector('#hud-bounds') as HTMLElement;
  }

  draw(
    player: MinimapActor,
    districtY: number,
    objectives: MinimapObjective[],
    warning: boolean,
  ): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(10,14,20,0.94)';
    ctx.fillRect(0, 0, w, h);
    const pad = 10;
    const spanX = MAP_BOUNDS.maxX - MAP_BOUNDS.minX;
    const spanZ = MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ;
    const sx = (x: number) => pad + ((x - MAP_BOUNDS.minX) / spanX) * (w - pad * 2);
    const sz = (z: number) => pad + ((MAP_BOUNDS.maxZ - z) / spanZ) * (h - pad * 2);

    ctx.fillStyle = '#2a6d80';
    ctx.fillRect(sx(RIVER_X - RIVER_HALF), pad, sx(RIVER_X + RIVER_HALF) - sx(RIVER_X - RIVER_HALF), h - pad * 2);

    ctx.strokeStyle = 'rgba(232,214,150,0.7)';
    ctx.lineWidth = 1.4;
    for (const z of [-96, -52, 0, 52, 96]) {
      ctx.beginPath();
      ctx.moveTo(pad, sz(z));
      ctx.lineTo(w - pad, sz(z));
      ctx.stroke();
    }
    for (const x of [-120, -88, -32, 0, 34, 98, 128]) {
      ctx.beginPath();
      ctx.moveTo(sx(x), pad);
      ctx.lineTo(sx(x), h - pad);
      ctx.stroke();
    }

    ctx.fillStyle = '#d4af37';
    for (const mark of LANDMARKS) {
      ctx.beginPath();
      ctx.arc(sx(mark.x), sz(mark.z), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#4ec4ff';
    for (const obj of objectives) {
      ctx.fillRect(sx(obj.x) - 2.5, sz(obj.z) - 2.5, 5, 5);
    }

    const px = sx(player.x);
    const pz = sz(player.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-player.yaw);
    ctx.fillStyle = '#f3d77a';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(243,215,122,0.7)';
    ctx.strokeRect(1, 1, w - 2, h - 2);

    this.zoneEl.textContent = districtName(player.x, player.z, districtY);
    this.warnEl.classList.toggle('hidden', !warning);
  }
}
