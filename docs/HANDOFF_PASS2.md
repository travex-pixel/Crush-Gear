## Smart Pilot follow-up

See [the current handoff](SMART_PILOT.md) for the new offline build, tests, evidence, roster and gameplay changes on `studio/smart-pilot`. The earlier benchmarks and downloads below belong to previous builds.

## Roster scale and Gaiki review

Branch `studio/anime-showdown`, compared with `69ba68a`. [Before](../review/rivals/trio-before.jpg) · [After](../review/rivals/trio.jpg) · [Overhead](../review/rivals/top.jpg) · [Gaiki front](../review/rivals/gaiki.jpg) · [Rear](../review/rivals/rear.jpg) · [Old roster](../review/rivals/roster-before.jpg) · [New roster](../review/rivals/roster.jpg) · [Offline game](../review/rivals/Crush-Gear-Rivals.zip)

The old shared frame had 1.36 ring units between axles, compared with 0.660 on Eagle and 0.662 on Phoenix. Different showroom distances masked the mismatch. All 15 built-in kits and the [optional GearBuilder adapter](GEARBUILDER.md) now use 0.67. Length and width still vary with overhang, wheel tips and silhouette. In a fixed three-quarter orthographic view the ratio of Gaiki to Eagle in opaque projected area fell from 4.068 / 1.642 (2.48×) to 2.218 / 1.807 (1.23×). This measures pixels visible from one camera angle. No combat stats, hit detection or rules changed.

The built-in models are independent interpretations. Gaiki combines the supplied painted toy’s gold wedge and dark drums with the boxed toy’s cheek plating and horns. Eagle and Black Eagle share the revised cowl, deck and wing roots. The power, aero and rival families have separate model modules. The comparison sheets use the built-in models, without any imported disc assets. Exact decal placement, proportions and colours for the other rivals remain unverified. An imported pack replaces the matching built-in artwork. Remove the pack in Settings to see the new sculpts.

Run `node tools/roster-sheet.mjs /tmp/cg` to generate consistent images and area measurements. Run `npm run test:models` for 15 stock and two workshop assemblies. The checks include finite vertices, axle geometry, size bounds and forward reach in neutral. Animated and imported tips can still move outside the simulation proxy. The optional adapter suite exercised 39 builds over 120 poses each. TypeScript, standalone build, simulation (100 seeded rounds plus repeat runs) and duel studies passed. The primary and /play/ entries use the same compiled code.

[Eagle vs Gaiki](../review/rivals/eagle-portrait.jpg) · [Phoenix vs Gaiki](../review/rivals/phoenix-portrait.jpg)

The offline Chromium run exercised touch controls at 390×844 and 844×390 with SwiftShader and DPR 2. In a rapid exchange, two contact labels overlapped on the first portrait capture. Close hits now keep the tactical callout visible over a generic damage tick. The separate import run checked folder and ZIP selection, invalid pack rejection, reload, removal and an imported Phoenix vs Gaiki fight (25 draws for the sampled frame). No physical-device performance claim.

> **Earlier review** · [Garuda Phoenix vs Gaiki, recordings, measurements and QA instructions](ANIME_REFERENCE_ANALYSIS.md)

# Gear Fight Circuit · Flagship review

Work is isolated on `studio/flagship`. The gameplay commit is `3360860` against `f15ac20`. The Classic callout fix is in `1c02eb2`. The final application and Pages build are in `367731a`. No merge or deployment. The earlier [architecture audit](ARCHITECTURE_AUDIT.md) covers the transition to Vite and headless combat. The initial Pass 2 report is available via `git show f15ac20:HANDOFF_PASS2.md`.

[Title before](../review/flagship/before-title.jpg) · [Title now](../review/flagship/title.jpg) · [Garage before](../review/flagship/before-garage.jpg) · [Garage now](../review/flagship/garage.jpg) · [Fight before](../review/flagship/before-fight.jpg) · [Fight now](../review/flagship/landscape.jpg)

