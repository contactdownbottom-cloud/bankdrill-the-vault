import type { CharacterId } from '../core/types';

export const CHARACTER_ASSETS: Record<
  CharacterId,
  { name: string; fullPng: string; fullWebp: string; portraitPng: string; portraitWebp: string }
> = {
  guardOne: {
    name: 'Guard One',
    fullPng: './assets/characters/guard-one-full.png',
    fullWebp: './assets/characters/guard-one-full.webp',
    portraitPng: './assets/characters/guard-one-portrait.png',
    portraitWebp: './assets/characters/guard-one-portrait.webp',
  },
  guardTwo: {
    name: 'Guard Two',
    fullPng: './assets/characters/guard-two-full.png',
    fullWebp: './assets/characters/guard-two-full.webp',
    portraitPng: './assets/characters/guard-two-portrait.png',
    portraitWebp: './assets/characters/guard-two-portrait.webp',
  },
};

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
