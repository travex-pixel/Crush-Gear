# Pass 2 · Gear Fight Circuit

Branch `studio/pass2` starts at `eded030` on main. Implementation commit `1d603c7` includes the generated Pages files. No merge or deployment. See [the pre-implementation audit](ARCHITECTURE_AUDIT.md).

[Gameplay clip](review/pass2.mp4) · [Game screens](review/screens.jpg) · [Portrait](review/pass2-portrait.jpg) · [Landscape](review/pass2-landscape.jpg) · [Roster](review/lineup.jpg) · [Venue studies](review/arenas.jpg) · [Previous edition](review/classic.jpg)

## Play

Use Node 24. Run `npm ci`, then `npm run dev`. For the static edition, run `npm run build` and `npm run preview`. The build writes a standalone dist directory and synchronizes index.html, play/index.html, legacy.html and hashed files for the repository's Pages layout.

- Quick Battle starts in Tobita. Pick a launch line and release Launch or Space in the last 0.30 seconds. The gear launches automatically if you wait.
- **Q / 1** selects Dash. **W / 2** selects Spin. A fresh Spin catches frontal charges most strongly for 0.75 seconds. **E / 3 / Space** calls Surge. Watch for the red attack marker, tap through a lock, or hold to crawl when inverted. Phoenix and Tigeraid can catch the rail once per round.
- **R / 4** uses the equipped move at full Spirit. Watch the battery and self-wear. Trigger within 0.85 seconds of a rival to contest an aerial clash.
- **C** cycles Full, Lite and Tactical. **M** mutes. **P / Escape** pauses. Replay from the pit or results. Use Skip, Space or Escape to return.
- Drag the garage preview to inspect a gear. Select a move, wheels, VT, venue, opponent and format. Build codes contain validated base64 JSON settings. Saves and ladder points are browser-local.
- Singles use a 90-second clock, two wins and a fourth sudden-death round on a tied three-round score. Time decisions favor lower damage. The pit retains 35% of wear, with one 25-point patch. Team matches use three fresh lineups. Royale resolves a single four-way round. Coach automates Surge. Spectator supports half, normal and double speed. Four tournament wins earn 40 points.

## Architecture and provenance

- `src/sim` contains typed gear and arena data, hazards, capsule and pyramid surfaces, directional contacts, 10 Hz pilot decisions, signature sequencing, match flow, tournament and highlights. Combat steps at 60 Hz with a two-step cap. A 256-slot typed event buffer feeds presentation. A 150-snapshot replay ring preserves recent poses and event serials. Playback uses a separate view and pauses the live pit timer.
- `src/pass2.ts` connects the browser, saves, render loop and event consumers. `src/ui/arcade.ts` and `src/styles/arcade.css` implement the touchscreen and desktop HUD. `src/render` batches geometry by moving assembly and instances wheels and contact shadows. `src/camera` handles event priority and framing. `src/vfx` projects pooled effects, track marks and signature illustrations onto the screen. `src/audio/crushAudio.ts` synthesizes motor, impact, crowd, stinger and third-round music layers.
- The roster uses the supplied specification for 12 families and three evolutions. Mach Turbo has no supplied model code. Unspecified chassis names are left blank. Performance values, team combinations, tier opponents, wear carryover, movement details, procedural geometry and stage decoration are interpretations for play. No footage or external art was downloaded. The fonts and Classic assets come from the repository. Classic retains its original tuning, local two-player, share links, cup and replay export via `app/legacy.html`, `src/main.js` and `src/legacySim`.

## Verification at implementation commit

