# Phoenix vs Gaiki • reference review

Baseline is `4718b34` on studio/flagship, including [rendered frames](../review/flagship) and [KO clip](../review/flagship/finish.mp4). Read REFERENCE_INDEX.md and inspected the 13 sheets from Crush_Gear_Video_Reference_Pack.zip before implementation. These were reference stills only. No video streams, dialogue or audio were supplied or fetched. The pack and its overlays are excluded from the build.

## Smart Pilot follow-up

The [current handoff](SMART_PILOT.md) and [move definitions](../src/sim/combat/choreography.ts) cover 22 combinations. The submitted Phoenix, Eagle and Gaiki images anchor the profile changes. Reference A around 5:02–5:05 and 5:27–5:30 informed optional reaction prompts over live combat. The player can hold a lock, counter or sidestep a charge, punish a recovery, or answer a signature. The pilot continues to steer with no input.

B around 0:12–0:45 and 6:32–7:10 informed the wing, bird and sword motifs. Around 2:33–3:20 the dragon, rings and seal informed Gaiki's sequence. B around 0:50–1:20, 1:25–1:55 and 2:00–2:20 informed the vortex, fire and drilling treatments. The timing, physics, three-head variation, pilot text and simultaneous showcase are game interpretations. Palette resemblance alone cannot assign a machine or a move to a PS1 clip. Check the original video frames for alignment, joint travel, contacts, shot lengths and sound onsets in the next pass. No audiovisual samples were extracted.

## Observation matrix

| Source and approximate time | What is visible | Gap in the baseline and design response |
|---|---|---|
| A gameplay_overview_1, 0:08–0:25, 0:48–1:20 | Separate gauges, portraits, sparks and abrupt camera changes | Keep damage, spirit, battery and live RPM. Give the pilots reactions and make glancing contact read as a scrape. |
| A launch_and_pilots, 0:19–0:44 | Opposing poses at 0:26, Ready/Go, isolated radial machine reveals at 0:35–0:38 | The opening had a static VS overlay. Aim for a fast face-off into a controllable release. The edited montage does not establish exact launch timing. |
| A gameplay_overview_1, 1:28–1:56, 2:00–3:55 | Green technical grid, rotating parts, comparison graph, countdown, reactions, cylindrical energy | Take the machine apart in the showroom, give parts trade-offs and separate their effects from decoration. |
| A gameplay_overview_2 and interactive_battle, 4:16–6:12 | Ground sparks, arcs, Block/Dodge at 5:02–05, side hubs at 5:22, levels and ultimate at 5:27–30 | Make timing legible during continuous play. Preserve one-thumb controls. Racing footage around 4:00 is unrelated. |
| A gameplay_overview_2/3, 6:16–8:24 | Sword silhouette, bird, defeat, face cuts, arena preview and banked contacts | Return to the physical arena and show the outcome. |
| B ultimates_overview_1 and sword_sequence, 0:12–0:45 | Flash at 0:16, long blade reveal from 0:22, green gem at 0:27, blue approach, gold bird at 0:37, machine and airborne reaction | The old effect was a brief painted callout with a trail. Give the blade, jewel, bird and flight their own depth. |
| B ultimates_overview_1, 0:50–2:20 | Sweeping vortex, burning rings, lateral spark fan | Distinguish rotation around an axis from linear acceleration. Do not infer body IDs from colour. |
| B ultimates_overview_2 and dragon_sequence, 2:33–3:20 | Ice dragon at 2:40, white spiral at 2:52, lattice at 2:55, overhead gold diagram at 3:01, amber rise and vertical shaft at 3:10 | Contrast an orbiting, rising attack with the sword's direct line. |
| B ultimates_overview_2/3, 3:25–6:25 | Pyramid field, pale bird and pink trail, white rush, Dead Attack contacts, green speed field | Colour alone cannot establish move ownership. No new roster assignments. |
| B ultimates_overview_3/4 and eagle_sword_variant, 6:32–7:11 | A different cowl and nose at 7:00, similar blade, feather trail, opponent tumbling in radial light | Keep separate vehicles. No claim that the samples identify a retail model number. |
| B ultimates_overview_4, 7:15–9:45 | Super Straight Dash, Griffon Fang, Beauty Crush/Break, electrical rotation | Separate approach, lift, edge sparks and tumble. |
| B ultimates_overview_5, 9:50–11:25 | Repeated contacts, Big Viper Attack field, Turbo Inferno rotation and flip | Use actual weapon contact to trigger the decisive burst. |

## Evidence boundaries

A is an edited Play & Talk review (8:40), sampled every 8 seconds in overview. B is All Characters Ultimate Attacks (11:34), sampled every 5 seconds. Close sheets span 1–2.5 seconds between samples. Frame timing, unshown transitions, source sound and exact English move translations remain unverified. The two-way spirit showdown is an original gameplay interpretation.

