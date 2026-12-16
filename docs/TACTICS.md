# Tactical Circuit

**Keep the four commands in fixed positions.** Let players decide what to save, when to commit and how to answer a rival. Reactions need to be available when the machine needs them. A draw system makes more sense for optional choices before a fight, where players have time to compare trade-offs.

[Illustrated field guide](../review/tactics/Field-Guide.pdf) · [Roster, stock references and matchup advice](ROSTER.md) · [Offline game](../review/tactics/Crush-Gear-Tactical.zip)

## v3.1 Rookie and balance update

Quick Battle introduces Dash and Spin, Surge at the second fight’s first lock, then Signature in fight three. Each lesson gives both pilots the same available moves. With finishers unavailable, both take increased contact damage. A pilot brakes and cuts across a missed pass. A hard deflection now registers as an impact, including when the hubs slide. A light scrape still registers as a grind. This classification contributes to the shorter measured gaps. No contact is forced.

Run `npm run test:smart` in Node 24. Each cell uses 100 Phoenix versus Gaiki rounds at Tobita per policy, with automatic launches. The guided policy responds after 450 ms of modelled reaction time. Mean and gap use simulation time between direct hits or locks.

| Rules | Idle wins | Guided wins | Guided mean | Max gap |
|---|---:|---:|---:|---:|
| Previous Rookie on 83c89ee | 22 | 88 | 56.58 s | 20.75 s |
| First fight | 16 | 98 | 40.75 s | 4.83 s |
| Second fight | 15 | 99 | 42.09 s | 4.92 s |
| All commands | 20 | 89 | 38.21 s | 5.55 s |
| Club | 1 | 69 | 32.94 s | 6.85 s |

In [900 additional guided fights](../review/tactics/results/holdout-31.txt) on seeds `930207 + i * 65173`, four gaps exceeded six seconds. The longest was 6.73 s. These included successful dodges and recovery. See [the main run](../review/tactics/results/rookie-31.txt). This measures bot behaviour, not human win rates.

### Pairing study

Run `node tools/study-balance.ts 2 all` to mirror all 351 pairings across four equal tiers. The 5,616-round screen identified 142 pairs outside 35–65% before and 95 after. Sixteen rounds per pair has high sampling noise. The [validation runs](../review/tactics/results/balance) use 20 independent cycles starting at cycle 30, 160 rounds per pair with equal representation at all four tiers. Wins count one point and draws half. The old extremes all improved. The new extremes below are from a wider pool of 106 flagged pairs. Ten still missed the range, as did 82 of 424 individual 40-round tier samples. This does not certify balance across every pairing.

| Five worst original pairs | Before | After |
|---|---:|---:|
| Raging Bullet vs Stealth Jiraiya | 75.31% | 52.50% |
| Griffon vs Black Garuda Eagle | 73.75% | 53.13% |
| Beo Fenrer vs Shooting Mirage | 71.88% | 49.38% |
| Yuuya vs Garuda Eagle | 71.25% | 58.75% |
| Yuuya vs Stealth Jiraiya | 71.25% | 55.63% |

Beo Fenrer vs Break Burn tied at 71.25% and fell to 63.13%.

| Five worst after tuning | Score |
|---|---:|
| Cutie Tiger II vs Break Burn | 74.38% |
| Cutie Tiger II vs Gaiki | 70.00% |
| Suzaku vs Raging Bull | 68.75% |
| Tentacle vs Kaiser Turbo | 67.50% |
| Cutie Tiger II vs Raging Bull | 66.88% |

Aero Kaiser and Yuuya each scored 66.88% against Break Burn. Increasing mass transfer further improved some of these pairs but raised Rookie hands-off wins or lengthened contact gaps. The release favours the first five minutes.

## Earlier Tactical Circuit study

## What prompted the change

The old lock awarded another impulse every 110 ms. Blindly cycling VT and steering commands could repeatedly override the pilot. The player who attacked at every opportunity got free Spirit even on an empty Snap Cut. In the old Rookie benchmark, tapping at random beat Gaiki in 73 out of 100 trials. A player could win without learning what worked.

