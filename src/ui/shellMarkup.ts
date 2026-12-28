import { characterPicture } from '../characters/assets';

export function shellMarkup(): string {
  return `
      <div class="screen" id="screen-title">
        <div class="panel title-panel">
          <div class="title-layout">
            <div>
              <div class="brand">Rochester, NY · Headquarters Defense</div>
              <h1>BANKDRILL</h1>
              <h2>THE VAULT</h2>
              <p class="sub">Third-person urban action across downtown Rochester and the underground vault complex.</p>
              <div class="progress-strip" id="title-progress"></div>
              <div class="menu-col">
                <button class="menu-btn" data-act="continue">Continue Campaign</button>
                <button class="menu-btn" data-act="new">New Campaign</button>
                <button class="menu-btn" data-act="coop">Local 2-Player Co-op</button>
                <button class="menu-btn" data-act="roam">Free Roam Headquarters</button>
                <button class="menu-btn" data-act="progress">Campaign Progress</button>
                <button class="menu-btn" data-act="inventory">Inventory & Loadout</button>
                <button class="menu-btn" data-act="settings">Settings</button>
                <button class="menu-btn" data-act="camera-settings">Camera Settings</button>
              </div>
            </div>
            <div class="title-heroes">
              ${characterPicture('guardOne', 'full', 'title-hero')}
              ${characterPicture('guardTwo', 'full', 'title-hero')}
            </div>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-roam-select">
        <div class="panel">
          <div class="brand">Free Roam Headquarters</div>
          <h2>Select Any Imported Character</h2>
          <p class="sub">Guard One and Guard Two remain the campaign protagonists. Free Roam also lets you preview and play the four Mission 01 intruders and the civilian NPCs.</p>
          <div class="roam-grid" id="roam-grid"></div>
          <div class="row" style="margin-top:16px">
            <button class="menu-btn" data-act="roam-start">Enter Free Roam</button>
            <button class="menu-btn" data-act="roam-back">Back</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-character">
        <div class="panel">
          <div class="brand">Select Operative</div>
          <h2>Playable Guards</h2>
          <p class="sub">Choose Guard One or Guard Two. Loadout, mask, and upgrades carry into every mission.</p>
          <div class="row">
            <div class="card selected" data-char="guardOne">
              <div class="card-art">${characterPicture('guardOne', 'full', 'card-hero')}</div>
              <h3>Guard One</h3>
              <p class="muted">Athletic operative. Precision Focus and Tactical Dash. Optional balaclava. Pistol and SMG specialist.</p>
              <div class="char-stats">Health 100 · Mobility high · Ability Precision Focus</div>
            </div>
            <div class="card" data-char="guardTwo">
              <div class="card-art">${characterPicture('guardTwo', 'full', 'card-hero')}</div>
              <h3>Guard Two</h3>
              <p class="muted">Heavy armored operative. Ballistic Shield Overdrive and Heavy Suppression. Signature gold AK-47.</p>
              <div class="char-stats">Armor high · Suppression · Ability Shield Overdrive</div>
            </div>
          </div>
          <div class="row" style="margin-top:16px">
            <button class="menu-btn" data-act="to-armory">Armory / Loadout</button>
            <button class="menu-btn" data-act="inventory">Inventory</button>
            <button class="menu-btn" data-act="to-briefing">Mission Select</button>
            <button class="menu-btn" data-act="char-back">Back</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-armory">
        <div class="panel">
          <div class="brand">Armory</div>
          <h2>Loadout & Appearance</h2>
          <div class="armory-hero" id="armory-hero"></div>
          <div class="weapon-card-grid" id="armory-weapons"></div>
          <div class="settings-grid" id="armory-grid"></div>
          <button class="menu-btn" data-act="toggle-stances">Combat Stances & Action Sheet</button>
          <canvas id="armory-action-canvas" class="armory-action-canvas hidden" width="420" height="300"></canvas>
          <div class="stance-sheet hidden" id="armory-stances"></div>
          <button class="menu-btn" data-act="armory-back">Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-briefing">
        <div class="panel mission-panel">
          <div class="brand">Vault Defense Campaign</div>
          <h2>Mission Select</h2>
          <div class="mission-layout">
            <div class="mission-grid" id="mission-list"></div>
            <div class="mission-brief">
              <div class="stat-label" id="briefing-kicker">Mission 01</div>
              <h3 id="briefing-title">The Headquarters Heist</h3>
              <p class="muted" id="briefing-text"></p>
              <ul class="brief-objectives" id="briefing-objectives"></ul>
              <div class="debrief-grid" id="briefing-stats"></div>
              <button class="menu-btn" data-act="launch-mission">Launch Mission</button>
            </div>
          </div>
          <button class="menu-btn" data-act="brief-back">Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-inventory">
        <div class="panel inventory-panel">
          <div class="brand">BANKDRILL Armory</div>
          <h2>Inventory & Settings Loadout</h2>
          <div id="inventory-body"></div>
          <div class="panel-footer"><button class="menu-btn" data-act="inventory-back">Back</button></div>
        </div>
      </div>
      <div class="screen hidden" id="screen-progress">
        <div class="panel">
          <div class="brand">Campaign Ledger</div>
          <h2>Campaign Progress</h2>
          <div id="progress-body"></div>
          <button class="menu-btn" data-act="progress-back">Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-settings">
        <div class="panel">
          <div class="brand">Systems</div>
          <h2>Settings</h2>
          <div class="settings-grid" id="settings-grid"></div>
          <div id="settings-camera-host"></div>
          <button class="menu-btn" data-act="camera-settings">Open Camera Settings</button>
          <button class="menu-btn" data-act="settings-back">Save & Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-camera-settings">
        <div class="panel">
          <div id="camera-settings-host"></div>
          <button class="menu-btn" data-act="camera-settings-back">Save & Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-pause">
        <div class="panel">
          <h2>Paused</h2>
          <div class="menu-col">
            <button class="menu-btn" data-act="resume">Resume</button>
            <button class="menu-btn" data-act="inventory">Inventory & Loadout</button>
            <button class="menu-btn" data-act="progress">Campaign Progress</button>
            <button class="menu-btn" data-act="quality-performance">Graphics: Performance</button>
            <button class="menu-btn" data-act="quality-balanced">Graphics: Balanced</button>
            <button class="menu-btn" data-act="quality-high">Graphics: High</button>
            <button class="menu-btn" data-act="settings">Settings</button>
            <button class="menu-btn" data-act="camera-settings">Camera Settings</button>
            <button class="menu-btn" data-act="quit">Return to Title</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-complete">
        <div class="panel">
          <div class="brand">Mission Debrief</div>
          <h2>Mission Complete</h2>
          <p class="muted" id="complete-text"></p>
          <div id="debrief-body"></div>
          <div class="row" style="margin-top:16px">
            <button class="menu-btn hidden" id="btn-mission-02" data-act="mission-02">Launch Mission 02</button>
            <button class="menu-btn hidden" id="btn-next-mission" data-act="next-mission">Next Mission</button>
            <button class="menu-btn" data-act="progress">Campaign Progress</button>
            <button class="menu-btn" data-act="quit">Return to HQ / Menu</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-failed">
        <div class="panel">
          <h2>Mission Failed</h2>
          <p class="muted" id="failed-text"></p>
          <div class="row">
            <button class="menu-btn" id="btn-retry-m1" data-act="retry-mission">Retry Mission</button>
            <button class="menu-btn" data-act="quit">Main Menu</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-campaign-complete">
        <div class="panel">
          <div class="brand">Vault Defense Campaign</div>
          <h2>Campaign Complete</h2>
          <p class="muted" id="campaign-complete-text">BANKDRILL Headquarters and the underground vault are secure.</p>
          <div id="campaign-complete-body"></div>
          <div class="row" style="margin-top:16px">
            <button class="menu-btn" data-act="progress">Campaign Progress</button>
            <button class="menu-btn" data-act="quit">Return to Title</button>
          </div>
        </div>
      </div>
      <div class="cinematic hidden" id="cinematic-overlay">
        <div class="letterbox top"></div>
        <div class="letterbox bottom"></div>
        <div class="cine-copy">
          <div class="brand" id="cine-step">Step 1 / 9</div>
          <h2 id="cine-title">Cinematic Intro</h2>
          <p class="sub" id="cine-caption"></p>
        </div>
        <div class="dispatch hidden" id="dispatch-alert">
          <div class="brand">Emergency Dispatch</div>
          <h2>CODE RED — BANKDRILL HQ BREACH IN PROGRESS</h2>
        </div>
        <div class="cine-intruders hidden" id="cine-intruders"></div>
        <div class="cine-civilians hidden" id="cine-civilians"></div>
        <div class="cine-actions interactive">
          <button class="menu-btn" data-act="skip-cut">Skip / Next Cut</button>
          <button class="menu-btn" data-act="skip-all">Skip Intro</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-m1-select">
        <div class="panel">
          <div class="brand">Step 7 / 9 · Character Selection</div>
          <h2>Choose Your Guard</h2>
          <p class="sub">Select Guard One or Guard Two, then drop straight into the headquarters fight.</p>
          <div class="row">
            <div class="card selected" data-m1-char="guardOne">
              <div class="card-art">${characterPicture('guardOne', 'full', 'card-hero')}</div>
              <h3>Guard One</h3>
              <p class="muted">Athletic operative. Precision Focus and Tactical Dash.</p>
            </div>
            <div class="card" data-m1-char="guardTwo">
              <div class="card-art">${characterPicture('guardTwo', 'full', 'card-hero')}</div>
              <h3>Guard Two</h3>
              <p class="muted">Heavy armored operative. Ballistic Shield and gold AK-47.</p>
            </div>
          </div>
          <div class="row" style="margin-top:16px">
            <button class="menu-btn active" data-m1-mode="solo">Single-Player</button>
            <button class="menu-btn" data-m1-mode="coop">2-Player Co-op</button>
          </div>
          <button class="menu-btn" data-act="m1-confirm" style="margin-top:16px">Activate Player Control</button>
        </div>
      </div>
      <div class="hud hidden" id="hud">
        <div class="hud-tl">
          <div class="hud-badges">
            <div class="hud-badge" id="hud-badge-p1">
              ${characterPicture('guardOne', 'portrait', 'hud-portrait')}
              <div>
                <div class="stat-label">Operative</div>
                <div class="stat-value" id="hud-name">Guard One</div>
              </div>
            </div>
            <div class="hud-badge partner" id="hud-badge-partner">
              ${characterPicture('guardTwo', 'portrait', 'hud-portrait')}
              <div>
                <div class="stat-label" id="hud-partner-role">Partner</div>
                <div class="stat-value" id="hud-partner-name">Guard Two</div>
              </div>
            </div>
          </div>
          <div class="vital-row"><div class="stat-label">Health</div><div class="vital-num" id="hud-hp-num">100</div></div>
          <div class="bar hp"><span id="hud-hp"></span></div>
          <div class="vital-row"><div class="stat-label">Armor</div><div class="vital-num" id="hud-armor-num">40</div></div>
          <div class="bar armor"><span id="hud-armor"></span></div>
          <div class="vital-row"><div class="stat-label" id="hud-ability-name">Ability</div><div class="vital-num" id="hud-ability-num">100%</div></div>
          <div class="bar ability"><span id="hud-ability"></span></div>
        </div>
        <div class="hud-tr">
          <div class="fps" id="hud-fps">60 FPS</div>
          <div class="stat-label" id="hud-backend">AABB · WebGL 2</div>
          <div class="stat-label hidden" id="hud-perf"></div>
          <div class="stat-label" id="hud-weather">Rain · Night</div>
          <div class="stat-value" id="hud-score">0</div>
          <div class="stat-label" id="hud-cash">$0</div>
          <div class="camera-chip" id="hud-camera">Standard Third-Person · Right Shoulder</div>
          <button class="menu-btn hud-settings-btn interactive" data-act="camera-settings" type="button">Camera</button>
          <button class="menu-btn hud-settings-btn interactive" data-act="inventory" type="button">Inventory</button>
        </div>
        <div class="hud-tc">
          <div class="objective">
            <div class="stat-label" id="hud-mission">Mission</div>
            <div id="hud-objective">Defend the vault</div>
            <div class="muted" id="hud-timer">00:00</div>
          </div>
        </div>
        <div class="hud-m1 hidden" id="hud-m1">
          <div class="stat-label">Intruders Stopped</div>
          <div class="stat-value" id="hud-m1-intruders">0 / 4</div>
          <div id="hud-m1-tracker"></div>
          <div class="stat-label">Civilians Rescued</div>
          <div class="stat-value" id="hud-m1-civs">0 / 4</div>
          <div id="hud-m1-civ-tracker"></div>
          <div class="stat-label">Treasure Recovered</div>
          <div class="stat-value" id="hud-m1-treasure">0 / 8</div>
          <div class="muted" id="hud-m1-hq">Security Area · Vault</div>
        </div>
        <div class="hud-bl">
          <div class="hud-weapon-badge">
            <img id="hud-weapon-img" class="hud-weapon-img hidden" alt="" />
            <div>
              <div class="stat-label" id="hud-weapon">Gold AK-47</div>
              <div class="stat-value" id="hud-ammo">30 / 180</div>
            </div>
          </div>
          <div class="muted" id="hud-controls"></div>
        </div>
        <div class="hud-br">
          <div class="stat-label">Downtown Rochester</div>
          <div class="stat-value zone-name" id="hud-zone">Main Street</div>
          <canvas id="minimap" width="196" height="196"></canvas>
        </div>
        <div class="bounds-warn hidden" id="hud-bounds">Downtown boundary — turn back</div>
        <div class="hud-bc">
          <div class="prompt hidden" id="hud-prompt">
            <img id="hud-prompt-portrait" class="prompt-portrait hidden" alt="" />
            <span id="hud-prompt-text"></span>
          </div>
        </div>
        <div class="downed-banner hidden" id="hud-downed">DOWNED — hold for revive</div>
        <div class="crosshair" id="crosshair"></div>
        <div class="hitmarker" id="hitmarker"></div>
        <div class="wheel hidden" id="weapon-wheel"></div>
        <div class="hud-tr hidden" id="hud-p2" style="top:auto;bottom:0;right:0">
          <div class="stat-label">Player 2</div>
          <div class="bar hp"><span id="hud-p2-hp"></span></div>
          <div class="stat-value" id="hud-p2-ammo">15 / 90</div>
          <div class="camera-chip" id="hud-camera-p2">Standard Third-Person · Right Shoulder</div>
        </div>
        <div class="coop-split hidden" id="coop-split"></div>
        <div class="toast hidden" id="toast"></div>
      </div>
    `;
}
