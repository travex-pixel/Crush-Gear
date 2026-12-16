# The first duel

[Play the offline build](../review/smart/Crush-Gear-Smart-Pilot.zip) · [See the opening and the playable retry](../review/smart/First-Minute.pdf)

Extract the ZIP and open the HTML in a WebGL2 browser. On a new profile tap **Battle** and **Fight**. Garuda Phoenix drives itself. Press **Launch** on gold or hold and release there. Let a telegraphed charge come in, tap **Spin** to dodge, then **Dash** into the opening. Gaiki can guard instead, so watch the cue. Hold **Surge** in locks. Tap **Signature** when charged and in reach. On keyboard use Space to launch and Q, W, E, R for Dash, Spin, Surge and Signature.

## What changed

- Quick Battle shows three targets before launch and live stars in place of empty round pips. They track Perfect Launch, Reversal and Signature Hit for this fight. The picker shows the corresponding lifetime medals from the local trophy book. Losses can earn medals. The Garage still has the full stat view.
- The guided start has a single large launch target. Routes opens the alternative paths. With assistance enabled the last 300 ms of launch time span about 650 ms of real time until the player releases. An early tap gets an ordinary automatic start. Skip Guide and the existing Help → Replay Guide remain available.
- Rookie Gaiki mixes an early roller charge with a guard. Ground arrows show a charge and amber brackets show an exposed rival. The brief YOU marker identifies the player. The cues follow the live simulation. Short musical responses distinguish dodges, counters, saves, launch timing and a usable Signature.
- A real sidestep gives 1.35 simulation seconds to commit a fresh Dash. Hit the same rival cleanly within 1.05 seconds of that input for up to 24 extra Spirit. A block, scrape, cancelled ram or whiff earns nothing. Either side can reverse. Punishes and counters land harder against championship machines. Ordinary impact scaling stays unchanged.
- After eligible Quick Battle losses, **Retry play** reconstructs roughly 1.4 seconds before a missed opportunity. A short practice attempt ends on a successful event, a timeout or a knockout. A successful attempt spotlights the player's machine and identifies the original match winner separately. Rematch starts a fresh fight.
- Only the last eligible match is held in memory. The 32,768-entry frame and input tape takes 576 KiB in typed arrays. It replays from the original seed, loadout, route and launch timing with pose checks. Divergence or overflow disables reconstruction. The practice branch has its own simulation, career and replay. No training win rewrites the original result. Not every loss has a suitable recent cue.

## Evidence

Compared with commit `212b61d` using the same 100 seeds, Phoenix against Rookie Gaiki at Tobita, automatic launch, 450 ms simulated player reaction and decision assist. Timing starts when combat starts. The clock model divides each 60 Hz step by the current assistance rate. It excludes page load, menu decisions, countdown, frame drops, and the results sequence. The study reports the upper middle sample.

| Scripted opening | Baseline | New |
| --- | ---: | ---: |
| Median first guided input | 5.40 s | 3.20 s |
| 90th percentile first guided input | 13.83 s | 8.66 s |
| Median first Signature activation | 23.24 s | 20.00 s |
| Median first Signature contact, among hits | 26.77 s | 23.36 s |
| Fights with a Signature hit | 85/100 | 86/100 |
| Mean assisted fight duration | 67.48 s | 63.30 s |
| Guided wins | 91/100 | 89/100 |

The new guide beat random inputs (73/100), Dash once per second (24/100) and no inputs (31/100). A faster 180 ms response won 82/100. Early inputs can commit a player to the wrong choice. These are simple policies, with room to improve the timing and the jump to Club difficulty. The longest quiet stretches still deserve attention.

## Verification

Run with Node 24 after `npm ci`.

- `npm run check`, `npm run build:standalone` (includes `npm run build`) and `npm run test:sim`. The seeded suite includes 100 AI matches and identical reruns, 44 ring-outs, 53 destructions and 3 flip-outs.
- `npm run test:opener` tests branching, input history, timeouts, manual exit, awards, retries, restoration and rematches. The mixed-frame study reconstructed 73 of 73 losses across five venues. The Session test included 20 exits, 20 unsuccessful attempts and 11 successful rim saves. `node tools/study-opening.ts 100` prints the timing study. Copy that tool into the baseline checkout to reproduce the comparison.
- `npm run test:smart` tests command policies and 400 spectator fights. `npm run test:direction` and `npm run test:presentation` cover cameras, winner and replay consistency, machine motion, pickers and mobile result layouts.
- `npm run test:opener-browser` uses the packaged build and real Playwright touch events at 390×844 and 844×390. It steps between checkpoints, tests a reversal that earns Spirit, reconstructs a ring-out, saves it in practice and rematches. `npm run test:browser` covers the two Pages routes, combat, spectator mode and tournament entry. Screenshots go to `.playwright-artifacts/`.
- The broad browser run reported zero errors and zero bad requests. It ran before the final practice celebration and launch assist refinements. A separate packaged touch run covered the revised sequence. The broad run measured 20 draw calls through the Signature and averaged 1,897 ms between frames there on the shared Chromium software renderer. This was too slow for real-time play on this worker. Tests stepped the simulation between rendered frames. These timings cannot predict hardware FPS. No physical phone test, tracking SDK or external player data was used.

## What to measure with people

Compare the baseline and new build with separate groups of first-time players. Record how many start a fight, respond to a cue, land a Signature within the first minute, rematch after a loss and return the next day. Count unique players, separate assisted practice from real wins, and include people who leave before launch. Check whether they can explain why they won or lost before adding more instructions. No retention multiplier has been established.
