# Who won the fight?

The player should be able to look away at the impact, return at any point and name the winner. The previous replay removed the scoreboard, left only a skip button and could show a damage callout over either machine. A lock victory could look like a match victory. At the rail, an unrelated orbit could also put a wall in front of the collision.

[Visual review with model comparisons](../review/podium/visual-review.pdf) · [Winning replay](../review/podium/replay.mp4) · [Offline build](../review/smart/Crush-Gear-Smart-Pilot.zip)

## Give each shot a job

1. **Identify the machine.** Battle → All and Garage → Rival → All use one transparent sheet of 15 studio renders. A shared angle reveals the drill on Mirage, the twin discs on Phalanx and the shoulder rollers on Gaiki. Each selection opens a live model. Stock thumbnails stay the same when a player repaints a machine or loads local geometry.
2. **Introduce the rivalry.** The two rigs brake onto separate lit pads. The intro pairs each name with a pilot, line, gear and fighting style. At 390 × 716, a projection of the settled versus poses measured 16% of screen height for Mirage and 15% for Gaiki, up from 9% and 8% in the original scene. The camera provides that change. Both machines keep their original physical dimensions.
3. **Make contact legible.** Impulses from the actual contact parts drive wheel compression, pitch, recoil and linkage movement. Machines settle back under spring damping. An overturned chassis reveals its service cover. The trade-off for retaining one draw per assembly is that the smallest fasteners are mainly visible in the garage and close shots.
4. **Give the result first.** On the finishing hit the game clears incidental floating text, shows the player's result, the winner's machine and the cause. The camera chooses a shoulder that keeps the wreck out of the foreground. A draw stays neutral. The score, sound and portrait follow the official decision even if the series winner lost the last team bout.
5. **Show how it happened.** The automatic replay in Full mode keeps the result in view, marks the footage as a replay and exposes Skip. It fits the machines and checks the rail sightline. Best Play may be an earlier exchange. A saved clip labels the match winner independently of the exchange. Tactical mode and reduced motion keep the shorter finish.
6. **Give the player the next move.** Gold marks a player win or a spectator champion. Losses use a cool deck, red edge light and plain result text. The player's own grade and tip stay separate from the winning pilot. Rematch clears the previous decision and resets the reveal.

## Art and authenticity

The 15 built-in kits are the project's models, refined in this pass. This build preserves the [optional local GearBuilder path](GEARBUILDER.md). New service covers, spring tuning and studio finishes are art direction choices. No additional disc files are distributed.

All 11 pilots have original vector portraits with focus, shout, hurt and win expressions. The supplied launch sheet around 0:40 and 0:43 guided Kouya, Jirou, Kyousuke, Kuroudo and Takeshi. The remaining six appearances and all dialogue are interpretations. No footage or uploader graphics were embedded.

## Reproduce the review

Use Node 24 and Chromium with WebGL2. Run `npm ci` on a fresh checkout. After changing stock silhouettes, run `node tools/machine-atlas.mjs` from the root to refresh the chooser.

```sh
npm run check
npm run build:standalone
npm run test:sim
npm run test:models
npm run test:direction
npm run test:smart
npm run test:presentation
npm run test:browser
```

The presentation suite includes 90 impact checks on 15 rigs at 30, 60 and 120 Hz, 44 portrait states and outcome scenarios for KOs, clock decisions, draws, a split team result, spectator and four-way battles. Its offline browser run taps Mirage, enters combat, checks the same winning machine in three views, skips, rematches, rotates and selects a rival. Captures go to `.playwright-artifacts/podium`. The full browser regression also compares the route scripts, launch and rematch geometry counts and repeated spectator geometry counts.

For manual review, use `?qa=journey`, `?qa=victory`, `?qa=defeat` or `?qa=spectator` at either route. These are isolated QA sessions. The MP4 is a silent frame-stepped capture of a simulated Eagle win, with a held final frame. It predates the underside detail pass. The side-by-side model sheets are development renders. Browser checks use Chromium touch emulation and software WebGL. They cannot establish hardware frame rates, perceived motion or human comprehension.

## Next playtest

- Show first-time players a random one-second slice of the finish, the replay or the podium with sound off. Ask who won and how. Include a draw, identical machines and a club that loses its last bout. Aim for nine correct answers in ten on each screen before adding more effects.
- Check recognition without labels. If players confuse the base and evolved models, improve the outline of the moving assembly first. Validate the remaining six pilots against supplied character turnarounds.
- Test a full ten-match session on a midrange Android phone. Measure the slowest frames during signature effects, rematch memory and accidental taps after rotation.
- Check Rookie pacing with new players. In 100 seeded Phoenix vs Gaiki rounds per policy, following visible prompts after 450 ms won 91, random taps won 76 and no input won 28. This is simulation evidence only. Before raising difficulty, check whether beginners can explain the counter they just landed and choose it again without a prompt.