[Mobile home](../review/flagship/home.jpg) · [Choice](../review/flagship/select.jpg) · [Tuning bay](../review/flagship/bench.jpg) · [Cup](../review/flagship/cup.jpg) · [Versus](../review/flagship/versus.jpg) · [Launch](../review/flagship/launch.jpg) · [Perfect](../review/flagship/portrait.jpg) · [Finisher](../review/flagship/signature.jpg) · [Illustrated artwork slots](../review/flagship/art-slots.jpg)

## Start a round

Use Node 24 with `npm ci` and `npm run dev`. For the GitHub Pages layout, use `npm run build` then `python3 -m http.server 4173 --bind 127.0.0.1` from the repository. Open `http://127.0.0.1:4173/`, `/play/`, or `/legacy.html`. Both primary pages share the same compiled bundles. The build compares their resolved scripts, styles and navigation targets before copying the staged files. Keep the generated HTML and hashed chunks together.

- Choose **Battle**, swipe or use the arrows, then **Fight**. Eagle is the introductory all-rounder. The lineup offers all 15 builds immediately. Quick Battle trades the original single press into a best-of-three for two presses into a single decisive round. No setup form is required. The showroom alternates with live AI action after idle time.
- Tap Skip to bypass the 1.72 s face-off. Select a line or keep the last valid one. Release Launch or Space in the final 0.30 s of the 2.8 s countdown to earn the badge. Doing nothing launches normally.
- The motors steer. **Q / 1** commits to Dash. **W / 2** selects Spin and can kick sideways on a telegraph or late signature windup. **E / 3 / Space** cuts toward an opening, counters a nearby threat or resolves the current crisis. Hold in a lock or while inverted. **R / 4** spends full Spirit. Watch the battery and wear warning. A failed special can expose the machine on recovery.
- **P** pauses, **M** mutes and **C** cycles Full, Lite and Tactical. Use the pulse icon to inspect both machines. **Watch** opens a spectator setup with AI on both sides, a speed control and a clean feed toggle (**H**). Tap the eye again to restore the HUD.
- **Garage** lets you drag to rotate, double-click to zoom, view a live attack demo, compare opponents and inspect rings. Tune offers wheel, battery and finisher choices plus build codes. Format keeps best-of-three, team, royale, coach and spectator settings separate. **Cup** shows the next challenger. Trophy room stores ratings, streaks, awards and rival tuning presets. Stock machines require no unlock.
- Full direction plays a skippable recorded highlight on a decisive match KO. The replay button repeats it. Rematch goes straight to launch. Next Rival changes opponent and venue and raises the tier after a win. The next Cup round follows the existing ladder.

## What changed

The previous primary garage placed nine selectors before the machine. Quick Battle skipped choice. The new title and bench use the actual Three.js models on a rotating platform, a baked stadium backdrop, local Barlow faces, a touch carousel and a separate in-engine signature sandbox. One animation loop switches between the stage and showroom. The original `window.GC` game retains local two-player and rival links.

- Combat remains 60 Hz, at most two substeps per render, with no browser dependencies. The AI changes its approach after repeated misses. Weapon reach, velocity, mass, angle and wheel traction influence contact. A well-timed Spin can sidestep toward the safer lane. It costs battery and has a 1.5 s recovery without invulnerability. An opening after a whiff or perfect deflection gives a 35% power bonus. Directional wear and loaded cell voltage feed the HUD. Voltage is a simulation estimate. Chassis damage is still the KO budget.
- The camera ranks engagement events, avoids obstructed sightlines and holds a qualifying launch into the floodlights before finding the winner. The director consumes poses and events. It cannot change winners. The KO view uses a spotlight and a screen-space halogen flare. Classic can also use the existing HDR composer. A duplicate ring-out displacement was removed. The 150-frame highlight buffer replays recorded poses and event order. A separate finish camera changes the viewing axis.
- The stage has theme lighting, scrollable perimeter art, reactive crowds and a World Cup board sampled at 4 Hz. The two plates expose battery charge, voltage, RPM, Spirit, weapon, body and wheel damage. The Manganji material ignites on locks and heavy impacts. A world-space effect pool, metal and skid sounds, gear-specific motors, synthetic special voices, crowd swells and musical cues follow game events. Sound unlocks on a gesture. Haptics default off.
- Saves extend `gearFight.pass2.v1`. Solo records count completed matches. Spectator sessions, garage demos and replays cannot earn rewards. Prize machines are ready-made combinations of existing parts. There is no new currency.

