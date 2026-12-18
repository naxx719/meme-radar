# WAKEFORD sound library (IN THIS TOWN)

All audio is **procedurally synthesised for this project** (numpy/scipy, see the generator scripts). No third-party samples. The only external model used is the local Kokoro-82M TTS (Apache-2.0 weights, already in `studio/models`) to speak 24 throw-away crowd lines (`src/babble_*.wav`, script `babble.py`), which are low-passed, layered and reverbed into unintelligible crowd murmur.

Format: 48 kHz, 24-bit stereo WAV; every file peak-normalised to -3.0 dBFS (stems keep their mix-relative gain), fades on all edges (loops: 3 ms, inaudible at the loop point, which is an equal-power crossfade). Levels are NOT loudness-matched: set them in the mix (ambiences typically -28 to -22 LUFS under dialogue). Master the final episode to -14 LUFS / TP <= -1.5 dBTP.

Regenerate everything: `./gen_all.sh` (single-threaded, nice 15, ~4 min). Scripts: `dsp.py` (helpers, save/catalogue), `music.py`, `bell.py`, `sfx.py`, `amb.py`, `demo.py`, `qc.py` (edge/click/peak check + spectrogram PNGs), `make_readme.py`.

## Signature elements

* **The Wakeford motif** (5 notes, D minor, 66 BPM): **D5 - A4 - Bb4 - F5 - E5** (1-5-b6-3-2): it falls, leans on the sad b6, leaps and is left hanging on the 2nd. Answer phrase used in endings: E5 - C#5 - D5. Played on music box/celesta (+ octave shimmer), doubled by piano. Progression Dm-Bb-Gm-A | Dm-Bb-Gm/D-Asus.
* **The Midnight Bell**: modal synthesis of an old bronze church bell, nominal (strike note) D3 = tonic of the theme, hum D1. 13 partials with minor-third (tierce) profile, each a detuned doublet (beating/warble), prime sharp, tierce & quint slightly flat, inharmonic clang modes, clapper thud; square version adds facade slap echoes. The 13th strike is ~1.3 semitones low with out-of-tune extra partials and a slow sick wobble.
* `demo.wav` - 62 s reel (sting, square day + theme, Registry with stamp + countdown hit, dream shimmer, forest knock, midnight ticking -> clunk -> bell -> 13th strike -> gasp, button). Mastered -14.7 LUFS, peak -1.9 dBFS.

## Episode 1 "KEPT" - cue map (files ready)
| Script moment | File |
|---|---|
| S01-03 belfry fall, strikes #1-#3 | `bell/midnight_bell_strike_close.mp3` (single), or first 3 strikes of `bell/midnight_bell_12_strikes.mp3` (strike n at (n-1)*3.3 s) |
| S02 floor tilts | `sfx/wood_crack.mp3` |
| S03->S04 gasp, hard silence, wake | `sfx/breath_gasp_wakeup.mp3` |
| S04-05 bedroom dawn | `amb/bedroom_dawn_loop.mp3` + `sfx/water_drip_floorboard.mp3` |
| S06-08 kitchen | `amb/kitchen_morning_loop.mp3` (fridge, sizzle, clock), `sfx/pan_sizzle_loop.mp3`; soft motif = `music/wakeford_theme_sad.mp3` |
| S09-11 Clocktower Square day | `amb/town_square_day_loop.mp3` (bus brakes at ~20 s), `sfx/footsteps_pavement_walk.mp3`, `sfx/pigeon_wing_flap.mp3`; light music = `music/wakeford_theme_loop.mp3` (intro bars = music box) |
| S12 Registry steps | `amb/registry_steps_exterior_loop.mp3`, `sfx/flag_rope_clink_loop.mp3` |
| S13 corridor | `amb/registry_interior_loop.mp3`, `sfx/footsteps_marble_walk.mp3`, `bell/clock_tower_ticking_loop.mp3` (clocks) |
| S14 typing stops dead | `sfx/typing_then_stop.mp3` (stops at ~4.2 s) |
| S15 file / stamps / "counted" | `sfx/folder_open_slide.mp3`, `sfx/stamp_thump.mp3`, `sfx/countdown_notice_hit.mp3`, `sfx/sub_hit_deep.mp3` |
| S16 sustained tone | `music/wakeford_theme_dread.mp3` (or `bell/bell_low_resonance.mp3`) |
| S17 Wall of the Counted | `amb/registry_archive_loop.mp3`, `sfx/heartbeat_calm_loop.mp3` |
| S18 Maple Lane empties | `amb/residential_evening_loop.mp3`, `sfx/window_shutter_close.mp3`, `sfx/roller_shutter_down.mp3`, `sfx/door_close.mp3` |
| S19 porch | `amb/porch_night_winter_loop.mp3`, `sfx/porch_swing_creak_loop.mp3`, `music/wakeford_theme_sad.mp3` |
| S20 12 strikes, silence, 13th | `bell/midnight_bell_12_strikes_distant.mp3` (heard from the porch) or `..._12_strikes.wav`; then 1.2 s silence; `bell/midnight_bell_strike_13_wrong.mp3`; `sfx/porch_swing_slowing.mp3` |
| S21 "Mom?" room tone | `amb/midnight_near_silence_loop.mp3` |
| S22 sting on "thirteen" | `bell/bell_low_resonance.mp3` + `music/wakeford_button_3s.mp3` (or `music/wakeford_sting_5s.mp3`) |
| Opening / end card | `music/wakeford_sting_5s.mp3` (bell at 1.35 s), `music/wakeford_button_3s.mp3` |


