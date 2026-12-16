# Crush Gear Turbo

[Play](https://travex-pixel.github.io/Crush-Gear/) · [Classic](https://travex-pixel.github.io/Crush-Gear/legacy.html) · [Offline ZIP](https://github.com/travex-pixel/Crush-Gear/raw/refs/heads/main/review/tactics/Crush-Gear-Tactical.zip)

Quick Battle teaches two moves first. Surge joins at your first weapon lock in fight two. Signature joins in fight three. Experienced players can turn on **All commands** in Settings.

Pick **Battle → Fight**. Tap Launch on gold, or let your pilot launch. The pilot handles driving. Read your rival and time your response.

- **Spin (W)** to dodge. **Dash (Q)** back when the rival is exposed.
- Hold **Surge (E)** in a lock. Against a finisher, block early or dodge late.
- **Signature (R)** spends full Spirit. Avoid it when the warning says Self KO.

For offline play, extract the ZIP and open the HTML file in a WebGL2 browser. Saves stay in the browser. Tap once to enable menu music.

[27 machines](docs/ROSTER.md) · [Battle guide](docs/TACTICS.md) · [Model credits](docs/GEARBUILDER.md) · [Audio](docs/AUDIO.md)

## Check your phone

Open [performance mode](https://travex-pixel.github.io/Crush-Gear/?perf). Play until the meter reads **60/60s**, using Rematch if needed. Tap **Copy report**. Only active fight time counts. The report includes browser, device and graphics information. It stays on your device until you share it.

## Develop and publish

Use Node 24 and Python 3. Run `npm ci` then `npm run dev`. The simulation lives in `src/sim`. The browser starts in `src/pass2.ts`.

Run `npm run check`, `npm run test:sim`, `npm run test:tactics` and `npm run build:standalone`, then `npm run test:browser` with CHROMIUM_PATH set to Chromium. The build syncs both Pages routes and Classic. Commit the generated root HTML, play/, assets/ and refreshed ZIP with the source. Merge the tested pull request into main. Check GitHub Pages and confirm the version in Settings on both routes.