## Part B inspection

Append these to either built entry point. Use normal motion and Full for the finish. Named inspection routes ignore the player's saved build and suppress writes. Regular play exposes no debug object.

| Query | Inspection |
|---|---|
| `?qa=journey` | Seeded title. Follow Battle → Fight → Skip → Launch, then Rematch. |
| `?qa=perfect` | Real release handler at 0.20 s remaining. Inspect the earned badge inside `#launchPrompt`. |
| `?qa=lock` | Manganji deadlock. Check blue arcs, Surge cue and `turbo.stadium.ignition`. |
| `?qa=signature` | Shining Sword Breaker during CALLOUT. Check diagonal spirit art. |
| `?qa=zenith` | Staged World Cup impact and actual ring-out defeat path. Inspect `turbo.director.shot` and the halogen flare. |
| `?qa=spectator` | Live World Cup. Expand the pulse icon at 390×844 and 844×390, switch camera and speed, toggle H. |
| `?qa=victory`, `?qa=defeat` | Results and playable replay from completed seed 1778 matches, with deliberate and idle inputs respectively. |
| `?qa` | Exposes session, UI, actions, director, renderer and manual frame callback with ordinary save behavior for automation. |

Perfect, lock, signature and zenith hold simulation time after staging. Use `turbo.resumeFixture()` to continue. Named QA pages also support `turbo.inspectFixture('lock')` and other battle fixtures. Reload journey to start fresh. Use `turbo.renderer.info.memory` and `turbo.renderer.info.render.calls` between matches. Fixed fixtures check composition. They do not establish how often a move occurs naturally.

## Artwork and provenance

The supplied gallery Markdown links to another machine. The pasted concept and artwork informed the design. The workspace contained **zero original Gemini PNGs**. All 20 slots currently display original procedural Canvas illustrations. No original dimensions, alpha quality, compression or licensing can be certified. The fan project's names, likenesses and any later supplied art remain subject to rights clearance. No show soundtrack, dialogue or external video was used. Music and effects use Web Audio synthesis. Existing model geometry, fonts and Classic artwork came from this repository.

Place files in `public/assets/crush-gear/`, run `node tools/check-art.mjs --strict`, rebuild and reload. The CLI validates PNG structure, size, color type, transparency, compression statistics and LED edge difference. Check visual quality separately. The typed manifest discovers installed names at build time, serves them relative to the current entry, and updates stable canvases after decode. Absent files produce no PNG request. In an isolated fixture, synthetic replacements loaded 20/20 once per route with HTTP 200. This validates the loader, not the missing originals.

| Mural · 1024×1024 RGBA | File | Classic reuse |
|---|---|---|
| Tobita Club | mural-tobita-club.png | Tokyo |
| Manganji Tower | mural-manganji-crest.png | Caldera |
| Illusion Cup | mural-illusion-cup.png | Foundry |
| Asia Cup | mural-asia-cup.png | — |
| World Cup | mural-world-cup.png | — |

| Spirit · 1024×512 RGBA | Machines and Classic base models |
|---|---|
| spirit-shining-sword.png | Garuda Eagle, Phoenix, Black Garuda Eagle, Classic Meteor |
| spirit-dragon-king.png | Gaiki |
| spirit-hurricane-bull.png | Raging Bull, Raging Bullet, Classic Ox |
| spirit-fire-spinner.png | Dino Spartan, Dino Phalanx, Classic Vortex |
| spirit-lightning-mirage.png | Shooting Mirage, Shooting Phantom, Classic Mirage |
| spirit-tiger-paw.png | Tigeraid |
| spirit-kougessen.png | Gougetsu Reishiki |
| spirit-mach-apex.png | Mach Turbo |
| spirit-misty-strike.png | Stealth Jiraiya |
| spirit-heaven-upper.png | Beo Fenrer |

