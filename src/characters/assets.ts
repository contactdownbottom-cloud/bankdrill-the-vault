import type { CharacterId, FreeRoamCharacterId, WeaponId } from '../core/types';
import type { IntruderId } from '../missions/mission01/types';

export const CHARACTER_ASSETS: Record<
  CharacterId,
  {
    name: string;
    fullPng: string;
    fullWebp: string;
    portraitPng: string;
    portraitWebp: string;
    apose: string;
    combat: string;
    actions: string;
    actionsAlt: string;
    locomotion: string;
  }
> = {
  guardOne: {
    name: 'Guard One',
    fullPng: './assets/characters/guard-one-full.png',
    fullWebp: './assets/characters/guard-one-full.webp',
    portraitPng: './assets/characters/guard-one-portrait.png',
    portraitWebp: './assets/characters/guard-one-portrait.webp',
    apose: './assets/characters/guard-one-apose.webp',
    combat: './assets/characters/guard-one-combat.webp',
    actions: './assets/characters/guard-one-actions.webp',
    actionsAlt: './assets/characters/guard-one-actions-v2.webp',
    locomotion: './assets/characters/guard-one-locomotion.webp',
  },
  guardTwo: {
    name: 'Guard Two',
    fullPng: './assets/characters/guard-two-full.png',
    fullWebp: './assets/characters/guard-two-full.webp',
    portraitPng: './assets/characters/guard-two-portrait.png',
    portraitWebp: './assets/characters/guard-two-portrait.webp',
    apose: './assets/characters/guard-two-apose.webp',
    combat: './assets/characters/guard-two-combat.webp',
    actions: './assets/characters/guard-two-actions.webp',
    actionsAlt: './assets/characters/guard-two-actions-v1.webp',
    locomotion: './assets/characters/guard-two-locomotion.webp',
  },
};

export const FREE_ROAM_CAST: {
  id: FreeRoamCharacterId;
  name: string;
  role: string;
  full: string;
  portrait: string;
}[] = [
  { id: 'guardOne', name: 'Guard One', role: 'Campaign operative', full: './assets/characters/guard-one-full.png', portrait: './assets/characters/guard-one-portrait.png' },
  { id: 'guardTwo', name: 'Guard Two', role: 'Campaign operative', full: './assets/characters/guard-two-full.png', portrait: './assets/characters/guard-two-portrait.png' },
  { id: 'breacher', name: 'Breacher', role: 'Entry Specialist', full: './assets/characters/breacher-full.png', portrait: './assets/characters/breacher.png' },
  { id: 'hacker', name: 'Hacker', role: 'Systems Intrusion', full: './assets/characters/hacker-full.png', portrait: './assets/characters/hacker.png' },
  { id: 'enforcer', name: 'Enforcer', role: 'Heavy Gunner', full: './assets/characters/enforcer-full.png', portrait: './assets/characters/enforcer.png' },
  { id: 'scout', name: 'Scout', role: 'Recon Specialist', full: './assets/characters/scout-full.png', portrait: './assets/characters/scout.png' },
  { id: 'civilianMan', name: 'Male Banker', role: 'Civilian NPC', full: './assets/characters/civilian-man-full.png', portrait: './assets/characters/civilian-man.png' },
  { id: 'civilianWoman', name: 'Female VIP Client', role: 'Civilian NPC', full: './assets/characters/civilian-woman-full.png', portrait: './assets/characters/civilian-woman.png' },
];

type AnimStateId = 'mantle' | 'climb' | 'peek' | 'reload' | 'melee' | 'rescue' | 'interact' | 'downed' | 'revive' | 'hack';

export const ACTION_PREVIEWS: { id: AnimStateId; label: string; sheet: 'combat' | 'actions' | 'actionsAlt' | 'locomotion'; hint: string }[] = [
  { id: 'mantle', label: 'Vault / Mantle', sheet: 'actionsAlt', hint: 'Jump beside low cover to vault or mantle.' },
  { id: 'climb', label: 'Climb', sheet: 'actionsAlt', hint: 'Jump into a taller barrier to climb.' },
  { id: 'peek', label: 'Cover Peek', sheet: 'combat', hint: 'Crouch, aim, and hug cover to peek.' },
  { id: 'reload', label: 'Reload', sheet: 'combat', hint: 'Press reload to swap magazines.' },
  { id: 'melee', label: 'Melee Takedown', sheet: 'combat', hint: 'Press melee for a close-range takedown.' },
  { id: 'rescue', label: 'Civilian Rescue', sheet: 'actionsAlt', hint: 'Interact with a civilian to escort them out.' },
  { id: 'interact', label: 'Interact', sheet: 'actions', hint: 'Use doors, bags, vehicles, and world objects.' },
  { id: 'downed', label: 'Downed', sheet: 'combat', hint: 'A downed operative stays on the ground until revived.' },
  { id: 'revive', label: 'Revive', sheet: 'actions', hint: 'Stand over a downed partner to revive them.' },
  { id: 'hack', label: 'Terminal Secure', sheet: 'actionsAlt', hint: 'Interact with security or vault terminals to secure them.' },
];

