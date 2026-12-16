# Smart Pilot · reviewer guide

Branch `studio/smart-pilot`, based on `d46e15c`. Combat milestone `cbc932b`, roster and Rookie UI `d68fae7`, camera and tuning correction `e8a42d2`. Run `git diff --name-status d46e15c..HEAD` for the complete file manifest. The GitHub Pages branch is unchanged.

[Offline game](../review/smart/Crush-Gear-Smart-Pilot.zip) · [Previous lineup](../review/rivals/roster.jpg) · [Revised lineup](../review/smart/roster.jpg) · [Overhead](../review/smart/top.jpg) · [Rear](../review/smart/rear.jpg) · [Gaiki](../review/smart/gaiki.jpg)

[Phoenix versus Gaiki](../review/smart/showdown.mp4) is a silent 4.67 s capture from the unranked Showdown opener. It samples the live game canvases at 12 frames per simulated presentation second with manual frame stepping. Use it to inspect composition and effects. It does not measure real-time performance.

## First battle

Open the extracted HTML in a WebGL2 browser. For development use Node 24, `npm ci` then `npm run dev`. Select **Battle** and keep Standard. New profiles get Rookie Phoenix vs Gaiki at Tobita. A saved player keeps their configuration. Release on gold, or simply let the motor launch. Watch one highlighted action at a time. The pilot handles approach, escape, repositioning and a last-chance self-righting attempt. You choose when to shift VT, spend battery and unleash a finisher.

| Input | Tactical use |
|---|---|
| Q / 1 · Dash | Catch an opening after a miss, or close on a flank. An early straight charge risks a deflection. |
| W / 2 · Spin | Kick sideways during the late attack window. The timed guard can leave the attacker exposed. |
| E / 3 / Space · Surge | Turn sharply, counter a charge, hold a lock, recover or save a breach with a suitable rear assembly. |
| R / 4 · Signature | Spend full Spirit. A competing signature within 0.85 s can start an aerial duel. Watch battery and self-wear. |

**Skip guide** during launch or from pause. **Help → Replay guide** resets the lesson checklist and starts free practice. Practice and the optional Showdown opener leave career results alone. After three Rookie wins, a win offers Club as an explicit choice. Deliberate play matters much more there.

**Garage → Parts & paint → Motor & chassis** gives percentage changes relative to the machine's stock drive. Torque adds power at a speed cost, Sprint does the reverse. Heavy trades steering and speed for mass. Light trades mass for turning and speed. Test run starts unranked practice. Stock resets the machine. Front and rear swaps remain paired and limited to the two championship builds. The extra decals apply to built-in enamel. Older build codes remain valid.

## What changed

- `src/sim/ai/` plans at 10 Hz using predicted passes, edge clearance, route commitments, pilot traits and command priority. Light machines try an outside lane. Gaiki can guard the middle with its rollers. A stale pursuit switches to interception. The physics clock stays at 60 Hz.
- `src/sim/physics/contact.ts`, `combatResolver.ts` and `combat/wear.ts` sweep rotating groups of discs for the front, wheel hubs, frame and applicable rear parts. Off-centre impulses rotate the gear. Side loads between the wheels reach the bearings. Rapid battery reversals can scrub speed and expose a chassis. A genuine dodge, guard or punish can bypass that penalty.
- `src/render/` revises all 15 built-in machines, including Eagle's helmet and extended sweep, Phoenix's trident and rear blade, Gaiki's diadem and rollers, distinct Bull and Dino evolutions, drill variants and rival castings. The shared wheelbase stays at 0.67 world units. The line-up images were captured during development before the last small trim edits. The two snapshots in the viewer are built-in models, both captured under the same orthographic lens.
- `src/sim/combat/choreography.ts` and `signatures.ts` define 17 techniques across 22 gear and move pairings. The presentation uses `src/vfx/`, `src/camera/` and `src/audio/`. Contact, phase and resource logic stay in simulation. The sword dive, kinetic return, plough, drill, saw and dragon paths have different impact or miss conditions. Audio distinguishes impacts on wheel, front, rear and chassis. Highlight playback retains the hit parts and spin orientation.
- `src/ui/`, `src/styles/guidance.css`, `src/pass2.ts` and `src/sim/game/` share legal action prompts, practice, persistent settings, workshop stats and post-match hints. The camera accounts for projected build reach and checks both subjects over the bank. [Before the correction](../review/smart/obstructed.jpg) · [After](../review/smart/rookie-prompt-wide.jpg) · [Portrait](../review/smart/rookie-prompt.jpg) · [Workshop](../review/smart/rookie-tune-wide.jpg).

## Verification

All counts below are automated. No physical phone or independent human playtest was available. Seeds, timing and policies are recorded in the test sources.