Cup variants inherit base-model art. The four 512×512 RGBA slots are `badge-vt-dash.png`, `badge-vt-spin.png`, `badge-perfect-launch.png` and `badge-ring-out.png`. The last two only show for the corresponding event. The perimeter uses `banner-stadium-led.png` at 2048×256 RGB.

## Checks and measured behavior

| Metric | Baseline | Flagship |
|---|---:|---:|
| Average AI battle, simulated seconds | 17.49 | 16.09 |
| Signature starts per 100 AI rounds | 135 | 162 |
| Deliberate wins per 120 rounds | 81 | 107 |
| Random wins per 120 rounds | 75 | 66 |
| Deliberate median first contact, simulated seconds | 0.58 | 0.57 |
| Deliberate median first special when fired, simulated seconds | 6.80 | 6.33 |
| Deliberate median duration, simulated seconds | 14.67 | 14.62 |
| Deliberate 95th percentile longest quiet gap, simulated seconds | 6.48 | 6.32 |

The paired comparison uses identical first-round seeds, builds, venues, difficulty and 5 Hz command cadence. Deliberate play reads exact state and fired at least one special in 114/120 rounds. This is an input-sensitivity test. Human win rates and enjoyment are unknown. The remaining long gaps deserve review. In a separate 100-seed Eagle versus Club Gaiki test, idle won 5, one Spin won 30, one Dash won 44 and reactive play won 77.

- `npm run check`, `npm run test:direction`, `npm run test:tactics`, `npm run test:sim` and `npm run build` passed. The simulation suite ran 100 AI rounds twice with matching outcomes, 59 ring-outs and 41 destructions. It covered all 17 named attacks, 22 move sequences, 120 locks, 12 super-clashes, 162 sidesteps, 42 recoveries, nine saves, four-gear and club fixtures, ladder transitions, reward persistence and replay isolation. Flip-out was exercised by a focused scenario. It did not decide a round in the 100-seed sample.
- Stock peak speed 13, Dash 15.08, spike wheels 15.73 and rear Spin yaw 2.9× stock. Battery stall, damage KO, counter, flip, recovery and other contact assertions passed.
- Chromium touch emulation measured four buttons of 91.5×101 at 390×844 and 94.94×68 at 844×390. Smaller HUD fixtures at 320 and 568 pixels wide gave 74×80 and 67×68. Controls are split across the lower corners in landscape, with the tools above the action on portrait. No physical phone or gamepad was tested.
- An isolated Web Audio probe exercised all 17 move voices, motor pitch changes, mute, pause and disposal. Haptic calls were observed via a browser spy. Speaker quality, vibration strength and thermal limits remain unverified.

[World Cup portrait](../review/flagship/watch-portrait.jpg) · [Landscape](../review/flagship/watch-landscape.jpg) · [Royale](../review/flagship/royale.jpg) · [Pit](../review/flagship/pit.jpg) · [Replay](../review/flagship/replay.jpg)

### Performance limits

The automated browser used headless Chromium, software WebGL (SwiftShader) and a shared four-CPU quota. Test times include contention. The game caps DPR at 1.75 and adapts render scale under sustained pressure. The camera and FX read the same poses regardless of pixel count. Browser tests advance the real fixed-step simulation between sampled renders, so they are useful for visual and interaction checks but cannot establish real-time playability on phones.