## The Midnight Bell & clock tower

| File | Length | Loop | Mood | Intended use |
|---|---|---|---|---|
| `bell/bell_low_resonance.mp3` | 14.0 s |  | after-ring, fate | hum/prime/tierce of the bell swelling in and ringing out (no strike) - tails, end cards |
| `bell/clock_mechanism_clunk.mp3` | 3.0 s |  | heavy, irreversible | the tower mechanism engaging before the bell / "something has started" hit |
| `bell/clock_tower_ticking_distant_loop.mp3` | 30.0 s | yes | subtle, quiet | the tower ticking faintly heard in the square at night (layer under ambience) |
| `bell/clock_tower_ticking_loop.mp3` | 30.0 s | yes | mechanical, patient, ominous | inside the clock room / close on a clock face; 1 tick/s, loops seamlessly |
| `bell/midnight_bell_12_strikes.mp3` | 62.5 s |  | dread, ritual, inevitability | the full midnight toll, 12 strikes 3.3 s apart (strike n at (n-1)*3.3 s) |
| `bell/midnight_bell_12_strikes_distant.mp3` | 62.4 s |  | far, muffled | midnight toll heard from residential streets / indoors |
| `bell/midnight_bell_strike_13_wrong.mp3` | 25.1 s |  | WRONG, uncanny | Ep1 thirteenth strike: ~1.3 semitones low, out-of-tune extra partials, slow wobble |
| `bell/midnight_bell_strike_close.mp3` | 26.1 s |  | massive, ominous, beautiful bronze | one strike heard from the belfry / under the tower; hits, title cards |
| `bell/midnight_bell_strike_distant.mp3` | 26.2 s |  | far, lonely | one strike heard from Lantern Hill / inside a bedroom with the window shut |
| `bell/midnight_bell_strike_square.mp3` | 26.2 s |  | ominous, public | one strike as heard in Clocktower Square (facade echoes) |
| `bell/midnight_sequence_full.mp3` | 68.3 s |  | the signature moment | ticking -> mechanism clunk -> 12 strikes; first strike at 7.2 s |

## Music - main theme "Wakeford" and variants

