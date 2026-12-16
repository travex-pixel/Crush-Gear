# Make the next fight personal

[Four-page visual guide](../review/podium/battle-strategy.pdf) · [Phone damage check](../review/podium/cracked.jpg)

**Design bet** · A new player should be able to say “I saw his rollers turn, dodged him and cracked his side.” The job of the camera, animation, music and coaching is to make that sentence true. The best early test is what a player can explain with the sound off.

**Priority** · Open with Spin to dodge and Dash to punish. The first time Phoenix goes upside down, teach the player to hold Surge. Let them retry that moment after a loss. The evidence below covers 2,400 scripted rounds across the cue studies. Human trials are the next gate.

## In this build

- The supplied English opening carries from Home through machine selection and stops for battle. If autoplay is blocked, the first interaction unlocks playback. A saved local track takes priority.
- At 45% damage a fracture starts. A point hit sets its side and position along the hull. Broad shocks and Signature wear use a directional estimate. The mark stays on the machine as it turns. It branches as damage rises, with exposed edges and a hot core. This is a surface effect. It leaves the contact geometry intact.
- Crossing 65% adds a short burst of fragments and a moving **Armour cracked** marker. The marker yields to a flip, lock, finisher or KO. Reduced motion suppresses the fragments. The final frames of a recorded two-gear destruction slow to 0.29×. Live results and ring-outs are unchanged.
- **Wear risk** and **Self KO** have different meanings. The latter means the selected move would exhaust the remaining chassis or battery immediately. The move stays yours to choose. A chassis lost to activation gets a specific tip in Quick Battle.
- The picker, named verdict and podium introduced in the previous build remain. The winner stays identified during a replay, even when the camera follows a tumbling loser.

[See the eight rendered damage states](../review/podium/fracture.jpg) · [Check the phone view](../review/podium/critical.jpg)

## What 800 scripted beginner fights tell us

For each policy Phoenix faced Rookie Gaiki in the Tobita Club Ring on the same 100 seeds, with stock settings and an automatic launch. Each eligible prompt had to persist through the response delay. The script held Surge until the prompt changed and responded once per prompt. Alternate means taking the first, third, fifth and so on among prompts still available after the delay. Different decisions change subsequent opportunities. A simulated win percentage here describes this one matchup.

| Prompts followed | Wins / 100 | Inputs per fight | Mean seconds | Clock decisions |
| --- | ---: | ---: | ---: | ---: |
| Only Signature | 8 | 1.28 | 66.99 | 8 |
| Only Surge | 99 | 9.00 | 86.38 | 58 |
| Surge and Signature | 80 | 9.49 | 74.26 | 18 |
| Spin and Dash | 93 | 9.07 | 59.11 | 2 |
| Spin and Surge | 100 | 7.75 | 48.58 | 0 |
| Alternate cues | 92 | 7.24 | 51.11 | 0 |
| All at 450 ms | 91 | 17.89 | 56.12 | 1 |
| All at 750 ms | 91 | 15.72 | 58.88 | 2 |

Run `node tools/study-cues.ts`. All policies except the last use a modelled 450 ms delay with guided time assistance. The round clock measures simulation time and excludes presentation. For comparison, `npm run test:smart` produced 28 wins without input, 29 using Dash once a second and 76 with random inputs every 12 ticks. At tier two, the passive pilot lost every fight. Both tests leave game balance unchanged.

**Why start with Spin and Dash?** They let the player recognise a physical opening and deliberately create a hit. Spin and Surge won all 100 tests through avoidance, recovery and counters. That makes them an excellent rescue lesson and a possible balance problem. The fresh-seed test below checks whether that advantage survives promotion. Test the reverse matchup before changing any damage. A first match can be forgiving. If countering still dominates across the reverse matchup, give Gaiki a visible feint followed by a delayed roller sweep, with a punishable recovery and a cooldown. It must commit before reading the player's response.

**Why fewer prompts?** Taking alternate cues required 60% fewer inputs than responding to every cue, with nearly the same result. Test a quieter guide that suppresses routine follow-ups for 1.5 seconds after a successful play, except saves, locks and one genuine punish opportunity. Measure missed saves, attempted actions and rematches. Never randomly hide every second prompt in the game.