| Browser measurement | Prior build | Flagship under concurrent Classic QA | Flagship run alone |
|---|---:|---:|---:|
| Page to QA hook at 960×560 | 12,785 ms | 54,822 ms | 18,137 ms |
| Mean sampled title RAF over 12 frames | 1,005 ms | 2,139 ms | 1,347 ms |
| Mean sampled 844×390 signature RAF over 18 frames | 1,061 ms | 1,540 ms | 717 ms |
| Peak solo signature draw calls | 16 | 16 | 16 |

The measured software path is **too slow for real-time play**. A separate run with a different load produced 27,108 ms to readiness, 4,591 ms title RAF and 1,030 ms during the special. The isolated flagship run sampled slower startup and title frames than baseline, with faster signature frames. The software renderer used a 0.75 starting scale in the new game. These are single samples at different raster budgets. Recheck on hardware acceleration with no other tests running, especially first shader compilation, lower-end Android thermals, browser audio latency, orientation changes with a notch, and the input window at 30 FPS. Check long-run GPU and JS memory separately. Geometry counts only measure one dimension of stability.

### Remaining review items

- Manual direction in the primary game is Full, Lite or Tactical. The full free camera and individual legacy perspectives remain in Classic. The current highlight viewer covers the latest round. Sharing, longer reels and long autonomous brackets remain outside this pass.
- Rematches retain the chosen gear and pit adjustments. The selectors use spirit emblems, so related evolutions can share an icon. Compare the full model and its name. The three-dimensional showroom uses the existing game meshes and a painted backdrop. It is not a measurement-accurate toy scan.
- The original Gemini set is still needed for pixel-level comparison. The illustration contact sheet predates a quarter-turn of the Asia mural to keep both emblems visible around the spin-block. Verify any replacement art against all five actual floor angles. Individual names, engineering details and move choreography follow the supplied brief and the existing roster. No new canon research or official endorsement is implied.
- No representative player study, physical-device FPS, button-to-photon latency, measured first human win, long-term browser heap profile or public-site verification was performed. The 60 FPS target remains unverified.

## Browser regression evidence

`npm run test:browser` finished with **Errors 0, BadHTTP 0** on the primary root and play routes, including script URL equality. It exercised trusted touch presses, signature preview and cancellation, all five ring selections, VS skip, timed launch, both mobile orientations, four commands, pause, sound, camera modes, a KO, pit changes, manual replay, rematch, royale, repeated spectator starts, telemetry accuracy, returning-player preferences, Quick Battle and Cup entry. The test injects Spirit for the signature capture and advances the session to checkpoints. It does not measure charge timing. The separate tactics matrix measures charge during ordinary play.

| Sample | Renderer calls | Geometry count |
|---|---:|---:|
| Title | 8 | 16 |
| Launch | 16 | 29 |
| Same-build rematch | 16 | 29 |
| Four-gear fight | 26 | 39 |
| Repeated World Cup broadcast | 16 | 29 |

The title previously used 16 calls. Caching the showroom increases retained geometry compared with the baseline launch (24). The count stayed level across the measured repeated starts. Full-screen graphics and DOM composition are outside the WebGL call count.

### Portable copy

A separate self-contained HTML download embeds the primary production game, fonts and illustrations. It omits the Classic link and legacy challenge redirect. The managed browser blocks direct file navigation. The smoke test served the exact HTML bytes through a local intercepted response, with networking disabled, and reached Battle → Fight → Skip → Launch. For reliable persistence and both editions, use the normal HTTP build. An offline HTML file is a snapshot and will not pick up PNGs added later.

[World Cup finish](../review/flagship/finish.mp4) is a silent 640×360 excerpt sampled at 15 frames per second. It uses the primary renderer and effects canvas without the HTML HUD. The recording script set the session seed to 17 before starting a Phoenix versus Gaiki AI round. It advanced the fixed-step engine to the late exchange, sampled every four steps and trimmed stale labels from the initial fast-forward. The clip shows the aerial struggle and ring-out. This is a presentation sample, not a live device capture or a scripted win.

### Classic compatibility

