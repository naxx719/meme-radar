# IN THIS TOWN · Ep1 "KEPT": production notes

- **Video:** `in-this-town-ep1-kept.mp4`, 89.8 s, 1080×1920, 30 fps, H.264 (crf 20, maxrate 7M) + AAC 192k, loudness -14.1 LUFS integrated, true peak -1.5 dBTP. Size 81 MB.
- **Script:** `../world-bible/ep1_script.md`. The final spoken text differs slightly from it: two kitchen lines ("It's Thursday." / "So?") and the narrator's "At eleven, the shops close…" were cut to fit 90 s.
- **Production files (scratch studio):** `studio/dw/ep1/` holds script.json, tts.py (Kokoro), timeline.py, subs.py, mix.py, render.js, assemble.sh, and per-shot renders under render/. The shot code is in `studio/web/dw/ep1/shots.js` and the page is `studio/web/dw/ep1.html`.
- **Voices:**
  - Narrator: Kokoro am_adam×0.6 + am_michael×0.4 at speed 0.92, the series spec. CapCut "Adam" is not reachable from here.
  - Eli: am_puck/am_liam blend pitched up.
  - June: af_sarah/af_heart blend.
  - Morrow: bf_emma/bf_isabella blend with a light room echo.
  - To swap narration, replace `studio/dw/ep1/audio/<scene>_<i>.wav`, then re-run timeline.py, subs.py, mix.py and assemble.sh.
- **Captions:** Montserrat ExtraBold 64 px, white with black outline, no box, bottom-centre at MarginV 440, 2–5 words per chunk. Timing comes from each phrase's audio, with chunk splits snapped to pauses. Speakers have subtly different colours, and up to one gold emphasis word per chunk.
- **Sound:** studio/dw/sound library (bell strikes, the wrong 13th strike, ambiences, theme variants), mixed in mix.py. Music ducks under speech.

## Shot list (start s)
| Shot | Start | Set / look | Camera | Action |
|---|---|---|---|---|
| S01 | 0.00 | town_center / midnight | aerial push to belfry | Eli tiny in the belfry, bell swinging, clock 00:00 |
| S02 | 3.00 | town_center / midnight | inside belfry, behind Eli | bell over him; he tips toward the rail |
| S03 | 5.90 | town_center / midnight | tracking down the clock face | the fall, fade to black |
| S04 | 8.76 | bedroom / dawn | medium-wide from bed foot | jolts awake; shingle on the blanket |
| S05 | 11.60 | bedroom / dawn | high OTS to door | holds the shingle; door swings shut |
| S05b | 13.00 | bedroom / dawn | insert | crayon drawing "ELI, 10" |
| S06 | 15.12 | house14 kitchen / day | wide | June at stove, Eli comes in |
| S07 | 18.10 | house14 kitchen / day | two-shot over the table | "Did you dream?" / "No." |
| S07c | 21.30 | house14 kitchen / day | insert | calendar 18 circled ×5; COPY — CONSENT TO KEEP envelope |
| S08 | 22.80 | house14 kitchen / day | OTS onto June | "Be home before the bell." |
| S09 | 26.44 | town_center / day | low establishing, tower centred | Eli crosses; crowd; BELL TONIGHT 00:00 screen |
| S10 | 30.00 | town_center / day | street level | the candy house, crew, LANTERN AVE / FERROW ST |
| S11 | 33.50 | town_center / day | low angle, long lens | the spire with a missing shingle |
| S12 | 35.50 | registry / day | bottom of the steps | Eli climbs |
| S13 | 37.90 | registry / day | symmetrical corridor | walks to intake |
| S14 | 40.10 | registry / day | medium-wide behind Eli | Morrow; "I fell. From the bell." |
| S15 | 45.62 | registry / day | insert | the open folder: COUNTDOWN, dates, TRANSFER REQUEST — J. MARSH |
| S15b | 48.40 | registry / day | OTS from Morrow | "Five years ago tonight." |
| S16 | 51.00 | registry / day | close-up (the only one) | Eli: "You were ten…" |
| S16b | 56.40 | registry / day | wide from the door | "What is dreamed is kept." |
| S17 | 61.26 | registry / day | tracking along the Wall of the Counted | ELI MARSH · 19 · XII · 2026 · 00:00, blank plaque below |
| S18 | 66.36 | residential / blue | aerial down Maple Lane | porch lights; tower on the skyline |
| S19 | 68.10 | residential / night | front path to porch swing | "You knew." "Every day." |
| S19b | 72.00 | residential / night | frontal two-shot, slow push | "…spend them living." |
| S20 | 77.01 | residential / midnight | slow push on swing | bell strikes; 13th strike: June is gone, cardigan, swing rocking |
| S21 | 81.60 | residential / midnight | medium on Eli | "Mom?" |
| S22 | 83.15 | registry / midnight | dolly onto plaques | Eli's plaque blank; JUNE MARSH · 19 · XII · 2026 |

## QC (final pass)
- All 27 shot files were verified complete with ffprobe (frame counts match durations; total 2693 frames = 89.767 s). A 1 fps contact sheet of the final file was reviewed.
- Late fixes:
  - S09: re-shot so the C6 screen no longer blocks the opening.
  - S15: the folder insert is rotated 180° in post so the text reads upright.
  - S19b: re-shot as a clean frontal porch two-shot; the earlier side angle hid Eli behind June.
  - S20/S21: fixed a swing-transform bug that removed Eli and the cardigan after the 13th strike.
- Clue timestamps:
  - C1 shingle: 8.8 s, paid off at 33.5 s.
  - C2 drawing: 13.0 s.
  - C3 calendar and C5 consent envelope: 21.3 s.
  - C6 BELL TONIGHT screen: 26.4 s.
  - C7 TRANSFER REQUEST: 45.6 s.
  - C8 blank plaque: 61.3 s.
  - Payoffs: 13th strike at 80.6 s; JUNE MARSH plaque at 83.2 s.
- Known limitations:
  - Narration uses Kokoro voices, not CapCut "Adam".
  - Eli's grey pants read near-black under the dawn and night lighting.
  - In S07 Eli is mostly off the frame edge.
  - Clue C9 (the sticker) was not built.
  - Nothing was published, and nothing was committed to git.
