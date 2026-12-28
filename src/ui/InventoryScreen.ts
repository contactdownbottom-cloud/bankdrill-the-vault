import { CHARACTER_ASSETS, characterPicture } from '../characters/assets';
import {
  UPGRADES,
  buyUpgrade,
  canBuyUpgrade,
  maxArmor,
  maxHealth,
  upgradeCost,
  upgradeLevel,
  weaponSummary,
  type UpgradeId,
} from '../core/Progression';
import { WEAPON_ORDER, WEAPONS, type CharacterId, type SaveData, type WeaponId } from '../core/types';
import { escapeHtml } from './escapeHtml';

export interface InventoryHandlers {
  onChange: () => void;
  onSelectCharacter: (id: CharacterId) => void;
}

export class InventoryScreen {
  private root: HTMLElement;
  private save: SaveData;
  private handlers: InventoryHandlers;

  constructor(root: HTMLElement, save: SaveData, handlers: InventoryHandlers) {
    this.root = root;
    this.save = save;
    this.handlers = handlers;
  }

  render(): void {
    const host = this.root.querySelector('#inventory-body');
    if (!host) return;
    const id = this.save.selectedCharacter;
    const load = this.save.loadouts[id];
    host.innerHTML = `
      <div class="inventory-layout">
        <div class="inventory-hero">
          ${characterPicture(id, 'full', 'armory-full')}
          <div class="armory-copy">
            ${characterPicture(id, 'portrait', 'armory-portrait')}
            <h3>${escapeHtml(CHARACTER_ASSETS[id].name)}</h3>
            <p class="muted">Currency $${escapeHtml(this.save.currency)} · Health ${escapeHtml(maxHealth(this.save))} · Armor ${escapeHtml(maxArmor(this.save))}</p>
            <div class="row">
              <button class="menu-btn ${id === 'guardOne' ? 'active' : ''}" data-inv-char="guardOne">Guard One</button>
              <button class="menu-btn ${id === 'guardTwo' ? 'active' : ''}" data-inv-char="guardTwo">Guard Two</button>
            </div>
          </div>
        </div>
        <div class="inventory-columns">
          <section>
            <div class="brand">Loadout</div>
            <div class="settings-grid" id="inventory-loadout">
              <label>Primary</label>
              <select id="inv-primary">${WEAPON_ORDER.map((w) => `<option value="${escapeHtml(w)}" ${load.primary === w ? 'selected' : ''}>${escapeHtml(WEAPONS[w].name)}</option>`).join('')}</select>
              <label>Secondary</label>
              <select id="inv-secondary">${WEAPON_ORDER.map((w) => `<option value="${escapeHtml(w)}" ${load.secondary === w ? 'selected' : ''}>${escapeHtml(WEAPONS[w].name)}</option>`).join('')}</select>
              <label>Balaclava</label>
              <input id="inv-mask" type="checkbox" ${load.maskOn ? 'checked' : ''} />
            </div>
            <ul class="inventory-weapons">
              ${WEAPON_ORDER.map((w) => `<li>${escapeHtml(weaponSummary(w))}</li>`).join('')}
            </ul>
          </section>
          <section>
            <div class="brand">Field Upgrades</div>
            <div class="upgrade-list">
              ${UPGRADES.map((u) => {
                const level = upgradeLevel(this.save, u.id);
                const maxed = level >= u.maxLevel;
                const cost = upgradeCost(this.save, u.id);
                const afford = canBuyUpgrade(this.save, u.id);
                return `<div class="upgrade-card">
                  <div>
                    <div class="stat-value">${escapeHtml(u.name)}</div>
                    <p class="muted">${escapeHtml(u.description)} Rank ${escapeHtml(level)} / ${escapeHtml(u.maxLevel)}</p>
                  </div>
                  <button class="menu-btn" data-upgrade="${escapeHtml(u.id)}" ${maxed || !afford ? 'disabled' : ''}>${maxed ? 'MAX' : `Buy $${escapeHtml(cost)}`}</button>
                </div>`;
              }).join('')}
            </div>
          </section>
        </div>
      </div>
    `;
    host.querySelectorAll('[data-inv-char]').forEach((el) => {
      el.addEventListener('click', () => {
        this.handlers.onSelectCharacter((el as HTMLElement).dataset.invChar as CharacterId);
        this.render();
      });
    });
    const apply = () => {
      load.primary = (host.querySelector('#inv-primary') as HTMLSelectElement).value as WeaponId;
      load.secondary = (host.querySelector('#inv-secondary') as HTMLSelectElement).value as WeaponId;
      load.maskOn = (host.querySelector('#inv-mask') as HTMLInputElement).checked;
      this.handlers.onChange();
    };
    host.querySelectorAll('#inventory-loadout select, #inventory-loadout input').forEach((el) => el.addEventListener('change', apply));
    host.querySelectorAll('[data-upgrade]').forEach((el) => {
      el.addEventListener('click', () => {
        const upgrade = (el as HTMLElement).dataset.upgrade as UpgradeId;
        if (buyUpgrade(this.save, upgrade)) {
          this.handlers.onChange();
          this.render();
        }
      });
    });
  }
}