The initial Classic pass timed out waiting for the deck after launch. Moving the control refresh to GO and avoiding high-end passes on software WebGL got it through the fight. The next run caught a KO-only variable in ordinary callouts. Removing that lookup from ordinary calls left the badge in the actual KO handler. The unchanged `npm run test:legacy` then passed with **Errors 0, BadHTTP 0**, 18 Pro matches across three venues, 43 rounds, zero timeouts, independent local two-player meshes, shareable rival entry, Caldera launch, Foundry obstacles and the three-stage Classic Cup. The main browser and Classic results are separate. The final Classic-only patch did not change either primary bundle.

### Additional visual checks

All 15 models mounted in the primary showroom in the Chromium review. The regular 390×844 bench and the smaller 360×740 and 667×375 layouts fit the sampled standard gear panel. The tuning drawer can scroll vertically on short screens. One manually stopped render loop captured an empty canvas on the first frame immediately after resizing. The following render restored it. Repeat rapid rotation on hardware. No persistent blank view appeared in the normal navigation tests.

[360×740](../review/flagship/garage360.jpg) · [667×375](../review/flagship/garage667.jpg) · [844×390](../review/flagship/garage844.jpg) · [Earned badge](../review/flagship/perfect.png) · [Lock and crest](../review/flagship/clash.png) · [Zenith](../review/flagship/zenith.jpg) · [Wide zenith](../review/flagship/zenithwide.jpg) · [Victory](../review/flagship/victory.jpg) · [Defeat](../review/flagship/defeatwide.jpg)

The result fixtures were captured consecutively, so their in-memory trophy counters include prior inspection results. The screenshots and movie precede a final grammar correction for single wins, medals, counters and locks. The final package was rebuilt with that correction.


## File inventory

Source and generated file changes from the original branch tip through the final application commit are listed below. A means added, M modified and D removed. Vite replaces content-hashed files as a unit. Shader whitespace in generated vendor code was left as emitted by Vite.

```text
M	app/index.html
D	assets/index-CKimKj3J.css
A	assets/index-DESQE2wC.css
D	assets/index-DzLpH5Lz.js
A	assets/index-GKPowBm2.js
A	assets/legacy-BhZFiVgv.css
D	assets/legacy-CobQ75ji.js
A	assets/legacy-DvdrfOSZ.js
D	assets/legacy-VunxyLD1.css
D	assets/three.module-at1eWc4T.js
A	assets/zenith-Cocslk-j.js
M	index.html
M	legacy.html
M	play/index.html
M	scripts/build-pages.mjs
M	src/app/app.js
M	src/audio/crushAudio.ts
M	src/camera/cameraDirector.ts
A	src/camera/sightline.ts
M	src/core/const.js
M	src/pass2.ts
A	src/qa.ts
M	src/render/arena.ts
A	src/render/artInk.ts
A	src/render/artSlots.ts
M	src/render/assetManifest.ts
A	src/render/broadcastFloor.ts
A	src/render/broadcastMarks.ts
A	src/render/broadcastSpirit.ts
M	src/render/cinema.js
M	src/render/gears.ts
M	src/render/postfx.js
A	src/render/showroom.ts
M	src/render/stage.js
M	src/render/venueBatch.ts
A	src/render/venueEffects.ts
M	src/sim/ai/pilot.ts
M	src/sim/combat/signatures.ts
M	src/sim/combat/state.ts
A	src/sim/combat/wear.ts
M	src/sim/combatResolver.ts
M	src/sim/events.ts
A	src/sim/game/career.ts
M	src/sim/game/session.ts
M	src/sim/game/world.ts
M	src/sim/physics/drive.ts
M	src/sim/types.ts
M	src/styles/arcade.css
A	src/styles/fightDeck.css
A	src/styles/flagship.css
M	src/styles/main.css
M	src/ui/actions.ts
M	src/ui/arcade.ts
A	src/ui/fightDeck.ts
M	src/ui/hud.js
M	src/ui/input.js
M	src/ui/overlayBridge.js
M	src/ui/signatureCard.js
M	src/vfx/effects.ts
A	src/vfx/zenith.ts
A	tools/check-art.mjs
M	tools/test-browser.mjs
A	tools/test-career.ts
A	tools/test-handling.ts
M	tools/test-sim.ts
M	tools/test-tactics.mjs
M	HANDOFF_PASS2.md
A	review/flagship/art-slots.jpg
A	review/flagship/before-fight.jpg
A	review/flagship/before-garage.jpg
A	review/flagship/before-title.jpg
A	review/flagship/bench.jpg
A	review/flagship/clash.png
A	review/flagship/cup-launch.jpg
A	review/flagship/cup.jpg
A	review/flagship/defeatwide.jpg
A	review/flagship/finish.mp4
A	review/flagship/garage.jpg
A	review/flagship/garage360.jpg
A	review/flagship/garage667.jpg
A	review/flagship/garage844.jpg
A	review/flagship/home.jpg
A	review/flagship/landscape.jpg
A	review/flagship/launch.jpg
A	review/flagship/perfect.png
A	review/flagship/pit.jpg
A	review/flagship/portrait.jpg
A	review/flagship/replay.jpg
A	review/flagship/royale.jpg
A	review/flagship/select.jpg
A	review/flagship/signature.jpg
A	review/flagship/title.jpg
A	review/flagship/versus.jpg
A	review/flagship/victory.jpg
A	review/flagship/watch-landscape.jpg
A	review/flagship/watch-portrait.jpg
A	review/flagship/zenith.jpg
A	review/flagship/zenithwide.jpg
```

