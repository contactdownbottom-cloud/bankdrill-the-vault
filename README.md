# BANKDRILL: THE VAULT

A fully playable 3D third-person urban action-adventure browser game set in downtown Rochester, NY. Defend BANKDRILL Headquarters and the underground vault complex as Guard One or Guard Two.

Play live: https://contactdownbottom-cloud.github.io/bankdrill-the-vault/

Commercial CC0 1.0 asset provenance is recorded in `ASSET_LICENSES.md` and `public/assets/models/manifest.json`.

## Run

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Features

- Three.js WebGL2 renderer with ACES Filmic tone mapping, PBR materials, PCF shadows, and Performance / Balanced / High graphics presets
- Rapier 3D collision for players, partner, enemies, and the armored SUV, with AABB fallback if Rapier cannot start
- GLB/GLTF and FBX loader with procedural fallbacks, plus cached Mint CC0 `.glb` models under `public/assets/models/`
- WebGPU capability probe; gameplay currently stays on WebGL 2 because the post stack is WebGL-only
- Day/night cycle and dynamic weather: clear, rain, storm, fog, with daytime defaults, image-based lighting, and character fill/rim lights so operatives stay readable
- Downtown streaming budgets with an optional Settings/HUD readout for active chunks, draw calls, and FPS
- Connected downtown Rochester world: map boundary, Main / Broad / State / Exchange / St. Paul streets, city blocks, north-south Genesee River, Main Street Bridge, Broad Street Bridge, enterable parking garage, HQ plaza, and underground vault
- Live downtown minimap and district HUD with Mission 01 objective markers
- CC0 Poly Haven and ambientCG 1K PBR maps for downtown roads, weathered asphalt, sidewalks, plaza tiles, vault steel, brick, concrete, and glass facades
- Mint CC0 1.0 downtown architecture, street props, city vehicles, BANKDRILL HQ bank facades, underground vault door, and the drivable Armored Black SUV
- Official Guard One and Guard Two character art on the title, select, armory, Mission 01 Step 7, and gameplay HUD
- Official weapon renders for Guard One's black pistol, Guard One's tactical rifle, and Guard Two's gold AK-47 on armory cards, the weapon wheel, and the gameplay HUD
- Guard One and Guard Two with hierarchical 3D rigs, procedural animation, abilities, armory loadouts, and combat/action/locomotion reference sheets
- Official A-pose intruder and civilian renders for Free Roam select, Mission 01 briefing, HUD trackers, and debrief portraits
- Mission 01 intruders and civilian NPCs with A-pose-matched 3D outfits, black knit balaclavas, and role silhouettes, plus Free Roam character select for every imported character
- Extra tactical actions from the Guard One / Guard Two action sheets: vault/mantle, cover peek, reload, melee takedown, rescue/interact, downed/revive, and terminal secure
- AAA third-person camera system with eight gameplay views, wall collision, cinematic blends, and persistent Camera Settings
- Weapon wheel, five firearms, melee, armored SUV
- Mission 01: The Headquarters Heist with a 9-step 3D cinematic, Guard One / Guard Two select, 5:00 countdown, four named intruders with official portraits, civilian evacuation, treasure recovery, security and vault objectives, and a ranked debrief that unlocks Mission 02
- 10-mission vault defense campaign, AI partner, local split-screen co-op
- Keyboard/mouse and Xbox / DualSense gamepad support with remapping and haptics
- Procedural Web Audio, localStorage saves, Performance / Balanced / High graphics presets with adaptive resolution, live FPS counter
- Phase 10 complete UI: main menu, character select, mission select, HUD vitals, inventory and upgrades, settings, campaign progress, and ranked results screens

## Controls

Keyboard: WASD move, mouse look, Shift sprint, Space jump, C crouch, E interact, R reload, RMB aim, LMB fire, Q/Tab weapon wheel, 1-5 weapons, B melee, V cycle camera, Alt/Z shoulder swap, T cinematic drive, I inventory, F vehicle, Esc pause

Gamepad: left stick move, right stick camera, L3 sprint, A/Cross jump, B/Circle crouch, X/Square interact/reload, LT/L2 aim, RT/R2 fire, LB/L1 wheel (tap LB to swap shoulder), Y/Triangle switch, R3 camera mode / cinematic drive, D-Pad Left shoulder, D-Pad Down melee, D-Pad Right inventory, Menu/Options pause

## Camera

Standard third-person defaults: 350 cm distance, 65 cm height, 65 cm shoulder offset, 90° FOV, aim 180 cm / 70° FOV, sprint 95° FOV. Open Camera Settings from the title screen, pause menu, or HUD Camera button. Preferences persist in `localStorage` under `bankdrill_camera_settings_v1`.
