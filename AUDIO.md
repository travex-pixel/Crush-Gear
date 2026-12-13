# Phoenix and Gaiki audio

The battle uses original procedural Web Audio synthesis and an original B minor score. The supplied stills have no audio. Pitch, rhythms and cue timing are design choices. I did not listen to, transcribe or sample the source videos or disc.

## Opening music

Tap the music note on Home, gear selection, Garage, Cup or Watch setup. The Spotify option embeds [the requested track](https://open.spotify.com/track/7zSNoNgrE1KoF6bhdqrYAx) when this panel opens with sound enabled and no local theme. Playback is user-controlled inside the Spotify player and may be preview-only. Minimising the panel keeps the same player across menu changes. **Stop Spotify**, mute, tab hide, previews and match entry unload the player. Spotify may require Play again on return. The game has no Spotify API keys and makes no requests to Spotify on startup.

**Choose audio** accepts a browser-playable recording and remembers it in IndexedDB on that device and origin. Remove clears the override. The local theme loops continuously across Home and the pre-match lobby, pauses on tab hide and global mute, and stops for previews and live battles. A browser may require a tap before it plays. This recording stays out of shared build codes and clips.

For a default opening that all players can hear, place the licensed master at `public/assets/audio/opening.mp3` before running `npm run build:standalone`. The app uses a relative URL on both Pages routes. The standalone build embeds the recording as data. No recording was supplied with the link, so the current distribution includes only the Spotify player option and local import. The project owner reports permission. Confirm the scope includes distribution of the master when supplying it.

Run `node tools/test-opening.mjs` after building without a bundled recording. The test uses a generated signal and a stub for Spotify, and checks player continuity through selection, explicit stop, local playback, persistence, gesture activation, mute, battle entry and removal. It cannot verify access to Spotify or the available track length.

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
