# Circuit roster

The garage has **27 machines**. All 23 stock body slots in [CGT GearBuilder at 4c83dca](https://github.com/bluenoise-paladin-j/CGT_GearBuilder/tree/4c83dca6b914463043397b2214c4c4a4389c8cec) now have playable counterparts. Four previously playable machines have no verified match there. This is a specific game catalogue. The anime and toy lines may contain other machines.

The original 15 save indices are unchanged. Slots 15–26 hold the additions below. [GEARBUILDER.md](GEARBUILDER.md) covers the full mapping, source attribution and optional local models. The roster itself requires no disc files.

## Stock data and interpretation

I checked the English nameplates against the stock loadouts returned by GearBuilder’s `js/rules.js` and the part and model tables read with `js/data.js`. Stock uses wheel part 49, front part ID equal to body ID plus 25 and chassis ID 23 (Normal) or 24 (VT) according to body fit. The totals below include all four parts. Attack and guard pairs list Dash first, then Spin.

| Body | Nameplate | Chassis | Stock front | Attack | Guard | Weight | Speed |
|---|---|---|---|---:|---:|---:|---:|
| 5 | Garuda Eagle (Yuuya) | Normal | Peak Sword (Y) | 60/60 | 45/45 | 60 | 55 |
| 8 | Suzaku | VT | Twin Blade | 45/65 | 30/30 | 60 | 44 |
| 9 | Tentacle | Normal | Octo Whip | 43/36 | 35/46 | 55 | 43 |
| 10 | Thunder Stag | Normal | S Crusher 1 | 65/31 | 31/31 | 52 | 50 |
| 11 | Wild Griffon | Normal | S Crusher 2 | 27/65 | 33/35 | 52 | 45 |
| 12 | Cutie Zebra II | Normal | D Cutter 1 | 55/28 | 60/35 | 47 | 65 |
| 13 | Cutie Tiger II | Normal | D Cutter 2 | 28/55 | 35/60 | 47 | 65 |
| 14 | Aero Kaiser | VT | Silver Blade 1 | 38/62 | 30/32 | 70 | 35 |
| 15 | Shoukou | VT | Silver Blade 2 | 67/36 | 37/30 | 82 | 40 |
| 16 | Break Burn | VT | Silver Blade 3 | 55/55 | 37/37 | 75 | 35 |
| 17 | Kaiser Turbo | VT | Silver Blade 4 | 65/30 | 30/30 | 55 | 40 |
| 18 | Blitz Vogel | Normal | Eisen Schnabel | 70/30 | 40/40 | 60 | 55 |

These totals inform the playing style. The arena uses its own speed, mass, steering, power, contact shape and AI decision rules. Dash and Spin commands remain available on every chassis. Yuuya shares Eagle’s sword contact shape because the stock assemblies share group 66. The local HUD uses the project spelling Beak Sword. The two Crushers share a jaw shape with different lift and hook responses. The two Cutters share a punch with separate chassis deflectors. The four Silver Blades share a narrow contact profile. The Octo Whip has the widest diagonal reach and a gap between the two outer tips. Contact proxies approximate the sweep of the attachments at rest.

## How to fight the new machines

Window B refers to the supplied PS1 ultimate stills. The assignments below are playable interpretations. The images establish visible motifs and some callouts. They do not confirm every pilot, official translation, pairing or frame timing.

| Machine | Signature | Window B | Tactical response |
|---|---|---|---|
| Yuuya’s Eagle | Shining Sword Breaker | 6:30–7:10 | Dodge after takeoff. The dive commits early and has a long landing. |
| Suzaku | Dead Attack | 5:25–5:55 | Back away from the first sweep. Each follow-up needs another contact. |
| Tentacle | Eightfold Tide | 6:00–6:25 | Escape the pull before its outer hooks reach your wheels. |
| Thunder Stag | Super Straight Dash | 7:15–7:40 | Cut across the line. A straight charge into the jaws can get flipped. |
| Wild Griffon | Griffon Fang | 7:45–8:15 | Fight near the center. A hooked flank can throw you into the rail. |
| Cutie Zebra II | Beauty Crush | 8:20–8:45 | Brace under its vault to limit the launch. |
| Cutie Tiger II | Beauty Break | 8:50–9:15 | Leave the spiral before it cuts forward. |
| Aero Kaiser | Spin Trick Screw | 9:20–9:45 | Wait through the lateral feint before committing to a dodge. |
| Shoukou | Crimson Uplift | 9:50–10:20 | Brace against the lift and punish the slow recovery. |
| Break Burn | Big Viper Attack | 10:25–10:50 | Leave its attack lane as soon as the seal forms. |
| Kaiser Turbo | Turbo Inferno | 10:55–11:25 | Avoid the first pass. The attacker pays 28 battery and 22 damage on activation even if all three hits miss. |
| Blitz Vogel | Meteor Beak | 3:25–3:50 | The thin thrust is fast but locks early. Dodge across it. |

**Eightfold Tide, Crimson Uplift and Meteor Beak** are original labels. Spin Trick Screw is a reading of the small 9:30 callout. Beauty Break follows the reference index, though the Japanese at 8:55 may read Cutie Break. Verify both before claiming official spellings. The game compresses cinematics into six phases and reuses existing trajectory and spirit effects with individual contact requirements and recovery times. An attacker can miss or lose to a counter.

Yuuya’s name comes from the stock nameplate. Satoru Todoroki’s assignment to Kaiser Turbo draws on the cropped “Satoru To…” winner graphic at B 11:25 and the existing pilot roster. His team assignment and Yuuya’s team and surname use project continuity. The ten **Circuit Guest** pilots are original callsigns with original dialogue. The expansion leaves unverified toy codes empty.

## Reproducible checks

Run `node tools/test-model-scale.ts`, `node tools/test-contacts.ts` and `node tools/test-signatures.ts` for model reach, component contacts, hit and miss behaviour, phase progression and 3D effect buffers.

Run `node tools/study-roster.ts` for every pairing in spectator mode, with both slot orders at each of four tiers. The seed and arena stay fixed within a mirrored pair. This gives 2,808 first rounds and 208 appearances per machine. A connected move is counted once even when it makes several contacts. A clash without a named impact does not count as a connection. Supply an integer seed offset to repeat on another sample. These results describe AI play and cannot establish player skill, preference or retention.

### AI balance snapshot

The geometry suite passed 29 builds including the two hybrid assemblies. The contact suite passed 87 wheel profiles and the Octo Whip lane and diagonal reach regression. The signature suite passed all 34 gear and move combinations covering 28 named techniques.

| Seed offset | Mean sim seconds | Destruction | Ring-out | Flip-out | Draw | Wins by slot | Added kits, win range |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 23.34 | 1,669 | 1,067 | 61 | 11 | 1,409 / 1,388 | 38.9–59.6% |
| 501 | 23.19 | 1,643 | 1,092 | 61 | 12 | 1,359 / 1,437 | 34.6–60.6% |

A preliminary run found Kaiser Turbo winning only 56 of 208 rounds. The adjusted machine has slightly higher speed and mass and an adaptive pilot. It won 87 and 83 rounds in the final samples. Heavy machines remain strong. Beo Fenrer led the first sample at 66.3% and Raging Bullet led the second at 70.7%. Thunder Stag and Blitz Vogel need particular attention in human tests against them. The Phoenix and Gaiki rates across all opponents were 42.3% and 47.1% at offset 0, then 50.0% and 57.2% at offset 501.

Garuda Eagle’s mass increased from 1.00 to 1.06 after an early 32.7% result. Several other rules changed during tuning. To isolate mass, I also reran just Eagle’s pairings with each mass under the final rules. Both versions won 81/208 at offset 0. At offset 501 the original won 77/208 and the heavier version 74/208. These samples show no clear advantage from the mass change alone.