| Check | Result |
| --- | --- |
| npm run check, npm run build | Strict TypeScript and Vite production build passed. |
| npm run test:sim | 100 seeded AI rounds over all 15 machines and five venues, then 100 reproducible reruns. Mean 17.49 simulated seconds. 66 ring-outs, 34 destructions, zero draws. 100 locks, 135 signature starts, 61 flips, 47 recoveries, six super-clashes and five saves. Separate team, royale, sudden death, ladder, pit and replay assertions passed. |
| Contact fixtures included in test:sim | 22 equipped move sequences, six interaction types, Flip-Out, stall, damage KO, Snap Cut and obstacle checks passed. Bench speeds were 13 stock, 15.08 Dash and 15.73 Spike. Rear spin rate reached 2.9 times stock. |
| npm run test:tactics | Garuda Eagle vs tier-two Gaiki on 100 identical seeds per policy. Idle won 4, fixed Dash 30, fixed Spin 28 and a scripted reactive policy 60. These are automated inputs for one matchup. |
| npm run test:direction | Shot priority, camera locks, opening guard, portrait and orientation coverage passed. |
| npm run test:browser | Chromium with SwiftShader and touch emulation. Tested both entries, launch, keyboard, 390×844 and 844×390 controls, garage codes, sound activation, camera, pause, signature, finish, pit, replay, results, rematch, royale and spectator. No page/HTTP errors. Observed 16 WebGL draws in the signature sequence and 26 for four gears in Illusion. Repeated spectator starts retained 24 renderer geometries. |
| npm run test:legacy | Classic matrix of 18 matches, rival link, 2P Foundry and Cup smoke passed. |

The browser tests require Python 3 and Chromium. Set CHROMIUM_PATH if needed. Run them after building. Screenshots go to .playwright-artifacts. The browser suite advances the actual simulation between checkpoints, seeds a full Spirit gauge for the signature check and uses the QA hook at `?qa`. The silent clip samples a seeded Phoenix vs Gaiki spectator round without the HUD. It uses an offline frame clock. The venue and lineup sheets are isolated render studies.

## Performance and open QA

On this CPU-rendered Linux Chromium run, the title test reached the QA hook after 3.13 s including browser automation overhead. Twelve animation-frame intervals at 960×560 averaged 146 ms. Eighteen intervals during the signature at 844×390 averaged 161 ms. SwiftShader was well below 60 FPS. The game limits DPR to 1.75 and steps down resolution under sustained pressure. The substep cap slows play on very slow devices and can limit double-speed spectator playback. The draw counts exclude Canvas and DOM compositing.

Physical phones, Safari, hardware GPU timing, sustained thermal load, long-run memory and a zero-allocation browser profile remain unverified. Some event handlers, HUD formatting, effect callbacks and audio scheduling allocate. The projected effects can overlap HUD text at extreme angles. Audio cues are synthesized stingers without recorded dialogue. The short replay is opt-in. Classic replay exports and 2P remain separate. The current reference is the supplied brief. Exact on-screen likeness and unspecified series details still need art review.

## Antigravity and browser pass

Place replacements in `public/assets/crush-gear/` and restart dev or rebuild. `src/render/assetManifest.ts` discovers installed PNGs and draws them asynchronously into cached procedural canvases. Missing or failed art keeps the fallback. An isolated Vite fixture verified a single replacement in dev and production. The repository contains no generated PNGs in this directory.

| Art | Exact filenames |
| --- | --- |
| Venue panels, 4∶1 | mural-tobita-club.png, mural-manganji-crest.png, mural-illusion-cup.png, mural-asia-cup.png, mural-world-cup.png |
| LED fascia, 4∶1 | banner-stadium-led.png |
| Signature cut-ins, square | spirit-shining-sword.png, spirit-dragon-king.png, spirit-hurricane-bull.png, spirit-fire-spinner.png, spirit-lightning-mirage.png, spirit-tiger-paw.png, spirit-kougessen.png, spirit-misty-strike.png, spirit-heaven-upper.png, spirit-mach-apex.png |
| HUD and impact badges, square | badge-vt-dash.png, badge-vt-spin.png, badge-perfect-launch.png, badge-ring-out.png |

For the next visual pass, compare the garage at front, rear and overhead angles, inspect pyramid clearance and rim shots, verify all replacement art on both entry routes, and repeat portrait rotation and audio recovery on physical phones.