Inspected [GearBuilder](https://github.com/bluenoise-paladin-j/CGT_GearBuilder) at `4c83dca6b914463043397b2214c4c4a4389c8cec`. Its README attributes the entire game directory to the PlayStation disc. The user's permission covers bluenoise-paladin-j's own implementation. It does not establish redistribution rights to Sunrise/Bandai models, containers, textures, executable, character art or audio. GearBuilder's rules use body + 25 for the weapon and chassis 22 + fit. In this catalogue Phoenix is 19/24/44/49 and Gaiki 4/24/29/49 (body/chassis/weapon/wheel). English part labels Peak Trident and Dragon Claw differ from this project's series terminology. The model codes CGW-06S/S and CGX-05WR and move labels Shining Sword Breaker and King of the Dragon Fighters come from the supplied brief. They are not authenticated by the model parser.

## Next video pass

With the full files, align first input, pose, camera cut, axle acceleration, weapon contact, hit-stop, launch and landing frame by frame. Check the 0:27 and 6:50 jewel cuts, 0:39 and 7:00 front assemblies, the 2:35 move caption, direction of the helix and transition from 3:01 seal to 3:10 beam. Verify actor names against menus. Separately log audio transients, motor pitch ramp, music ducking, voice cues, silence and impact tails. No audio or art should be extracted for redistribution without clearance.

## Play this branch

Use Node 24. Run `npm ci`, then `npm run dev` for Vite. To test the deployable files run `npm run build` and `python3 -m http.server 4173 --bind 127.0.0.1` from the checkout. Both [root](http://127.0.0.1:4173/) and [play](http://127.0.0.1:4173/play/) resolve the same compiled application. The separate Classic entry still has the local two-player mode. No merge or deployment is part of this pass.

A fresh **Battle** opens on Phoenix against Gaiki. Existing saves remember the previous machine. Choose either headliner to pick its counterpart. **Watch** allows both machines to drive themselves. To reproduce the Manganji encounter without changing saved progress, use [the intro fixture](http://127.0.0.1:4173/?qa=intro). The ordinary first quick match stays in Tobita.

- Release Launch or Space in the final 0.30 s on gold. A perfect start adds 15 Spirit and 15% launch RPM. The fight starts automatically if untouched.
- Q or 1 commits to Dash. W or 2 shifts to Spin. Use Spin to brace, then time it for the indicated escape lane. A missed commitment opens the other machine to attack.
- E, 3 or Space uses Surge. Counter a nearby charge, hold in a lock or when inverted, or tap to hook an eligible rear assembly onto the rim.
- R or 4 invokes the equipped signature at full Spirit. Initiating both within 0.85 s starts the contested aerial move. Hold Surge for pressure, then release and tap on gold for the timing bonus. The contribution from repeated presses is capped. Either fighter can win. A narrow loss at centre can be survivable.
- C cycles Full (Anime), Lite (Player) and Tactical. P pauses, M mutes, H hides the spectator HUD. The settings panel offers assisted or real-time decisions, reduced movement, reduced flashing and haptics. Assisted decision time slows **both** sides during readable threats in player rounds only.
- In Garage choose **Parts & paint**. Drag and pinch, or drag and double-click. Assemble or explode the kit. Cross-fitting trades 9% speed for 9% power or vice versa, changes mass, turn, contact profile and rear-save eligibility. Colour is cosmetic. Tune handles tyres, VT and move selection. Export a build code before experimenting or use Restore stock. Old build codes default to stock paint and weapon assembly.

## Implementation map

| System | Entry points and boundaries |
|---|---|
| Source compatibility | [GearBuilder notes](GEARBUILDER.md), local-only Vite middleware, src/render/localBuilder.ts, gears.ts, gearGeometry.ts, gearKits.ts. No runtime dependency on the source site. The public castings differ visibly from the optional stock PS1 models. |
| Duel rules | src/sim/game/world.ts detects the two roster IDs in either order. ai/pilot.ts, combatResolver.ts, physics/contact.ts, physics/drive.ts, combat/state.ts and combat/signatures.ts handle flanks, pressure, threats, bracing, wear, impulses and recovery. Other matchups retain shorter balance. |
| Attack registry | src/sim/combat/choreography.ts supplies tunable phase lengths, arc and reach constraints and cue landmarks. Phoenix's dive and Gaiki's coil or sweep lock a trajectory before the strike. Damage requires actual contact. A miss exposes the attacker for 0.85 s. The 3.2 s showdown converges from actual starting positions. |
| Presentation | src/camera/championship.ts holds cut fractions. cameraDirector.ts handles framing and lens locks. src/vfx/spiritShapes.ts and spirits.ts generate moving 3D facets, feather trails, blade, articulated serpent, lattice and seal. effects.ts handles sliding streaks, confirmed bursts and flashes. The camera and VFX read phase fields so recorded poses can be viewed again. |
| Audio | [Cue list and replacement instructions](AUDIO.md), src/audio/audioManifest.ts and crushAudio.ts. All new sounds are synthesized. |
| UI and persistence | src/ui/pilots.ts, arcade.ts, fightDeck.ts and the corresponding CSS. The vector portraits and short English lines are original interpretations. Other teams use a generic helmet. src/pass2.ts binds input, accessibility preferences, preview and scene changes. src/render/showroom.ts handles inspection. src/sim/game/workshop.ts, tournament.ts and session.ts create and validate hybrid builds without mutating stock definitions. |

### QA entry points

Append these parameters to the built root or play page. Named QA fixtures isolate local saves. They are staged inspections, not proof of natural event frequencies. Use `turbo.resumeFixture()` to release a held moment, or `turbo.inspectFixture('showdown')` to load another pose. Use ordinary URLs for player progression.

| Query | Check |
|---|---|
| `?qa=journey`, `?qa=intro`, `?qa=duel` | Fresh carousel, animated versus or immediate launch |
| `?qa=perfect`, `?qa=lock`, `?qa=rim` | Real release handler, Manganji lock, Phoenix save window. Tap Surge in the rim fixture. |
| `?qa=sword`, `?qa=phoenix` | Blade reveal and golden bird |
| `?qa=dragon`, `?qa=gaiki` | Ice coil and overhead seal |
| `?qa=converge`, `?qa=showdown` | Dual approach and the playable contact beat |
| `?qa=zenith` | Staged ring-out, floodlight and badge |
| `?qa=victory`, `?qa=defeat` | Completed seeded rounds with the original Eagle test pair, replay and instant rematch |
| `?qa=spectator` | World Cup broadcast in either orientation. Use the telemetry control for individual part wear. |

### Measured gameplay

Runnable benchmark in `npm run test:duel`. Each condition uses 100 seeds starting at 2026 in increments of 12463, cycling all five venues and four difficulty levels. Times exclude launch. The measurement of wall duration assumes ideal presentation ticks and does not include rendering overhead.

| Phoenix against Gaiki, AI on both sides | Baseline | This pass |
|---|---:|---:|
| Average simulated round | 14.6 s | 38.62 s |
| Mean elapsed time at ideal 60 Hz | 15.3 s | 40.31 s |
| Median first contact, lock or cast | 0.5 s | 0.57 s |
| Median first cast | 8.9 s | 10.1 s |
| Ring-outs / destruction | 68 / 32 | 19 / 81 |
| Phoenix wins / Gaiki wins | 57 / 43 | 50 / 50 |
| Aerial contests | 10 | 27 |
| 95th percentile longest gap between salient events | 5.0 s | 6.5 s |

Deliberate Phoenix inputs won 77 of the paired 100, random inputs won 50. Both policies issued a command every 200 ms without perfect launch. This demonstrates a measurable opportunity for timing. It does not measure human response or enjoyment. The new championship favours destruction, with long quiet stretches still possible. Recheck the rail margin and damage multiplier after human playtesting.

## Review evidence

Branch `studio/anime-showdown` separates the observation matrix (`5f609e7`), model pipeline (`60f1d97`), combat (`6bdd684`), presentation and workshop (`5d91c6a`) and Pages build (`7cef392`). Use `git diff --stat 4718b34..HEAD` for the complete file list.

- [Home](../review/showdown/title.jpg) · [Face-off](../review/showdown/versus.jpg) · [Release](../review/showdown/launch.jpg) · [Portrait](../review/showdown/portrait.jpg) · [Landscape](../review/showdown/landscape.jpg)
- [Blade](../review/showdown/sword.jpg) · [Bird](../review/showdown/phoenix.jpg) · [Ice coil](../review/showdown/dragon.jpg) · [Seal](../review/showdown/gaiki.jpg) · [Convergence](../review/showdown/converge.jpg) · [Surge timing](../review/showdown/showdown-p.jpg)
- [Weapon lock](../review/showdown/lock-p.jpg) · [Rim save](../review/showdown/rim.jpg) · [Workshop](../review/showdown/workshop.jpg) · [Cross-fit](../review/showdown/parts-wide.jpg) · [Broadcast](../review/showdown/spectator1.jpg)
- [New 8.6-second reel](../review/showdown/showcase.mp4). The earlier [finish clip](../review/flagship/finish.mp4) focuses on an impact and the KO. This reel shows the sword rising above the gear, the bird following its dive, the dragon coiling up to the seal and both machines closing to a single point before separating. It combines three staged activations. It samples actual WebGL and effects canvases every six simulation ticks at 560×316, 10 fps, with sound and HTML controls omitted. The clips cover different exchanges. Use the playable version for input, pacing and audio.

### Automated verification

- Node 24 passed `npm run check`, `npm run build`, `npm run test:sim`, `npm run test:tactics`, `npm run test:duel` and `npm run test:direction`. The general simulation averaged 17.59 seconds in 100 rounds plus 100 deterministic repeats, with 60 ring-outs and 40 destruction KOs. Separate cases exercised team and royale, all 22 move sequences, replays, custom kits and 13 presentation checkpoints. The mixed-roster tactics test scored 100 deliberate wins versus 55 random wins across 120 paired starts.
- `npm run test:browser` passed on the static build for both routes. Errors 0, BadHTTP 0. Chromium checked 390×844 and 844×390, including deck clearance, portrait camera coverage, replay, rematch and spectator. The four commands met the 64 px minimum. Launch, rematch and three spectator runs each reported 32 renderer geometries. The highest sampled draw count was 26 in Royale. These counts are limited indicators of stability. No long-session GPU memory profile or physical phone measurement was available.
- The first Classic run timed out while checking the Foundry launch during concurrent capture. The unchanged `npm run test:legacy` suite passed on rerun, including 18 Pro matches, Caldera, two-player Foundry, Cup and the Classic entry. Errors 0, BadHTTP 0. Run the two browser suites separately on shared software renderers.
- The optional adapter passed its isolated check across 12 kits and 1,440 poses. Front, rear, side, overhead and oblique source views were inspected locally. All review files here show the redistributable project kits.
- `node tools/check-art.mjs` found **0 of 20** original Gemini PNGs in the asset directory. The existing mural, badge, banner and cut-in generators filled all slots. No source frames, disc material or video sound are in these builds.

| Chromium software WebGL | Previous capture | Current capture |
|---|---:|---:|
| Title ready at 960×560 | 27.11 s | 19.79 s |
| Title mean frame interval, 12 samples | 4591 ms | 2030 ms |
| Signature mean frame interval at 844×390, 18 samples | 1030 ms | 1528 ms |
| Sampled signature draws | 16 | 19 |

CPU contention varied between runs. Software rendering was too slow for real-time judgement, and the signature became more expensive. Check frame pacing, touch reaction time, battery and audio on physical phones before release. The 60 Hz simulation rate and the reel's playback speed give no guarantee of display performance. No human playtest or fan feedback was obtained.

### Scope for the next iteration

The flagship kits support linked front and rear assemblies, stock restore, tyres, VT bias and four finishes. Independent chassis, rear-only changes, decal editing, an extended cutscene mode, a separate training arena and unattended tournament brackets remain open. Other pilots share a helmet graphic. The live camera cycles three director preferences with automatic shot choices and spectator framing. Free inspection is confined to the showroom. The high-speed dive can put the beating wings near the frame edge. Check that composition in motion against both videos before tuning the wider roster.

### Single-file download

Use `npm run build:standalone` to produce `dist/Crush-Gear-Showdown.html`. It embeds the current main application, fonts, styles and [runtime notices](../assets/NOTICE.txt). The separate Classic game and its challenge redirect stay in the normal build. The optional packager will stop if it finds external PNG artwork until that artwork can be embedded too. The normal Vite and Pages builds retain their progressive artwork loading.

The cloud browser blocked direct file navigation. An offline Chromium context received only the single HTML response through a local Playwright route. A scripted check with `?qa=journey` tapped Battle and Fight in portrait, released on the perfect window, exercised keyboard commands and advanced three matches at fixed ticks to results in 33.4, 35.25 and 36.22 simulated seconds. Both sides recorded wins. The run also opened the spectator fixture with zero page errors or failed requests. This verifies the packaged content independently of a file manager's launch behaviour.

The separate [offline first-run check](../tools/test-standalone.mjs) also passed without a query string, QA hooks or manual simulation steps. Run `node tools/test-standalone.mjs` after the standalone build. It checks for accidental external requests, taps through to Phoenix versus Gaiki, uses Space at launch and verifies all four live buttons.

### Garuda Phoenix visual comparison

The later user-supplied anime still and painted toy turnaround add a closer view of the face, flanks and rear. The red eye, three black slots, white forehead and blue and gold side panels are visible in both. The toy angles clarify the individual silver drums, four gold claws, recessed green lens and low rear blade. The gold is brighter on the painted toy. The new public model uses the toy for side and rear shapes and the still for contrast. It has no new footage or timing claims.

[GearBuilder verification](GEARBUILDER.md#stock-phoenix-alignment) confirms the stock IDs and explains the independent model. Compare the public [mobile title](../review/rivals/phoenix-home.jpg), [selection](../review/rivals/phoenix-wide.jpg), [opening exchange](../review/rivals/phoenix-fight.jpg) and [aerial duel](../review/rivals/beat.jpg). Recheck the trident stroke rate, wheel phase under load and weapon contact timing against future footage.
