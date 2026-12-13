# Local model integration

[CGT GearBuilder](https://github.com/bluenoise-paladin-j/CGT_GearBuilder/tree/4c83dca6b914463043397b2214c4c4a4389c8cec) by bluenoise-paladin-j is the source of the developer logic adapted here under the project owner's stated permission. In particular, see `js/data.js` for part tables, `js/rules.js` for stock assembly, `js/english.js` for part labels, `js/gear3d.js` for poses, axle splitting and palettes, and `js/gearmotion.js` for animation speed limits. The wheel and paint menus informed component selection.

GearBuilder’s README attributes the **game directory** to the original PlayStation disc, with Sunrise / Bandai identified as rights holders. Developer permission covers the developer’s own contributions. Redistribution rights for the disc program, art, meshes, motion and textures remain unresolved. No disc files, converted models or material from the video sheets are included here. Production and ordinary development keep the project’s original Three.js castings.

For local inspection with a separately authorised GearBuilder checkout at the revision above, use a loopback browser on the same machine.

```sh
GEARBUILDER_ROOT=/absolute/path/to/CGT_GearBuilder npm run dev -- --host 127.0.0.1
```

Choose Phoenix or Gaiki in the carousel or garage. The normal kit is displayed while the source pieces load. The live rig replaces it in the same scene, including fights and replays. A successful load sets `GearModel.root.userData.localModel` to the gear ID. Inspect the network for `/__gearbuilder/catalog` and three files per group on first use. Start Vite without that variable to disable the adapter. Use only on a private machine with no proxy or port sharing.

## Stock verification

GearBuilder’s zero-based nameplate IDs and its runtime lookup against SLPS_034.53 give these stock group numbers. They are separate from toy model codes and the internal game roster indices.

| Machine | Body | Chassis | Front assembly | Wheels | GLB groups, body / weapon / wheels |
|---|---|---|---|---|---|
| Garuda Phoenix | 19 | 24 VT | 44 Peak Trident | 49 Normal | 011 / 073 / 050 |
| Gaiki | 4 | 24 VT | 29 Dragon Claw | 49 Normal | 015 / 077 / 052 |

GearBuilder’s translated names differ from the project brief’s Beak Trident and Dragon Wedge Rollers. The game keeps its existing command names. This source does not establish translations of ultimate attacks or their ownership. Body models incorporate the chassis. The Phoenix front and rear belong to one weapon assembly. Cross-fitting complete assemblies and mapping Dash and Spin wheels to Spike and Wide Grip are game adaptations. Local body paint uses the four indexed TIM colourways. The project castings have independent enamel palettes.

## Technical scope

- `scripts/local-gearbuilder.mjs` runs only in opt-in Vite development. It resolves eight groups from the local catalogue. Only their converted GLBs, PSM joint files and TIM textures are available through the same-origin, loopback-only middleware. The original executable stays server-side. There is no public asset mount or runtime download.
- `src/render/localBuilder.ts` reads the layouts of these eight GLBs directly, packs the TIM palettes into one atlas per group, and batches by joint. It reverses the converter’s axis signs, then maps downward Y and negative forward Z to the game’s positive Y and forward Z. Each axle splits at X zero into independently driven wheels.
- Weapon animation interpolates MOTN rotations and offsets between ANDT keys in their joint hierarchy. Phoenix strokes front and rear blades in opposition. Gaiki rotates a transverse roller. The showroom and simulation provide cosmetic drive speed and recoil. The stock timing of PS1 battles remains unverified.
- The model scales are tuned to existing ring dimensions. Convex collision proxies remain authoritative for all clients, including procedural builds. The animated tip can extend past the proxy. Stock local body meshes contain no separate slideable VT battery joint. Exploded view separates the shell, tyres and weapon joints. The procedural kit exposes a moving carriage.
- Geometry and textures are shared per part with last-owner GPU disposal. A fixed set of decoded source groups remains in memory to avoid repeated parsing across rematches. For a new disc revision or extra machines, verify the tables, accessor format, joints, palette layout and side split before extending the allowlist.

Run the isolated adapter test with Node 24 and a local checkout.

```sh
GEARBUILDER_ROOT=/absolute/path/to/CGT_GearBuilder node --experimental-transform-types scripts/check-gearbuilder.mjs
```

This checks blocked requests, 12 combinations across both shells, both assemblies and three wheel sets, finite joint transforms, moving weapons, four paint settings and tyre heights. Chromium with SwiftShader was also used for independent front, rear, overhead, side and three-quarter inspection. The local Phoenix rig used nine draws and Gaiki eight, each with three stock textures in an isolated model view. These numbers exclude the arena, interface and effects.