### Phoenix model follow-up

- See [stock alignment and verification commands](GEARBUILDER.md#stock-phoenix-alignment) and [rendered evidence](ANIME_REFERENCE_ANALYSIS.md#garuda-phoenix-visual-comparison). The same public kit drives the showroom and fights. Simulation, saves and moves are unchanged.
- The new kit in `src/render/phoenix.ts` uses five moving or fixed assemblies, including one instanced set of four wheels. `gearKits.ts` routes swapped assemblies, `gears.ts` manages blade strokes and geometry lifetime, and `showroom.ts` sets the starting view. The public model totals 11,380 triangles including all four wheels.
- A recording and rematch run exposed a stale ring-out badge. The replay exit in `src/pass2.ts` now drops the backing bitmap. The orientation check in `tools/test-rivalry-ui.mjs` waits for the canvas resize before sampling the stopped render loop. The pixel assertion is unchanged. The recording, replay, rematch and follow-up duel passed on rerun. `tools/test-eagle.mjs --phoenix` checks both trident joints and mobile presentation.
- TypeScript, standalone build with Pages route checks, simulation, duel, direction, tactics and local adapter checks passed. Sampled Chromium software renders used nine draws on the Phoenix title and twenty during the aerial showdown. These counts do not establish a device frame rate.

### Hackathon model importer

Use the [GearBuilder setup](GEARBUILDER.md) for local ZIP or folder import. The stock model set remains separate from the release. The game stores only the selected model parts locally. The importer, local adapter, render switch and Settings entry are in `src/render/gearPack.ts`, `src/render/localBuilder.ts`, `src/render/gears.ts` and `src/ui/arcade.ts`. The QA-only `turbo.modelIds` getter in `src/pass2.ts` reports which combatants have switched rigs. The local middleware and check in `scripts/` cover 11 stock kits plus two cross-fits. The package files and runtime notices include fflate for ZIP reading.

The model check verified 39 combinations at 120 poses each. `tools/test-gearpack.mjs` exercised folder and ZIP selection, rejection of invalid data, local persistence, removal and combat. A sampled 390×844 Chromium SwiftShader frame used 25 draws for imported Phoenix versus Gaiki. The test routed the standalone HTML into a network-disabled browser. Direct file navigation was blocked by the managed browser. Device frame rate, physical phones and other pack revisions are unverified. The four unmatched machines use their existing castings. The simulation is unchanged.