| File | Length | Loop | Mood | Intended use |
|---|---|---|---|---|
| `music/stems/wakeford_theme_drone.mp3` | 72.7 s | yes | stem | theme stem: drone (sum of stems = loop) |
| `music/stems/wakeford_theme_motif.mp3` | 72.7 s | yes | stem | theme stem: motif (sum of stems = loop) |
| `music/stems/wakeford_theme_pad.mp3` | 72.7 s | yes | stem | theme stem: pad (sum of stems = loop) |
| `music/stems/wakeford_theme_pulse.mp3` | 72.7 s | yes | stem | theme stem: pulse (sum of stems = loop) |
| `music/wakeford_button_3s.mp3` | 3.2 s |  | final, unresolved | episode button / end card |
| `music/wakeford_sting_5s.mp3` | 5.5 s |  | ominous wonder | series opening sting / title card (bell hits at 1.35 s) |
| `music/wakeford_theme_dread.mp3` | 46.0 s |  | dread, wrongness, slow horror | nightmare / Registry restricted / approaching midnight; 46 s |
| `music/wakeford_theme_full.mp3` | 84.7 s |  | haunting, complete | main theme with ending (credits / long scenes) |
| `music/wakeford_theme_loop.mp3` | 72.7 s | yes | haunting, beautiful, music-box meets cinematic | main theme, 72.7 s, loops seamlessly (20 bars D minor 66 BPM) |
| `music/wakeford_theme_sad.mp3` | 57.2 s |  | tender, grieving, intimate | emotional version (family scenes, loss, the countdown notice read at home); 51 s + tail |

## Location ambiences (seamless loops)

| File | Length | Loop | Mood | Intended use |
|---|---|---|---|---|
| `amb/bedroom_dawn_loop.mp3` | 48.0 s | yes | cold morning, still | Eli's bedroom at dawn: room tone, birds & far traffic through the window |
| `amb/dream_district_loop.mp3` | 48.0 s | yes | wonder, tourist bustle, faintly unreal | Dream District public areas: tourist chatter, footsteps, chimes, airy shimmer, soft D-major pad |
| `amb/dream_world_loop.mp3` | 48.0 s | yes | floating, reversed, airy, uncanny | inside a dream: theme pad slowed an octave & reversed, reversed bell tails, backwards music-box notes, air |
| `amb/forest_lake_night_loop.mp3` | 48.0 s | yes | isolated, watched | Greywood Forest / Stillwater Lake at night: wind in trees, lapping water, owl at 6 & 33 s, three far knocks at 21 s |
| `amb/kitchen_morning_loop.mp3` | 48.0 s | yes | homely, too careful | 14 Maple Lane kitchen: fridge hum, pancakes sizzling, wall clock, birds outside |
| `amb/midnight_near_silence_loop.mp3` | 48.0 s | yes | empty, held breath | midnight streets: wind, a distant dog at 12 s, one far car at ~30 s |
| `amb/porch_night_winter_loop.mp3` | 48.0 s | yes | cold, intimate, waiting | porch at night in December: wind, bare branches, wind chime, one far car |
| `amb/rain_heavy_loop.mp3` | 48.0 s | yes | heavy downpour, thunder far | exterior rain + gutter + distant thunder at 20 s |
| `amb/rain_light_loop.mp3` | 48.0 s | yes | gentle, melancholy | exterior rain on pavement/roofs |
| `amb/registry_archive_loop.mp3` | 48.0 s | yes | cold, sealed, forbidden | Registry restricted archive / Wall of the Counted: deep hum, fluorescent buzz, flickers at 9.5 s & 31 s |
| `amb/registry_interior_loop.mp3` | 48.0 s | yes | hushed, institutional, polite dread | Dream Registry hall/intake: HVAC, distant typing, ticket ding at 18 s, marble footsteps, murmurs, wall clock |
| `amb/registry_steps_exterior_loop.mp3` | 48.0 s | yes | exposed, civic | Registry front steps: wind, flag halyard ticking, town traffic below |
| `amb/residential_day_loop.mp3` | 48.0 s | yes | warm, safe, ordinary | Lantern Hill / Maple Lane: birds, trees, far traffic, kids, dog, wind chime |
| `amb/residential_evening_loop.mp3` | 48.0 s | yes | settling, slightly lonely | Lantern Hill / Maple Lane: wind, far doors, last robin, wind chime |
| `amb/town_square_day_loop.mp3` | 48.0 s | yes | lively, sunny, safe-feeling | Clocktower Square by day: traffic, passers-by, cafe murmur, fountain, birds, pigeons, one bus |
| `amb/town_square_night_loop.mp3` | 48.0 s | yes | quiet, wary, beautiful | Clocktower Square at night: sparse cars, fountain, lone footsteps, faint tower ticking, lamp hum |
| `amb/underground_loop.mp3` | 48.0 s | yes | deep, damp, buried | Forbidden Underground: drips, pipe knocks, steam hiss, far train-like rumble at 14 & 37 s, electrical flicker at 26 s |

