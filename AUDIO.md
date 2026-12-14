# Phoenix and Gaiki audio

The battle uses original procedural Web Audio synthesis and an original B minor score. The supplied stills have no audio. Pitch, rhythms and cue timing are design choices. I did not listen to, transcribe or sample the source videos or disc.

## Opening music

The project owner supplied **Crush Gear Turbo - English.mp3** and reports permission for use in this game. The 91.43 s mono MP3 is stored unchanged at `public/assets/audio/opening.mp3`. The Pages build shares the recording between root and play. The offline HTML embeds the same bytes. There is no separate grant for reuse outside this game.

The opening loops through Home, selection, Garage, Cup and Watch setup. It attempts playback on entry and retries on the first gesture when a browser blocks autoplay. Muting or hiding the tab pauses it. Previews and matches stop it. **Choose audio** saves a browser-playable override in IndexedDB on this device and origin. **Remove** restores the bundle. Personal audio stays out of exported builds and clips.

The music note also links to [Spotify](https://open.spotify.com/track/7zSNoNgrE1KoF6bhdqrYAx). Only builds without an opening or a local recording offer the optional embedded Spotify player. Its availability and preview length depend on Spotify. No streaming account is needed for the bundled opening.

Run `npm run test:opening` after building. It checks both served copies, decoding, first input, menu continuity, custom playback, removal, reload, mute and match entry. The no-bundle test uses a Spotify stub.

## Cue sheet

| Driver | Audible feedback |
| --- | --- |
| First interaction, setup, ready, go | Starter whir, relay snap, axle wind-up and release chord. Perfect timing adds a high answering interval. |
| Live drivetrain | Phoenix has a bright triangle pair and 3.84 brush ratio. Gaiki uses a lower, filtered saw and square pair at 1.51. RPM, weapon load and wear modulate these continuously. Empty cells silence the drive. |
| Ground contact | Lateral slip, spin and load feed a moving noise band. Spiked and wide tyres move the band in opposite directions. Airborne and rim poses cut it. |
| Tactical feedback | A charge targeting the player uses two rising tones. VT changes click the rail. An evade sweeps upward, a missed signature drops in pitch. Flip warning follows remaining simulation seconds. |
| Confirmed hit | Contact strength chooses metal bands and bass weight. Heavy hits briefly duck the score. Locks increase the rate of FM arcs as the contest resolves. |
| Shining Sword Breaker | Metallic draw, stereo wing beats and rising bird whistle follow Phoenix's APEX. The actual impact event adds a downstroke and sustained bright harmonics. |
| King of the Dragon Fighters and Multi-Dragon | Low growling pitch modulation, three orbiting wind bands and a pitched seal follow Gaiki's APEX. Contact adds a vertical pitch sweep over a sub hit. |
| Super-clash | Both motif tracks play against the approach. Motors, crowd and score recede just before contact and release. The AERIAL LOCK event starts the metallic burst and the clash winner triggers the bass release. |
| Escalation and finish | The third round or 65% damage activates the faster lead section. Crowd heat follows physical events and venue. Ring-out has a buzzer. Wins, losses and draws have separate cadences. |

## Refinement

In `src/audio/audioManifest.ts`, `voices` sets signature families and melodic intervals. `patches` defines layered oscillator and noise cues. Frequencies use Hz, times use seconds and pan is relative to the machine. `sword` and `dragon` use 0–1 progress through APEX or the first half of a showdown. The authoritative phase lengths are in `src/sim/combat/choreography.ts`. No timers invent contact. A phase may finish without landing a hit.

To audition a cleared, trimmed one-shot, put it in `public/assets/audio/` and add an entry such as `bird: { url: './assets/audio/bird.wav', level: 0.14 }` to `replacements`. Keep it under two seconds. Record the rights holder and license before distribution. Check both entry routes after a Pages build. The manifest currently requests no recordings. On first unlock, configured clips decode asynchronously. Synthesis remains available for pending, invalid, unsupported or missing audio.

In `src/audio/crushAudio.ts`, `manifestation` controls phase markers and the pre-contact drop. `motorLevel` and `music` handle ongoing sound. `event` and `attackPhase` handle transient dispatch. The mixer limits primary one-shots to 64 and live drivetrains to four. Muting and pausing ramp master gain down. On return, the game attempts to resume the audio context. A fresh gesture can still be needed by the browser.

For the next pass compare the sound of release, initial weapon contact, blade reveal, wing strokes, dragon ascent, final contact and crowd delay against the full videos. Recheck the mix on physical phone speakers and headphones. Browser probes can check signal and scheduling, but cannot validate perceived bass, timbre or hardware latency.

## Automated checks

An isolated Chromium Web Audio probe exercised two motors at 16,000 RPM, both solo manifestations, a simulated dual approach, contact, miss, interruption and four launch/reset cycles. The two fundamentals settled near 256 Hz and 161 Hz. Repeating updates at the same pose did not double-trigger the cues. The background gain targets moved through 0.50, 0.025, 0.50, 0.025 and 1.00. The probe observed a peak of 48 primary transients, a running context after suspend/resume and zero remaining transients or motors after stop. A separate probe covered 17 voice registrations, haptic gating, inversion tones, muting and pause. These signal tests used scripted events and poses in Chromium with no physical device.