**Why look at Signatures again?** Responding only to those prompts led to 75 losses by destruction. That figure includes incoming damage. It does not establish how many losses were self-inflicted. Next, compare automatic full-charge guidance with a cue held for a committed opponent inside the move's reach. Log landed, guarded, missed and interrupted attempts alongside damage spent. Leave manual activation available at full charge. Promote the change only if more moves connect without costing the opponent their dodge window.

### Where beginners fall off

I repeated three scripts on 100 fresh seeds each, changing one variable at a time. First, change the rival tier under the same Rookie timing. Then try the same opponent with the standard Club timing. The scripts use the Rookie decision rules in all conditions so they can be compared. Players graduate out of the Rookie guide in Club.

| Script, 450 ms delay | Rookie | Club with Rookie timing | Club with normal timing |
| --- | ---: | ---: | ---: |
| Spin and Dash | 98 | 45 | 21 |
| Spin and Surge | 100 | 100 | 85 |
| All four commands | 95 | 85 | 52 |

Cells show wins per 100. The Spin and Dash script lost by ring-out 54 times against Club with Rookie timing and 76 times with normal timing. The all-command script with a shorter 250 ms delay won 79 on the standard clock. The change in opponent and the loss of extra time both matter. Keep the current competitive rules. Test one optional unranked Club warm-up with the guide, then let the player try the same seed at full Club pace.

Run `node tools/study-cues.ts --holdout` and `node tools/study-cues.ts --club` to reproduce the 1,000 follow-up runs. These scripts use fixed response times and see each eligible decision at simulation resolution. They measure opportunity and balance under specific policies. There were no human participants. Mirrored matchups and actual phone input remain open tests.

### The most useful lesson is a hold

I tested six variations of the Spin and Dash policy against the same Club seeds, keeping standard assist and a 450 ms response delay. Each row adds just the actions named. When an eligible Surge prompt disappears, the script releases the button.

| Added Surge response | Wins / 100 | Losses by ring-out | Inputs per fight |
| --- | ---: | ---: | ---: |
| None | 21 | 76 | 3.54 |
| Tap at the rim | 27 | 69 | 3.94 |
| Hold when flipped | 75 | 22 | 8.46 |
| Counter incoming charge | 40 | 60 | 8.33 |
| Hold in a lock | 33 | 67 | 7.23 |
| Hold when flipped and tap at the rim | 82 | 15 | 9.24 |
| Both rescues and counters | 87 | 13 | 15.95 |

**First comeback lesson** · Teach the recovery hold immediately on the first inversion. Show which way the hubs are crawling and frame the first wheel touching down. End the cue the instant the machine is upright. Tipped machines cannot hook the rim, so a player who only knows the tap can miss the entire recovery opportunity. Teach the separate tap on a later legal rail catch. A counter lesson can wait. Both rescues captured most of the benefit for almost seven fewer inputs per fight than responding to counters too.

Run `node tools/study-cues.ts --rescue` and `node tools/study-cues.ts --isolate` for these 600 additional rounds. A policy changes the rest of the fight after its first intervention. These counts compare complete strategies. They cannot tell us which individual knockout a single tap would have prevented.

## The next three playable experiments

### 1 · Teach one reversal

Start with Phoenix versus Rookie Gaiki. Keep normal damage, free movement and the current four controls. Let Smart Pilot handle the approach. On a committed charge, animate Gaiki planting its nose, show a short roller wind-up and put **Spin to dodge** on the Spin button. Give this cue priority only while the dodge is legal. If the rival actually misses, carry the same marker from its exposed side to **Dash**. Cut to the contact side only after the input window closes. A miss should show the gap and a skidding recovery, with no fake hit sparks.

For a lock, replace both cues with **Hold Surge**. For a rim escape, rescue takes priority. Let the first successful action stand uninterrupted for half a second. Skip known lessons on a returning profile. Keep Help → Replay guide available. In full-speed mode, omit tutorial time dilation and keep the physical tells.