| Test | Observed |
|---|---|
| `npm run test:smart` | 1,000 first rounds. Six 100-round Phoenix groups and 400 AI roster rounds over five venues. The AI roster split 196–204 with a 22.99 s mean. |
| `npm run test:duel` | Mixed venues and tiers, 100 rounds per policy. Phoenix won 39 AI rounds, 52 random and 86 tactical. AI mean 49.24 s, 48 super clashes in 42 rounds. |
| `npm run test:tactics` | Paired roster test won 93/120 with deliberate inputs and 80/120 with random ones. Flank, wear, reach and punish assertions passed. |
| `npm run test:sim` | 100 seeded AI rounds and 100 identical reruns. 44 ring-outs, 53 destructions, 3 flip-outs. Team, royale, career, pit, replay, decision assist, every move's hit/miss/cleanup, 51 wheel/build profiles and pilot priority passed. |
| `npm run test:models` and GearBuilder checker | 15 stock and 2 hybrid geometry checks. Local adapter checked 39 configurations × 120 poses, four paint settings, moving assemblies and grounded axles. |
| `node tools/test-gearpack.mjs` with a local GearBuilder checkout | Invalid pack rejection, folder and ZIP import, reload, removal and Phoenix versus Gaiki combat passed. |
| `npm run test:direction` | Event priority, mode locks, portrait coverage, finite camera and delayed launch over the near rail passed. |
| `npm run check`, `npm run build:standalone` | Type checking, production build, root and /play/ resource parity and standalone packaging passed. ZIP integrity checked, HTML byte-matched. |
| `npm run test:browser` | Both static routes. Errors 0, BadHTTP 0. 8–27 sampled calls, 33 geometries at launch and rematch, 33 at three spectator checkpoints. |
| `node tools/test-rivalry-ui.mjs` and `node tools/test-rookie.mjs` | Offline touch, Showdown, invitation, replay, clip export, rematch, guide skip, drive tuning, practice and cut-ins. Full route test preceded the final camera and bench adjustment. Retested the adjustment with the Rookie test and direction suite. |

The 100-seed Rookie comparison used automatic launch with no perfect bonus. Phoenix won 28 hands-off, 29 with Dash once per second, 76 with five random commands per second, 91 following suggestions with a simulated 450 ms response, and 88 with a 180 ms response plus one draw. Timing alone does not ensure victory. The earlier hands-off Rookie run won 7 and opened with 98 locks. Now 9 opened with locks. The fraction of contacts within 750 ms of the preceding contact fell from 624/2,141 to 597/3,551. The automated policy reads the simulation prompt directly, so display latency, attention and human motor accuracy are absent.

**Remaining risks.** Hands-off Rookie rounds averaged 80.94 s versus 56.12 s following the guide. The higher Club tier was punishing at zero hands-off wins in 100. Long stretches without a direct impact or lock still occur, including an 18.82 s gap in the guided sample. This metric excludes glancing grinds, dodges and cut-ins. Simplified disc sweeps approximate articulated tips, particularly during rapid spins. Real hardware profiling and testing with new players are still needed. No claim of frame-perfect anime matching or conversion to actual player retention is made.

Chromium used software SwiftShader on a shared four-core runner, including other concurrent work. The title sample at 960×560 took 23,728 ms to reach the harness and averaged 2,060 ms per animation frame. At 844×390 through the signature the average was 1,526 ms. Those results are very slow. The browser checks explicitly advance the simulation between rendered checkpoints. They establish control and rendering coverage. Smooth 60 FPS and long-run memory stability remain unverified. Both 390×844 and 844×390 are emulated.

## Review shortcuts

Use `?qa=journey` to start fresh, `?qa=perfect`, `?qa=lock&contacts=1`, `?qa=sword`, `?qa=dragon`, `?qa=showdown`, `?qa=rim`, `?qa=zenith`, `?qa=victory`, `?qa=defeat` and `?qa=spectator`. QA mode skips saved preferences. Use `?qa=duel&contacts=1` for live shapes. Gold marks the nose, cyan the wheels, white the frame and pink the rear. Run `node tools/compare-smart.mjs` after a build to produce the interactive before/after viewer in dist.

[Reference inventory](ANIME_REFERENCE_ANALYSIS.md) · [GearBuilder sources and import instructions](GEARBUILDER.md) · [Synth audio](AUDIO.md). The supplied image sheets, user descriptions and photos guide the adaptations. No full footage or audio was obtained. The optional 20 PNG files are absent, so the game renders procedural broadcast art. The GearBuilder developer's permission is reported by the project owner. The optional local pack covers 11 identified machine groups at revision 4c83dca. Third-party disc assets remain outside the download. Further roster expansion, unrestricted mix-and-match assemblies, an AI tournament bracket and exact audiovisual matching are deferred.
