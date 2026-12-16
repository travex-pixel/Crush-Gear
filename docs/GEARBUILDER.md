# GearBuilder in the hackathon build

Open the game and drop an approved GearBuilder v1 ZIP on the title screen or garage. On a phone, open **Settings → GearBuilder → Choose ZIP**. An unpacked checkout also works via **Choose folder**. Select its `game` folder. A success message confirms 23 machines. Existing installations keep their 11 verified machines. Reselect the ZIP or folder once to enable the other 12. Close the panel and tap **Battle → Showdown → Fight** to try Phoenix versus Gaiki. **Remove local models** restores the built-in kits.

The ZIP can include a top-level project directory. The importer reads only the 59 verified GLB / PSM / TIM groups (177 files, 7,040,848 bytes) under `game/models/BATTLE` and `game/containers/BATTLE`. It never executes scripts or reads the disc program from the selection. It verifies the selected parts against the SHA-256 fingerprint for revision 4c83dca before activation. Other revisions or incomplete archives stay inactive. ZIP size limit is 32 MiB. Use HTTPS, localhost or a browser that supports Web Crypto for downloaded pages. No network upload takes place. A successful import is saved to IndexedDB for the current browser origin when available. Private browsing may keep it for the session only.

## Source and optional local development server

[CGT GearBuilder](https://github.com/bluenoise-paladin-j/CGT_GearBuilder/tree/4c83dca6b914463043397b2214c4c4a4389c8cec) by bluenoise-paladin-j is the source of the developer logic adapted here under the project owner's stated permission. In particular, see `js/data.js` for part tables, `js/rules.js` for stock assembly, `js/english.js` for part labels, `js/gear3d.js` for poses, axle splitting and palettes, and `js/gearmotion.js` for animation speed limits. The wheel and paint menus informed component selection.

GearBuilder’s README attributes the **game directory** to the original PlayStation disc, with Sunrise / Bandai identified as rights holders. The project owner reports permission for hackathon use. This build lets the operator supply their own files directly and does not assume public redistribution rights. No disc files, converted models or material from the video sheets are included here. The original Three.js castings remain available for every machine.

For local inspection with a separately authorised GearBuilder checkout at the revision above, use a loopback browser on the same machine.

```sh
GEARBUILDER_ROOT=/absolute/path/to/CGT_GearBuilder npm run dev -- --host 127.0.0.1
```

Choose one of the 23 catalogue matches in the carousel or garage. The normal kit is displayed while the source pieces load. The live rig replaces it in the same scene, including fights and replays. A successful load sets `GearModel.root.userData.localModel` to the gear ID. Inspect the network for `/__gearbuilder/catalog` and three files per group on first use. Start Vite without that variable to disable the adapter. Use only on a private machine with no proxy or port sharing.

## Stock verification

GearBuilder’s zero-based nameplate IDs and its runtime lookup against SLPS_034.53 give these stock group numbers. They are separate from toy model codes and the internal game roster indices.

| Machine | Body | Chassis | Front assembly | Wheels | GLB groups, body / weapon / wheels |
|---|---|---|---|---|---|
| Garuda Eagle | 0 | 23 Normal | 25 Peak Sword | 49 Normal | 001 / 066 / 046 |
| Garuda Phoenix | 19 | 24 VT | 44 Peak Trident | 49 Normal | 011 / 073 / 050 |
| Gaiki | 4 | 24 VT | 29 Dragon Claw | 49 Normal | 015 / 077 / 052 |

GearBuilder’s translated names differ from the project brief’s Beak Trident and Dragon Wedge Rollers. The game keeps its existing command names. This source does not establish translations of ultimate attacks or their ownership. Body models incorporate the chassis. The Phoenix front and rear belong to one weapon assembly. Cross-fitting complete assemblies and mapping Dash and Spin wheels to Spike and Wide Grip are game adaptations. Local body paint uses the four indexed TIM colourways. The project castings have independent enamel palettes.

## Technical scope

- `scripts/local-gearbuilder.mjs` runs only in opt-in Vite development. It resolves 35 groups from the local catalogue. Only their converted GLBs, PSM joint files and TIM textures are available through the same-origin, loopback-only middleware. The original executable stays server-side. There is no public asset mount or runtime download.
- `src/render/localBuilder.ts` reads the layouts of the verified GLBs directly, packs the TIM palettes into one atlas per group, and batches by joint. It reverses the converter’s axis signs, then maps downward Y and negative forward Z to the game’s positive Y and forward Z. Each axle splits at X zero into independently driven wheels.
- Weapon animation interpolates MOTN rotations and offsets between ANDT keys in their joint hierarchy. Eagle drives a single axial blade. Phoenix strokes front and rear blades in opposition. Gaiki rotates a transverse roller. Yuuya and the four Silver Blade assemblies use axial strokes. Suzaku snaps its jaws, Tentacle alternates pitch and roll, Thunder Stag and Wild Griffon rotate opposing claws, and the two Cuties share a reciprocating centre assembly. Blitz Vogel spins the front assembly and uses a separate translucent pass for the flagged fin pixels on stock group 021, including alternative paint palettes. The showroom and simulation provide cosmetic drive speed and recoil. The stock timing of PS1 battles remains unverified.
- All 27 built-in rigs share a 0.67 ring-unit wheelbase. The local adapter reads front and rear joint positions and applies a uniform scale to the complete assembly so the same wheelbase holds for imported kits. This preserves differences in sword length, tyre diameter and tail overhang. The showroom uses one camera distance per view across the roster. Convex collision proxies remain authoritative for all clients, including procedural builds. The animated tip can extend past the proxy. Stock local body meshes contain no separate slideable VT battery joint. Exploded view separates the shell, tyres and weapon joints. The procedural kit exposes a moving carriage.
- Geometry and textures are shared per part with last-owner GPU disposal. A fixed set of decoded source groups remains in memory to avoid repeated parsing across rematches. For a new disc revision or extra machines, verify the tables, accessor format, joints, palette layout and side split before extending the allowlist.

Run the isolated adapter test with Node 24 and a local checkout.

```sh
GEARBUILDER_ROOT=/absolute/path/to/CGT_GearBuilder node --experimental-transform-types scripts/check-gearbuilder.mjs
```

This checks blocked requests, 75 combinations across 23 shells and three wheel sets, including the Phoenix and Gaiki cross-fits, finite joint transforms, moving weapons, four paint settings and tyre heights. Chromium with SwiftShader was also used for independent front, rear, overhead, side and three-quarter inspection. The local Phoenix rig used nine draws and Gaiki eight, each with three stock textures in an isolated model view. These numbers exclude the arena, interface and effects.

Run `npm run build:standalone`, then `GEARBUILDER_ROOT=/absolute/path/to/CGT_GearBuilder node tools/test-gearpack.mjs`. This uses an offline Chromium context with the standalone response, exercises folder selection, reload, all 12 added rigs in the showroom, the earlier 11-machine cache, removal and ZIP import, rejects corruption in both the original and added groups and checks that both active combatants loaded the expected models. The fixture stays in memory.

## Stock Eagle alignment

The supplied three-quarter image matches the stock Eagle silhouette. The game ID `eagle` maps to GearBuilder body 0. The Yuuya variant (5), Black Garuda Eagle (6) and Phoenix (19) have separate stock entries. Part 25 is translated as Peak Sword in GearBuilder and called Beak Sword here. Part 49 means that body's own wheel set. A common rim for all machines loses this distinction.

The playable build uses a new original casting in `src/render/eagle.ts` based on the supplied image. It replaces the shared raptor body, six-spoke wheels and short front assembly. The title, picker, workshop, combat and replays use the same kit. The higher three-quarter starting view is specific to Eagle. The model has a fixed deck insert because the stock chassis is Normal. Dash and Spin retain their game controls. The sword's maximum forward extent is 1.53 ring units at rest orientation, matching the existing forward collision proxy. The decorative guards, rear detailing and exact animation timings are interpretations. The optional adapter also works with a locally supplied ZIP or folder in the public build. No disc graphics or screenshots from the local source rig are included.

Run `npm run build:standalone` followed by `node tools/test-eagle.mjs` to verify the offline title, selection and a live opening in emulated mobile viewports. Newly opened games feature Phoenix by default. Select 01 in Battle to play as Eagle.

## Stock Phoenix alignment

The local stock build for Garuda Phoenix uses body 19, VT chassis 24, part 44 and wheel set 49. Comparing it with the previous public build from the same camera showed the source of the discrepancy. The previous public Phoenix shared the Black Garuda body construction and had a short three-point nose and large tyres. The local rig has a raised visor, narrow chassis, prominent central blade and silver drums with long gold claws. These features also appear in the supplied anime still and painted toy photos.

The public model in `src/render/phoenix.ts` is an original interpretation of those user-provided images. It uses layered side plates, separate red visor and vent inlays, a gold brow, four independently rotating claw drums, coloured front and rear shields, a recessed VT slide and two reciprocating blades. The paired blades travel with the workshop swap. Their motion follows the opposing strokes observed in the local rig. The movement timing, hidden frame, battery, decals and proportions are estimates. The front tip reaches 1.47 ring units at full extension in its level pose. The simulation's existing convex contact profile continues to govern hits, including lateral contacts near the decorative claw tips.

Run `npm run build:standalone` and `node tools/test-eagle.mjs --phoenix` for the public model. The test checks the mobile title, picker, orientation change, blade reach, opposite joint travel in exploded view, four axles and entry into combat without external requests. Use `node tools/test-rivalry-ui.mjs` to exercise the Phoenix versus Gaiki showdown and replay. The screenshots in `review/rivals/phoenix-*.jpg` show the public build in Chromium with software WebGL at 390×844 and 844×390 CSS pixels with a device scale factor of two. These tests emulate phone dimensions.

## Roster cross-check at 4c83dca

These are catalogue numbers for review. All 23 matches below have local rendering support through the file picker and the optional developer server. Read the nameplates from `js/english.js`, the default assembly from `js/rules.js` and the two-step model tables from `js/data.js`. Never pass a game roster index straight into a GearBuilder part table. For example, roster index 1 selects Phoenix here and body 1 selects Raging Bull there.

| Playable name | Game index | GearBuilder body | Model groups, body / front / wheels |
| --- | ---: | ---: | --- |
| Garuda Eagle | 0 | 0 | 001 / 066 / 046 |
| Garuda Phoenix | 1 | 19 | 011 / 073 / 050 |
| Raging Bull | 2 | 1 | 009 / 071 / 049 |
| Raging Bullet | 3 | 20 | 039 / 088 / 059 |
| Dino Spartan | 4 | 2 | 005 / 067 / 047 |
| Dino Phalanx | 5 | 21 | 037 / 087 / 058 |
| Shooting Mirage | 6 | 3 | 007 / 070 / 048 |
| Shooting Phantom | 7 | 22 | 043 / 091 / 061 |
| Gaiki | 8 | 4 | 015 / 077 / 052 |
| Tigeraid (Tiger Raid in GearBuilder) | 10 | 7 | 013 / 075 / 051 |
| Black Garuda Eagle | 12 | 6 | 045 / 093 / 062 |
| Garuda Eagle (Yuuya) | 15 | 5 | 003 / 066 / 046 |
| Suzaku | 16 | 8 | 041 / 090 / 060 |
| Tentacle | 17 | 9 | 023 / 082 / 055 |
| Thunder Stag | 18 | 10 | 025 / 083 / 056 |
| Wild Griffon | 19 | 11 | 027 / 083 / 056 |
| Cutie Zebra II | 20 | 12 | 017 / 079 / 053 |
| Cutie Tiger II | 21 | 13 | 019 / 079 / 053 |
| Aero Kaiser | 22 | 14 | 029 / 085 / 057 |
| Shoukou | 23 | 15 | 031 / 085 / 057 |
| Break Burn | 24 | 16 | 033 / 085 / 057 |
| Kaiser Turbo | 25 | 17 | 035 / 085 / 057 |
| Blitz Vogel | 26 | 18 | 021 / 081 / 054 |

No direct nameplate match was found in this revision for Gougetsu Reishiki, Mach Turbo, Stealth Jiraiya or Beo Fenrer. Treat translated aliases and cross-series equivalents as unverified. A catalogue match alone does not verify a machine's animation, appearance, stats or move ownership.