export const WEAPON_ASSETS: Partial<Record<WeaponId, { src: string; label: string }>> = {
  pistol: { src: './assets/weapons/guard-one-black-pistol.png', label: 'Guard One black tactical pistol' },
  marksman: { src: './assets/weapons/guard-one-tactical-rifle.png', label: 'Guard One tactical rifle' },
  goldAK: { src: './assets/weapons/guard-two-gold-ak47.png', label: 'Guard Two gold AK-47' },
};

export const INTRUDER_PORTRAITS: Record<IntruderId, string> = {
  scout: './assets/characters/scout.png',
  breacher: './assets/characters/breacher.png',
  hacker: './assets/characters/hacker.png',
  enforcer: './assets/characters/enforcer.png',
};

export const INTRUDER_FULL: Record<IntruderId, string> = {
  scout: './assets/characters/scout-full.png',
  breacher: './assets/characters/breacher-full.png',
  hacker: './assets/characters/hacker-full.png',
  enforcer: './assets/characters/enforcer-full.png',
};

export const CIVILIAN_PORTRAITS = {
  man: './assets/characters/civilian-man.png',
  woman: './assets/characters/civilian-woman.png',
  manFull: './assets/characters/civilian-man-full.png',
  womanFull: './assets/characters/civilian-woman-full.png',
  lineup: './assets/characters/civilian-npcs-apose.png',
} as const;

export const CIVILIAN_CAST: { id: string; name: string; portrait: string; full: string }[] = [
  { id: 'civ-a', name: 'Teller Ruiz', portrait: CIVILIAN_PORTRAITS.woman, full: CIVILIAN_PORTRAITS.womanFull },
  { id: 'civ-b', name: 'Analyst Cho', portrait: CIVILIAN_PORTRAITS.man, full: CIVILIAN_PORTRAITS.manFull },
  { id: 'civ-c', name: 'Clerk Bennett', portrait: CIVILIAN_PORTRAITS.woman, full: CIVILIAN_PORTRAITS.womanFull },
  { id: 'civ-d', name: 'Guard Desk Hale', portrait: CIVILIAN_PORTRAITS.man, full: CIVILIAN_PORTRAITS.manFull },
];

export function characterPicture(
  id: CharacterId,
  kind: 'full' | 'portrait',
  className: string,
): string {
  const asset = CHARACTER_ASSETS[id];
  const webp = kind === 'full' ? asset.fullWebp : asset.portraitWebp;
  const png = kind === 'full' ? asset.fullPng : asset.portraitPng;
  return `<picture class="${className}">
    <source srcset="${webp}" type="image/webp" />
    <img src="${png}" alt="${asset.name}" />
  </picture>`;
}

export function weaponImage(id: WeaponId, className: string): string {
  const asset = WEAPON_ASSETS[id];
  if (!asset) return '';
  return `<img class="${className}" src="${asset.src}" alt="${asset.label}" />`;
}

export function playableAsset(id: FreeRoamCharacterId): { name: string; full: string; portrait: string; role: string } {
  return FREE_ROAM_CAST.find((c) => c.id === id) ?? FREE_ROAM_CAST[0];
}

export function playablePicture(id: FreeRoamCharacterId, kind: 'full' | 'portrait', className: string): string {
  const asset = playableAsset(id);
  const src = kind === 'full' ? asset.full : asset.portrait;
  return `<img class="${className}" src="${src}" alt="${asset.name}" />`;
}

export function civilianKindFor(id: string): 'civilianMan' | 'civilianWoman' {
  return id === 'civ-a' || id === 'civ-c' ? 'civilianWoman' : 'civilianMan';
}

export function civilianPortraitFor(idOrName: string): string {
  const found = CIVILIAN_CAST.find((c) => c.id === idOrName || c.name === idOrName);
  return found?.portrait ?? CIVILIAN_PORTRAITS.man;
}
