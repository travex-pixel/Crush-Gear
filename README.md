# Crush Gear Turbo • Tactical Circuit

**Pick Battle → Fight → tap Launch on gold.** Garuda Phoenix drives, attacks and gets out of trouble. Watch the highlighted button. Spin to dodge, then Dash back for up to 24 Spirit. Hold Surge in locks. After a loss, use Retry play when offered to practise the missed moment. Spend full Spirit on a Signature. New profiles open against Rookie Gaiki. Existing players can start a free practice through Help → Replay guide.

[Download the offline game](https://github.com/travex-pixel/Crush-Gear/raw/refs/heads/studio/tactical-circuit/review/tactics/Crush-Gear-Tactical.zip) · [Field guide](review/tactics/Field-Guide.pdf) · [Tactics study](TACTICS.md) · [All 27 machines](ROSTER.md)

Earlier passes · [First minute](FIRST_MINUTE.md) · [Opening screenshots](review/smart/First-Minute.pdf) · [Visual review](review/podium/visual-review.pdf) · [Winning replay](review/podium/replay.mp4) · [Presentation and QA](PRESENTATION.md) · [Smart Pilot](SMART_PILOT.md)

Extract the ZIP and open **Crush-Gear-Tactical.html** in a WebGL2 browser. This branch has its own build. The public Pages site has a different version.

**Keep one TP in reserve.** Each mint diamond costs one point. Your pilot can drive while you recharge. Dodge a charge with Spin for a free return Dash. When a finisher starts, commit two points to block with Surge or wait for the late Spin. Locks and emergency saves stay free. Visit Trophy Room to challenge a missing prize build.

**Menu music** · The English opening plays through Home and the lobby. Tap once if the browser waits for input. A saved local song takes priority. Remove it from the music panel to restore the opening. [Audio details](AUDIO.md#opening-music)

**Armour damage** · Cracks spread from the impact area as the machine wears down. If Signature says **Self KO**, the move would destroy the chassis or drain the battery. Spin can still deflect a charge. [Compare the damage stages](review/podium/fracture.jpg) · [Battle strategy](BATTLE_STRATEGY.md)

**Battle → All** shows all 27 playable machines. Tap a machine to inspect it in 3D. When a fight ends, the winner stays named from the final hit through the replay and podium.

![Last nine machines in the rival chooser](review/tactics/collection.jpg)

To experiment, go to **Garage → Parts & paint → Motor & chassis → Test run**. Practice has no effect on your career record. The optional [GearBuilder importer](GEARBUILDER.md) supports 23 verified stock mappings. The offline download contains the project's built-in machines.

## Try the airborne showdown

[Watch a four-second clip](review/smart/showdown.mp4) captured with frame stepping and no sound.

1. Choose **Battle → Showdown → Clash now**. For a normal fight with progression, keep **Standard** selected.
2. Release on gold. The machines steer themselves.
3. Hold **Surge** as the machines close, then lift and press again on the gold beat. Hold through the impact.
4. In a normal fight, spend full Spirit to answer a rival’s windup when the gold duel prompt appears.
5. On results, watch **Best Play** or use **Make clip → Save clip** before the rematch. Clip export is silent and depends on browser recording support.

| Command | Keyboard | When to use it |
| --- | --- | --- |
| Dash | Q or 1 | Close in while a rival is exposed |
| Spin | W or 2 | Deflect a charge or break a pin |
| Surge | E, Space or 3 | Cut toward a rival, contest a lock or recover |
| Signature | R or 4 | Commit full Spirit to a finisher or answer one |

## Development

Use Node 24 and run `npm ci` followed by `npm run dev`. Run `npm run build` for the static routes or `npm run build:standalone` for the latest offline HTML in `dist/`. See [Rivals](RIVALS.md) for the verification commands, [reference analysis](ANIME_REFERENCE_ANALYSIS.md) for the original pass, [model notes](GEARBUILDER.md) for provenance and [audio notes](AUDIO.md) for the sound design.