**Proof before broad rollout** · Put this in six first-time players' hands without verbal coaching. At least five should identify their machine and make one intentional intervention in the first 20 seconds of live play. Ask what they saw before naming any command. If they can only repeat the button label, improve the machine tell before adding text.

### 2 · Make Phoenix and Gaiki readable rivals

| Beat | Phoenix | Gaiki |
| --- | --- | --- |
| Threat | Wings spread, pitch climbs, outside lane opens | Rollers spool low, front settles, centre lane closes |
| Commitment | Extend the trident along the actual collision path | Transfer weight into the contacted roller, then sweep |
| Failure | Brake on the outside wheels, fold wings, re-enter wide | Overshoot with a loaded motor, expose the outside shoulder |
| Payoff | Sword and bird dive through the line of contact | A rising dragon and overhead seal frame a vertical lift |

Tie these proposed poses to drive, weapon and contact state. Keep the point of impact in frame. A blocked Signature should visibly buckle against the guard. A whiff should spend its resources in open space. Preserve the rival's chance to answer. Trigger the loudest score accent and the longest pause on confirmed contact only. Record each outcome for both fighters with and without camera motion. Use the supplied references to check silhouettes, axle spacing and pivot locations. Treat newly designed poses and timing as adaptations.

**Proof** · Mix eight silent, unlabelled clips showing a hit, dodge, guard and whiff for each rival. Ask fresh viewers to identify the incoming threat and the outcome. Target six correct outcomes per viewer and zero cases where a missed strike is framed as a hit. Only then carry the pose system to saws, horns and drills.

### 3 · Let a loss teach the rematch

Keep **Rematch** the primary action. Offer **Retry that exchange** beside the replay only when a legal alternative existed. Start an unranked practice copy approximately two seconds before the decisive input. For example, a player who broke their own chassis can try deflecting the incoming charge. Preserve the original victory screen and records when they exit. Award no second win or progression.

The replay tape stores poses for viewing. To resume combat, capture the initial loadouts, seed, launch choice and timestamped input changes. Run the same fixed steps in a separate session up to the fork. Verify the clock, resource totals, AI state, poses and random stream before accepting control. If the comparison fails, fall back to ordinary replay. Keep one local exchange and discard it when the next match starts.

**Proof** · Verify 100 same-input reproductions before allowing alternate decisions. Check no changes to career, tournament state or the real result. Ask losing players what they would try next, then watch whether they voluntarily retry or rematch. Keep the feature only if it helps them execute that idea.

## Release checks

Run the silent winner test on a one-second crop of every KO type, both player slots, a draw and spectator mode. Ask “Who won?” before the replay starts. Verify no conflict between the verbal result, highlight camera and podium. Test on a real Android phone and iPhone, at 390×844 and 844×390 in emulation, and with motion and flashes reduced. Check 60 px controls, startup sound, interruption, mute, rotation, and ten consecutive rematches. Profile median and p95 frame time during charge and destruction. Reduce particles and resolution first if the device misses its frame budget. Keep input and simulation timing invariant.

Hold new arenas, currencies and extra controls until the reversal works. The strongest signal is a player asking for another try and describing a different plan.

## Inspect this build

- Open `?qa=crack` on either entry route for the staged critical-damage view. Start without the query to play. The fixture is isolated from ordinary matches.
- `npm run test:wear` checks the impact anchor, cost threshold, KO, replay, repair and reset. The rendered tests use the included Phoenix and Gaiki. In isolated workshop shots, a pristine and a destroyed machine used the same number of three.js draw calls, five for Phoenix and four for Gaiki. Repairs reproduced the original pixels. The optional locally imported GearBuilder path still needs checking with a local pack.
- `npm run build:standalone` produces the offline game. Run `npm run test:opening`, `npm run test:presentation` and `npm run test:browser` against that same build. Rebuilding mid-run changes the asset hashes the route test compares.
- The screenshots are staged Chromium renders with software WebGL. They show the interface and damage placement. They cannot establish real-device frame rate, audio quality or whether a person would voluntarily rematch.
