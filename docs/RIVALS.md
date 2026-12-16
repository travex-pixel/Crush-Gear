# Rivals • Garuda Phoenix vs Gaiki

This update builds on [the reference and provenance report](ANIME_REFERENCE_ANALYSIS.md). The on-demand opening, timing cue and short spirit appearances are game adaptations. No new footage, disc assets or recordings were imported.

## Play

- **Battle → Showdown → Clash now** opens an unranked one-round exhibition. Pick Phoenix or Gaiki. Release on gold at launch. Hold Surge in the air, release and tap again on gold. Keep holding to apply pressure. Both machines pay the signature costs. The result counts for the fight only. Rematch repeats this opening.
- **Battle → Standard** remains the default. Winning a lock, countering or landing a heavy hit can bring out the gear's spirit for 0.82 seconds. Each machine has a 5.2-second cooldown and the field has a 2.4-second cooldown. This effect adds no damage. Full signatures take priority.
- When a rival commits, tap **Signature** or press **R** during the gold invitation to contest it. You need full Spirit and enough battery and chassis strength to survive activation. The window is 0.85 seconds in the simulation. Decision assist gives you extra real time. The AI can briefly hold its charge while fighting if its rival is close to ready.
- On results, **Replay** shows the ending. **Best Play** shows the strongest recorded exchange, even early in the fight. **Make clip → Save clip** records that play locally without sound. A Share button appears if the device supports file sharing. The game never uploads the file. Save it before starting another match.

[Selection](../review/rivals/select.jpg) · [Approach](../review/rivals/duel.jpg) · [Surge timing](../review/rivals/beat.jpg) · [Duel invitation](../review/rivals/challenge.jpg) · [Lock break](../review/rivals/echo.jpg) · [Results](../review/rivals/result.jpg) · [Landscape](../review/rivals/landscape.jpg) · [Replay](../review/rivals/best.jpg)

## What changed in Standard

Same 100 seeded Phoenix–Gaiki AI rounds, five arenas and four difficulty tiers as commit 4d5fe0e. No forced exhibition openings in the study. Times exclude launch.

| Measure | Previous | Rivals |
|---|---:|---:|
| Aerial contests | 27 | 58 in 47 rounds |
| Mean simulated round | 38.62 s | 37.98 s |
| Median first contact, lock or cast | 0.57 s | 0.57 s |
| Median first signature | 10.1 s | 11.1 s |
| 95th percentile longest gap between major events | 6.5 s | 7.55 s |
| Wins for Phoenix / Gaiki | 50 / 50 | 47 / 53 |

75 rounds had a short spirit appearance within five simulated seconds. There were 520 appearances total. Waiting for a possible duel delays some signatures and increases the longest quiet stretches. The deliberate Phoenix controller won 77 of 100 paired starts and random commands won 49. No human retention, download or enjoyment measurements exist. With a small initial audience, check how many players choose a second fight without prompting and whether someone receiving a clip actually tries the game. No analytics were added.

## Reproduce

Use Node 24, run `npm ci`, then `npm run dev`. For a single offline file, run `npm run build:standalone` and open `dist/Crush-Gear-Showdown.html` in a WebGL2 browser. The build also refreshes the static root and play entry points. For the complete change list use `git diff --stat 4d5fe0e..HEAD`.

- `npm run check`, `npm run test:direction`, `npm run test:sim`, `npm run test:tactics` and `npm run test:duel` passed. The general roster averaged 17.36 simulated seconds in 100 rounds plus 100 identical reruns. The new rivalry tests exercise both sides, paid openings, career isolation, event rollover and repeated highlights.
- Run `node tools/test-rivalry-ui.mjs` after building the standalone file. It intercepts only the game document offline in touch-enabled Chromium, advances the simulation between sampled frames, checks the timed input, exports a silent WebM and checks rematch and the Standard invitation. The invitation fixture supplies both Spirit gauges to test the response. Desktop emulation cannot establish physical phone performance.
- Two bounded 276-frame tapes retain the finish and best exchange. Clip capture requires canvas capture and MediaRecorder, limits the long side to 960 pixels, requests 30 fps and aborts above 12 MiB or 45 seconds. Native file sharing and MP4 fallback still need device testing. Slow renderers produce choppy clips. The automated export deliberately skips frames and checks the file path, not playback smoothness.
- `npm run test:browser` passed for the production root and `/play/` with zero console errors or bad HTTP responses. The 390×844 and 844×390 checks included the command deck, preview, rematch, telemetry, spectator and progression. The peak draw count was 26. The signature sequence used 19. Software Chromium averaged 1270 ms per title frame and 717 ms per signature frame here. These very slow software results make real hardware testing important before any public release.

After clip capture, an older Chrome canvas buffer could briefly show a ring-out in a fresh fight. Replay cleanup now discards that buffer. The offline test checks the absence of both stale text calls and opaque badge pixels.
