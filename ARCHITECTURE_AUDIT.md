# Pass 2 architecture audit

Inspected the clean prior sprint branch, fetched main and reviewed the last five commits. The development base is eded030. The newer main branch supersedes the earlier single-document release.

- Milestone 1 introduced Vite 6, Three.js 0.170, merged procedural geometry, selective bloom and armour debris. Keep the Vite root, local fonts, model construction techniques, both Pages entry points and the older edition as a playable archive.
- Milestone 2 added launch timing, local two-player, rival links, replays, haptics and Playwright. Keep these working in the existing edition and carry timing, touch feedback and autonomous control into the default game.
- Milestone 3 added Mirage Fang, Vortex Rex, Caldera Bowl, Foundry Gauntlet, hazards, a cup and new AI/deck tuning. Keep the original mode and save keys intact. Reuse the approach to directional impacts, bank danger, persistent tactics, recovery and a between-round decision. Preserve the original tuned four-machine matchup separately from the requested roster.
- The global GC object crosses gameplay, bench audio and replay boundaries. The current test:sim script boots Playwright. Contact and wall response assume a circular arena and the app couples launch, camera and match flow. The current HUD and four-action stance vocabulary lack VT feedback, timed recovery and separate battery, RPM, damage and spirit readings. Many materials and passes make the new draw budget difficult.

## Layout

Keep npm run dev and npm run build, with app/index.html as the primary Vite entry. Isolate the prior application behind a second entry. Use typed data, seeded AI, fixed-step physics, tournament rules and an event ring under src/sim. Put adapters in src/ui, src/render, src/audio, src/vfx and src/camera. Store saves and attach browser events only outside the simulation. Use Node for repeatable simulation tests and keep browser checks separate. Use the existing public directory for optional drop-in graphics. Build both root and play routes with relative asset paths.
