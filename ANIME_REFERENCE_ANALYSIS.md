# Phoenix vs Gaiki • reference review

Baseline is `4718b34` on studio/flagship, including [rendered frames](review/flagship) and [KO clip](review/flagship/finish.mp4). Read REFERENCE_INDEX.md and inspected the 13 sheets from Crush_Gear_Video_Reference_Pack.zip before implementation. These were reference stills only. No video streams, dialogue or audio were supplied or fetched. The pack and its overlays are excluded from the build.

## Observation matrix

| Source and approximate time | What is visible | Gap in the baseline and design response |
|---|---|---|
| A gameplay_overview_1, 0:08–0:25, 0:48–1:20 | Separate gauges, portraits, sparks and abrupt camera changes | Keep damage, spirit, battery and live RPM. Give the pilots reactions and make glancing contact read as a scrape. |
| A launch_and_pilots, 0:19–0:44 | Opposing poses at 0:26, Ready/Go, isolated radial machine reveals at 0:35–0:38 | The opening had a static VS overlay. Aim for a fast face-off into a controllable release. The edited montage does not establish exact launch timing. |
| A gameplay_overview_1, 1:28–1:56, 2:00–3:55 | Green technical grid, rotating parts, comparison graph, countdown, reactions, cylindrical energy | Take the machine apart in the showroom, give parts trade-offs and separate their effects from decoration. |
| A gameplay_overview_2 and interactive_battle, 4:16–6:12 | Ground sparks, arcs, Block/Dodge at 5:02–05, side hubs at 5:22, levels and ultimate at 5:27–30 | Make timing legible during continuous play. Preserve one-thumb controls. Racing footage around 4:00 is unrelated. |
| A gameplay_overview_2/3, 6:16–8:24 | Sword silhouette, bird, defeat, face cuts, arena preview and banked contacts | Return to the physical arena and show the outcome. |
| B ultimates_overview_1 and sword_sequence, 0:12–0:45 | Flash at 0:16, long blade reveal from 0:22, green gem at 0:27, blue approach, gold bird at 0:37, machine and airborne reaction | The old effect was a brief painted callout with a trail. Give the blade, jewel, bird and flight their own depth. |
| B ultimates_overview_1, 0:50–2:20 | Sweeping vortex, burning rings, lateral spark fan | Distinguish rotation around an axis from linear acceleration. Do not infer body IDs from colour. |
| B ultimates_overview_2 and dragon_sequence, 2:33–3:20 | Ice dragon at 2:40, white spiral at 2:52, lattice at 2:55, overhead gold diagram at 3:01, amber rise and vertical shaft at 3:10 | Contrast an orbiting, rising attack with the sword's direct line. |
| B ultimates_overview_2/3, 3:25–6:25 | Pyramid field, pale bird and pink trail, white rush, Dead Attack contacts, green speed field | Colour alone cannot establish move ownership. No new roster assignments. |
| B ultimates_overview_3/4 and eagle_sword_variant, 6:32–7:11 | A different cowl and nose at 7:00, similar blade, feather trail, opponent tumbling in radial light | Keep separate vehicles. No claim that the samples identify a retail model number. |
| B ultimates_overview_4, 7:15–9:45 | Super Straight Dash, Griffon Fang, Beauty Crush/Break, electrical rotation | Separate approach, lift, edge sparks and tumble. |
| B ultimates_overview_5, 9:50–11:25 | Repeated contacts, Big Viper Attack field, Turbo Inferno rotation and flip | Use actual weapon contact to trigger the decisive burst. |

## Evidence boundaries

A is an edited Play & Talk review (8:40), sampled every 8 seconds in overview. B is All Characters Ultimate Attacks (11:34), sampled every 5 seconds. Close sheets span 1–2.5 seconds between samples. Frame timing, unshown transitions, source sound and exact English move translations remain unverified. The two-way spirit showdown is an original gameplay interpretation.

Inspected [GearBuilder](https://github.com/bluenoise-paladin-j/CGT_GearBuilder) at `4c83dca6b914463043397b2214c4c4a4389c8cec`. Its README attributes the entire game directory to the PlayStation disc. The user's permission covers bluenoise-paladin-j's own implementation. It does not establish redistribution rights to Sunrise/Bandai models, containers, textures, executable, character art or audio. GearBuilder's rules use body + 25 for the weapon and chassis 22 + fit. In this catalogue Phoenix is 19/24/44/49 and Gaiki 4/24/29/49 (body/chassis/weapon/wheel). English part labels Peak Trident and Dragon Claw differ from this project's series terminology. The model codes CGW-06S/S and CGX-05WR and move labels Shining Sword Breaker and King of the Dragon Fighters come from the supplied brief. They are not authenticated by the model parser.

## Next video pass

With the full files, align first input, pose, camera cut, axle acceleration, weapon contact, hit-stop, launch and landing frame by frame. Check the 0:27 and 6:50 jewel cuts, 0:39 and 7:00 front assemblies, the 2:35 move caption, direction of the helix and transition from 3:01 seal to 3:10 beam. Verify actor names against menus. Separately log audio transients, motor pitch ramp, music ducking, voice cues, silence and impact tails. No audio or art should be extracted for redistribution without clearance.
