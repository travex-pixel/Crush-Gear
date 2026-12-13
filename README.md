# Crush Gear Turbo • Rivals

**Garuda Phoenix vs Gaiki** places the sword and dragon in the same airborne weapon clash. Either machine can win. Choose the opening, time your Surge and take the rematch.

[Download the offline game](https://github.com/travex-pixel/Crush-Gear/raw/refs/heads/studio/anime-showdown/review/rivals/Crush-Gear-Rivals.zip) · [See the timing cue](review/rivals/beat.jpg) · [Read the test report](RIVALS.md)

Extract the ZIP and open **Crush-Gear-Rivals.html** in a modern WebGL2 browser. No installer or network connection is required. This is a snapshot of the Rivals milestone on the feature branch. The public Pages site has a different build.

<p>
  <img width="30%" src="review/rivals/select.jpg" alt="Choose Garuda Phoenix and select the gold Showdown opening">
  <img width="30%" src="review/rivals/beat.jpg" alt="Phoenix and Gaiki meet in the air as the Surge input lands">
  <img width="30%" src="review/rivals/result.jpg" alt="Rematch or save the aerial showdown from results">
</p>

To see the updated [Garuda Eagle](review/rivals/eagle-home.jpg), select **Battle → 01**. The [stock comparison](GEARBUILDER.md#roster-cross-check-at-4c83dca) lists the confirmed GearBuilder names and model groups. Only the project's own castings ship in this download.

## First fight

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