## Sound effects

| File | Length | Loop | Mood | Intended use |
|---|---|---|---|---|
| `sfx/alarm_clock_beep.mp3` | 4.6 s |  | annoying, morning | digital alarm clock, 8 bursts of 4 beeps |
| `sfx/breath_gasp_wakeup.mp3` | 2.5 s |  | shock, waking from a nightmare | sharp inhale with throat catch + shaky breaths (gasp peak 0.42 s) |
| `sfx/computer_beep.mp3` | 0.8 s |  | neutral | old terminal double beep |
| `sfx/countdown_notice_hit.mp3` | 4.3 s |  | cold, official, fateful | a countdown notice/stamp is revealed: low hit + muted bell + 5 clock ticks |
| `sfx/door_close.mp3` | 0.8 s |  | neutral | interior door closes: air, thud, latch (hit at 0.25 s) |
| `sfx/door_creak_long.mp3` | 4.2 s |  | eerie | slow old-door creak, 3 s |
| `sfx/door_lock.mp3` | 1.7 s |  | final | key in, turn, bolt clacks home (1.25 s) |
| `sfx/door_open.mp3` | 2.0 s |  | neutral | interior door: latch + short creak |
| `sfx/door_slam_heavy.mp3` | 2.3 s |  | abrupt | heavy Registry door / slam (hit at 0.1 s) |
| `sfx/dream_manifest_shimmer.mp3` | 9.2 s |  | wonder with an edge | something from a dream materialises; bloom at 2.8 s |
| `sfx/flag_rope_clink_loop.mp3` | 22.0 s | yes | lonely, civic | flagpole halyard ticking in the wind (Registry steps); loops |
| `sfx/folder_open_slide.mp3` | 1.5 s |  | neutral | thick card folder dropped on desk (0 s), opened, page slides |
| `sfx/footstep_singles_5surfaces.mp3` | 6.0 s |  | neutral | one step each: pavement 0 s, wood 1.1, marble 2.2, wet 3.3, grass 4.4 |
| `sfx/footsteps_grass_run.mp3` | 3.5 s |  | urgent | running on grass |
| `sfx/footsteps_grass_walk.mp3` | 4.8 s |  | neutral | sneaker walk on grass, 8 steps ~1.9 steps/s |
| `sfx/footsteps_marble_hard_shoes.mp3` | 6.0 s |  | formal, echoing | clerk / official walking in the Registry corridor |
| `sfx/footsteps_marble_run.mp3` | 5.0 s |  | urgent | running on marble |
| `sfx/footsteps_marble_walk.mp3` | 6.2 s |  | neutral | sneaker walk on marble, 8 steps ~1.9 steps/s |
| `sfx/footsteps_pavement_run.mp3` | 3.5 s |  | urgent | running on pavement |
| `sfx/footsteps_pavement_walk.mp3` | 4.8 s |  | neutral | sneaker walk on pavement, 8 steps ~1.9 steps/s |
| `sfx/footsteps_wet_run.mp3` | 3.4 s |  | urgent | running on wet |
| `sfx/footsteps_wet_walk.mp3` | 4.8 s |  | neutral | sneaker walk on wet, 8 steps ~1.9 steps/s |
| `sfx/footsteps_wood_run.mp3` | 3.4 s |  | urgent | running on wood |
| `sfx/footsteps_wood_walk.mp3` | 4.7 s |  | neutral | sneaker walk on wood, 8 steps ~1.9 steps/s |
| `sfx/heartbeat_calm_loop.mp3` | 14.1 s | yes | tense, intimate | heartbeat 64 bpm, 15 beats, loops |
| `sfx/heartbeat_fast_loop.mp3` | 10.2 s | yes | panic | heartbeat 118 bpm, loops |
| `sfx/pan_sizzle_loop.mp3` | 16.0 s | yes | homely | pancakes in a pan, loops 16 s |
| `sfx/paper_rustle.mp3` | 1.7 s |  | neutral | sheet of paper handled / turned |
| `sfx/phone_buzz.mp3` | 2.8 s |  | intrusive | phone vibrating on a wooden table, 3 buzzes |
| `sfx/pigeon_wing_flap.mp3` | 2.1 s |  | startled | pigeon takes off |
| `sfx/porch_swing_creak_loop.mp3` | 20.8 s | yes | tender, then empty | porch swing rocking, chain creaks, 2.6 s period, loops |
| `sfx/porch_swing_slowing.mp3` | 10.6 s |  | empty, aftermath | swing rocking to a stop, no one on it |
| `sfx/riser_4s.mp3` | 4.0 s |  | building tension | riser into a cut at 4.0 s (ends abruptly by design, 40 ms fade) |
| `sfx/riser_reverse_bell.mp3` | 6.0 s |  | dread, signature | reversed Midnight Bell swelling into a hit (ends at 6.0 s) - series signature transition |
| `sfx/roller_shutter_down.mp3` | 2.0 s |  | closing up | shop roller shutter pulled down, hits the ground at 1.3 s |
| `sfx/stamp_thump.mp3` | 0.5 s |  | official, final | rubber stamp hits a file on a wooden desk (hit at 0.06 s) |
| `sfx/sub_hit_deep.mp3` | 3.7 s |  | impact, weight | low impact for reveals (not a jump-scare); phones: pair with a mid layer |
| `sfx/sub_hit_short.mp3` | 3.1 s |  | impact, weight | low impact for reveals (not a jump-scare); phones: pair with a mid layer |
| `sfx/ticket_ding.mp3` | 3.4 s |  | polite, institutional | "now serving" two-tone ding |
| `sfx/ticket_printer.mp3` | 2.3 s |  | mechanical | queue-ticket printer: feed 1.6 s, cutter snap, tear |
| `sfx/typing_loop.mp3` | 12.0 s | yes | routine | continuous keyboard typing, loops 12 s |
| `sfx/typing_then_stop.mp3` | 4.6 s |  | routine -> sudden stop | office keyboard, typing stops dead at ~4.2 s |
| `sfx/underwater_muffled_loop.mp3` | 20.0 s | yes | pressure, drowning | under water, muffled; loops 20 s |
| `sfx/water_drip_floorboard.mp3` | 6.0 s |  | quiet, wrong | water drips on wooden floor (5 drops) |
| `sfx/water_splash.mp3` | 2.8 s |  | sudden | body/object hits water |
| `sfx/whoosh_airy.mp3` | 2.4 s |  | light, dreamy | airy transition into dream (peak 0.8 s) |
| `sfx/whoosh_short.mp3` | 1.4 s |  | swift | quick camera move / cut (peak 0.44 s) |
| `sfx/whoosh_slow_dark.mp3` | 3.2 s |  | heavy, ominous | slow transition, dark (peak 1.2 s) |
| `sfx/window_shutter_close.mp3` | 1.6 s |  | evening, hiding | wooden window shutters swung shut + latch (outdoors) |
| `sfx/wood_crack.mp3` | 2.2 s |  | sudden, structural | belfry floorboards splitting |

## Known limits

* Synthesised voices/creatures (dog, owl, pigeons, birds, gasp) are stylised rather than recorded-realistic; keep them low/distant.
* Crowd murmur is TTS-derived; it reads as murmur, not as individual words.
* Bell low end (hum 37 Hz, prime 74 Hz) is felt on headphones only; on phones the nominal (147 Hz) and upper partials carry it.
* Deliverable copies in `shorts-output/10-dream-world/sound-library/` are 192 kbps MP3 (WAV masters stay in `studio/dw/sound/`).