The supplied PS1 sheets for reference A show pilot and machine pairings, gauges and a countdown with Block and Dodge at about 05:02–05:05. Move levels and a finisher choice follow around 05:27–05:30. The useful design lesson is the time between recognising the threat and seeing its consequence. Reference B shows contrasting sword and dragon attacks at about 00:12–00:45 and 02:33–03:20. Their approaches give a defender a chance to brace early or wait for the final line. The supplied episode notes also describe front and rear VT shifts and rail saves. The design keeps those physical cues. TP costs, refund rules, timing and the showdown are adaptations. The sheets cannot establish original frame data, probabilities or audio.

[GearBuilder's stock data](GEARBUILDER.md) distinguishes Dash and Spin attack and defence, weight, speed and component families. The new machines use that evidence for contact profiles, handling, animations and pilot tendencies. See [ROSTER.md](ROSTER.md) for the stock tables and unverified name assignments. The research here used the supplied reference pack, project, brief and GearBuilder checkout. No full video analysis was performed.

## How to win a rally

| What you see | Play | Trade-off |
|---|---|---|
| Rival charges across open ground | Spin for 1 TP to cut sideways. Dash back within 1.35 s when ready. | Dodge changes velocity. A sweeping attachment or wall can still catch you. The return costs zero and only a clean hit on the same rival earns up to 24 Spirit and 1 TP. |
| A close charge | Surge for 2 TP to counter, or use Spin to catch a frontal Dash | Counter commits the nose. A timed deflection can expose the attacker and refund a point. |
| A finisher rises | Block with Surge for 2 TP or wait for the last 0.40 s of the flagship approach to dodge | A brace brakes and turns toward the caster. Contact through the brace costs damage and refunds 1 TP. Missing consumes the commitment. Waiting can avoid all damage and open a return. |
| Both ready | Answer their activation within 0.85 s with Signature, or conserve Spirit | Both machines pay their battery and wear costs. A self-destructive cast can end your fight. |
| Weapons lock | Hold Surge. In an aerial lock tap again on gold. | One ignition per lock. Holding applies pressure. The gold bonus can score only once. Mass, speed and preparation still count. |
| Tipped or going over the rail | Hold Surge to recover or tap it for a rear-claw save when offered | These stay available at zero TP. A rear-claw save requires compatible hardware and is spent for the round. |

![Real block against Gaiki captured through the mobile controls](../review/tactics/block.jpg)

Both motors start with 3 TP and regenerate a point per 2.1 simulation seconds outside locks and signature phases. Commands normally commit for 0.44 s. An immediate brake during charge and the earned return are exceptions. A blind last-point expenditure exposes the machine for up to 0.95 s with reduced drive and a punishable guard. There is no passive health penalty. An opponent has to make contact. An input rejected by the motor cannot redirect the pilot. Signature spends Spirit, battery and durability separately.

The 10 Hz AI banks a response when safe. Anchors can read a finisher and plant their wheels. Agile pilots can take a late exit. The guide favours early defence near the bank, on a heavy machine or when the late dodge will be unavailable. New players see the suggested move and its time window. The HUD also shows the price of each command and the rival's TP in expanded telemetry. Retry Play recognises an actual successful block.

## Experiment

[Raw paired study results](../review/tactics/results)

The first cooldown prototype let random play win 72/100 Rookie fights. A long motor penalty overcorrected to 9/100, worse than the hands-off pilot at 23. The shorter opening, AI reserve and tactical refunds brought the original fixed-step comparison to 37 random wins, 33 cycling, 22 idle and 88 guided on 100 seeds. Guided players had their first actionable prompt response at a median 3.20 s and first cast at 20.72 s of modeled play in the opening study. All 100 cast at least once and 92 connected. These policies describe bots.

For a cleaner comparison I then ran **300 new paired seeds per policy** on the old source at d96a888 and the final rules. All start with Phoenix against Rookie Gaiki in Tobita, using automatic launches. Random commands arrive every 200 ms of modeled wall time. The deliberate bot polls the same suggestion logic as the guide, responds once after 450 ms if the opportunity survives and releases Surge on a cue change. Both use the decision slowdown. Random draws use a separate generator. The hand experiment exposes three of the four actions, moves a spent action to reserve and returns the previous reserve. Locks, recoveries and rail saves stay free. It models availability only, with no deck UI, alternative substitutions or human search time.

| Sample | Random wins | Fixed timed wins | Three-card wins | Hidden choices in hand |
|---|---:|---:|---:|---:|
| Old Rookie, 300 | 194 | 274 | 280 | 584 / 5,102 |
| New Rookie, same 300 | 126 | 268 | 264 | 544 / 5,054 |
| New Club, 100 | 15 | 43 | 37 | 203 / 1,607 |
| New all 27 machines, 216 | 78 | 113 | 113 | 234 / 1,314 |

On the new Rookie sample, the timed bot won 155 seeds the random bot failed to win. The reverse occurred on 13 seeds. That is a 47.3 percentage point gap, versus 26.7 previously. The approximate paired 95% interval for the new gap is 40.8–53.9 points in this simulation. The timed policy averaged 17.6 presses and 52.7 simulated seconds per round. Random play averaged 293 presses and 44.6 seconds. The change mainly reduced the effectiveness of indiscriminate orders. Timed wins fell by six between builds. A three-card hand produced a similar win count while removing control at important moments, so the fixed deck wins on predictability.

The 216-round study includes eight opponents per player machine, four tiers and five venues. The bot still reads the suggestion function above Rookie, even though the full teaching overlay is optional. A separate test with the same input opportunity every 200 ms scored 62 deliberate wins against 37 random in 120 rounds across the original 15. Phoenix won 37/100 flagship spectator rounds across the four tiers. The full mirrored AI study ran 5,616 rounds with 23 draws. Some heavyweight pairings remain strong. These results do not establish human preference, retention or an ideal win rate.

## Reproduction and constraints

Use Node 24. Run the following from this branch. For the baseline, copy the same study script into a separate checkout of d96a888 and run the holdout command there.

```sh
npm ci
npm run build:standalone
npm run check
npm run test:sim
npm run test:tactics
npm run test:duel
npm run test:smart
npm run test:opener
npm run study:tactics
node tools/study-tactics.ts 100 club rhythm read hand
node tools/study-tactics.ts 216 full rhythm read hand
node tools/study-roster.ts
node tools/study-roster.ts 501
npm run test:tactical-ui
npm run test:browser
```

The career and victory fixtures still play the same seed through to the result. They now follow actual prompts in place of the old continuous attack loop, which lost after the change. The browser test advances the real motor clock between orders, checks the disabled return and exercises neutral Snap Cut. The new decision tests cover depleted resources, lock spam, both winning sides, real contact versus a miss, and a block reducing a controlled hit from 17.61 to 5.49 damage. QA-only routes include `?qa=block`, `?qa=lock`, `?qa=rim`, `?qa=showdown`, `?qa=victory` and `?qa=defeat`.

The packaged build passed Chromium checks for both Pages routes with zero console errors and bad HTTP responses. Resident geometries stayed at 33 from launch through KO, replay and rematch. The spotlight's screen quad now registers once on arena entry. At 844×390, the signature sample reached 20 draws and averaged 111 ms per frame under software WebGL. The 960×560 title started in 4.07 s and averaged 174 ms per frame. These numbers are slow. This environment emulates phone dimensions and touch. Real phone performance remains unverified. Further checks covered direction, motion, model scale, wear, opener, podium, opening music, sharing metadata, optional local model import and screenshot inspection.

## Next decisions for a human test

1. Give newcomers a clean profile without coaching. Check whether they can point to their own machine, dodge once and explain the outcome before the first rematch. Log confusion between a TP cooldown and a full Spirit meter.
2. Randomise the order of the old build and this build across players. Keep opponents and devices matched. Compare first deliberate reversal, deliberate block versus dodge, repeat commands, reported fairness, voluntary second battle and fifth battle. Measure return visits separately with consent.
3. If players can explain the timing but still feel passive, try a single visible pre-launch order such as saving a point for an automatic brace. Compare it with manual play before introducing collectible tactics. If Club feels abrupt, adjust telegraph presentation before changing collision damage. Keep genuine quick KOs.
