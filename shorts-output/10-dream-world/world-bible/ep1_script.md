# IN THIS TOWN — Episode 1: "KEPT"

Runtime target 84 s (window 75–90 s) · 1080×1920 · 30 fps · cast of 4 speakers.
Sets used (4): `town_center`, `house14` (porch, kitchen, Eli's bedroom), `registry`, `residential`
(Maple Lane street only). The nightmare is NOT a separate set: it is `town_center` belfry/aerial in
the stylised MIDNIGHT look with dream-violet grade (ref26/27).

**Logline.** Fifteen-year-old Eli Marsh dreams he falls from the clock tower as the Midnight Bell
rings. When he goes to the Dream Registry to report his first death dream, the clerk already has his
file: he was counted five years ago, the night he dreamed it at ten. The Registry *kept* the dream
with his mother's signature, so he could live five good years without knowing. Tonight is the night.

**Twist (layered).**
1. It is not a new death dream. It is an old one coming back. The Registry removed it ("kept" it)
   from his memory when he was ten. His countdown ends **tonight at 00:00**.
2. His mother has known every single day. She also filed something: a
   `TRANSFER REQUEST — J. MARSH — PENDING` stamp, visible in his file for 12 frames.
3. The bell rings twelve times and Eli is still alive. Then it rings a **thirteenth** time. The swing
   beside him is empty. On the Wall of the Counted his panel is blank and a new panel reads
   JUNE MARSH.

**Open question for Ep 2:** where did June go, and what does the Registry do with what it keeps?
The thirteenth strike has never been heard in Wakeford. (Ep 2 can start in the Forbidden Underground.)

---

## Characters (speaking)
| Tag | Who | Model | Voice note |
|---|---|---|---|
| NARR | Narrator | — | shared spec: am_adam*0.6 + am_michael*0.4, speed 0.92 (0.86 on emotional lines) |
| ELI | Eli Marsh, 15 (main character) | `makeBoy()` UNCHANGED | young male, light, quick; a blend clearly different from the narrator |
| JUNE | June Marsh, 41, his mother | `makeMom()` + cardigan per bible | warm, tired, low; never cries on screen until the porch |
| MORROW | Clerk Ines Morrow, Registry intake clerk, ~60 | `makeRegistryClerk()` (people.js) | precise, kind, unhurried; old-fashioned |
Non-speaking: townspeople (old man who will not look at the tower, woman reading a countdown notice,
child drawing at a bench, shopkeeper pulling a shutter, two works crew at the candy house).

---

## (a) Beat outline with timings

| # | Time | Beat | Purpose |
|---|---|---|---|
| B1 | 0.0–8.5 | THE FALL. Midnight, violet sky. Eli stands in the belfry beside the swinging bell. The bell strikes; the floor tilts; he falls past the glowing clock face. Opening line at 0.2 s. | Hook; states the rule; plants the tower/bell. |
| B2 | 8.5–15 | WAKE. Dawn, Eli's bedroom. He jolts up. On his blanket: a wet copper-green roof shingle. Behind the door, half-hidden: a child's crayon drawing of the tower with a tiny falling figure. | Rule 3 (manifestations stay); clue C1, C2. |
| B3 | 15–26 | KITCHEN. June is already up, dressed in yesterday's clothes, pancakes stacked high. Kitchen calendar: today circled in red many times. "Did you dream?" He lies. "Be home before the bell." | Character; mother's dread; clues C3, C4, C5. |
| B4 | 26–37 | TOWN. Clocktower Square, morning. A pink candy house stands on what was an empty lot; work crew tape it off. Countdown ads, notices: "BELL 00:00 · TWELVE STRIKES · BE HOME BY THE FIRST." Old man refuses to look at the tower. Eli looks up: one shingle missing on the spire. | World through events; rule 1/3; rule of twelve (C6); C1 pays off. |
| B5 | 37–48 | REGISTRY. Steps, seal, corridor (ref01), intake. Interview room (ref10). Eli: "I fell. From the bell." Morrow stops typing at his name. She already has a thick, old folder. | Mystery escalates. |
| B6 | 48–60 | THE FILE. COUNTDOWN stamp. Opened 19 DEC 2021, 00:00. Ends 19 DEC 2026, 00:00. "You've been counted, Eli. Five years ago tonight." He was ten. Mother signed. "What is dreamed is kept." TRANSFER stamp in frame (C7). | Twist 1. |
| B7 | 60–66 | WALL OF THE COUNTED. He walks the grey corridor. His panel: ELI MARSH · 19 · XII · 2026. Morrow: "They always come back on the last night." | Twist lands visually. |
| B8 | 66–77 | HOME, BLUE→NIGHT. Maple Lane empties, shutters, porch lights. June waits on the porch swing. "You knew." "Every day." Emotional core. | Emotion; twist 2 reframes B3. |
| B9 | 77–84 | THE BELL. Twelve strikes (montage 1·2 … 11·12). Alive. Silence. A thirteenth strike. The swing beside him is empty, still rocking, her cardigan on the slats. "Mom?" | Twist 3. |
| B10 | 84–88 | STING. Wall of the Counted: his panel blank; a new panel: JUNE MARSH. Final line. | Open question → Ep 2. |

---

## (b) Final narration + dialogue (caption-ready; one line = one TTS phrase)

**B1 (0.2 s)**
- NARR: In this town, every dream becomes real.
- NARR: Even the nightmares.
- NARR: But if you die in one…
- NARR: you die five years later.
  *(SFX: the bell's first strike lands on "die". Fall begins on the second strike; cut to black on the third.)*

**B2**
- NARR: Eli Marsh had never died in a dream.
- NARR: Not that he remembered.
- *(Eli picks up the shingle; it drips. No line.)*

**B3**
- JUNE: Morning. I made the blueberry ones.
- ELI: It's Thursday.
- JUNE: So?
- JUNE: Did you dream last night?
- ELI: No.  *(beat; he hides the shingle in his sweater pocket)*
- JUNE: Be home before the bell. Tonight, please.
- JUNE: Not one minute late.

**B4**
- NARR: Every morning, Wakeford wakes up to what it dreamed.
- NARR: A child's dream left a candy house on Ferrow Street.
- NARR: Death dreams must be reported. Within a day.
  *(Eli looks up: the spire, one shingle missing. Music drops out.)*

**B5**
- MORROW: Name of the dream?
- ELI: I fell. From the bell.
- MORROW: And your name?
- ELI: Eli Marsh. Fourteen Maple Lane.
  *(Morrow stops typing. She reaches below the desk without looking. A thick, faded folder.)*

**B6**
- MORROW: You've been counted, Eli.
- MORROW: Five years ago tonight.
- ELI: I've never even been here.
- MORROW: You were ten. You came in your pyjamas.
- MORROW: Your mother signed for us to keep it.
- ELI: Keep what?
- MORROW: The dream. What is dreamed is kept.

**B7**
- MORROW: They always come back on the last night.

**B8**
- NARR: At eleven, the shops close. At half past, the windows.
- ELI: You knew.
- JUNE: Every day.
- ELI: Why didn't you tell me?
- JUNE: You'd have spent five years dying.
- JUNE: I wanted you to spend them living.

**B9**
- *(Bell: strikes counted in SFX; June holds his hand; on 12 he breathes out.)*
- *(Silence 1.2 s. Thirteenth strike — lower, wrong pitch.)*
- ELI: Mom?

**B10**
- NARR: The Midnight Bell rings twelve times.
- NARR: Tonight, someone paid for thirteen.

Banned phrases check: none of "Nobody knew why…", "But something was wrong.", "Until one day…",
"He never expected what happened next.", "little did he know", "everything changed", "a chill ran
down". ✔

---

## (c) Shot list (20 shots)

Look keys: day / golden / blue / night / midnight. "MID-DREAM" = `town_center` midnight look +
dream-violet grade (ref26/27: violet streaked sky, glowing warm clock face, teal-green windows).

| S | t (s) | Set | Look | Camera | Action | Clue visible | SFX / music |
|---|---|---|---|---|---|---|---|
| 01 | 0.0–3.0 | town_center | MID-DREAM | AERIAL slow push toward belfry, tower centred | Eli tiny in the open belfry beside the huge bell; bell starts its swing | Clock face reads 00:00; town flag on the square | Low drone; bell strike #1 at 1.9 s |
| 02 | 3.0–5.8 | town_center (belfry) | MID-DREAM | FULL-BODY, inside belfry, bell left of frame | Bell swings past; floorboards tilt; Eli grabs a beam, loses grip | Copper-green shingles on the spire edge (one loose) | Strike #2, wood crack |
| 03 | 5.8–8.5 | town_center | MID-DREAM | TRACKING down the tower face (camera falls with him, wide) | Eli falls past the glowing clock face; fade to black before ground | The clock face hands at 00:00 | Strike #3 cut off by a gasp; hard silence |
| 04 | 8.5–11.5 | house14 / bedroom | day (dawn, cold) | MEDIUM-WIDE from the foot of bed | Eli jolts upright, gasping; morning light through blinds | On the blanket: wet copper-green shingle (**C1**) | Breath, birds, distant traffic |
| 05 | 11.5–15.0 | house14 / bedroom | day | OTS from behind Eli toward the door | He picks up the shingle, looks at it; door swings half shut revealing behind it a faded crayon drawing pinned at child height: tower + tiny falling figure, "ELI, 10" (**C2**) | C1, C2 (not emphasised, 0.8 s in clear view) | Water drip on floorboards |
| 06 | 15.0–19.0 | house14 / kitchen | day | ESTABLISHING wide of kitchen (window, fridge, table) | June at the stove, still in yesterday's clothes and cardigan; a tall stack of pancakes; Eli enters | Wall calendar: 18 DEC circled many times in red (**C3**); fridge: five photos of the same porch, one per year, labelled 2022–2026 (**C4**) | Kitchen hum, sizzle; soft piano motif begins |
| 07 | 19.0–23.0 | house14 / kitchen | day | MEDIUM-WIDE two-shot across table | "Did you dream last night?" "No." He slides the shingle into his pocket | Registry envelope on the counter under the fruit bowl, seal visible, "COPY — CONSENT TO KEEP" (**C5**) | — |
| 08 | 23.0–26.0 | house14 / kitchen | day | OTS from Eli onto June | "Be home before the bell…" June grips the spatula; her eyes red | June's watch: she has it set to a countdown face (glint, no numbers needed) | Piano holds one note |
| 09 | 26.0–30.0 | town_center | day | ESTABLISHING wide of Clocktower Square, tower centred, traffic, pedestrians | Eli crosses at the crosswalk; on the far side the pink candy house on the empty lot, crew with tape | Info screen: "BELL TONIGHT 00:00 · TWELVE STRIKES · BE HOME BY THE FIRST" (**C6**) | Town ambience, bus brakes; music: light, music-box |
| 10 | 30.0–33.5 | town_center | day | TRACKING with Eli along the shopfronts (side-on, full body) | Background stories: old man on a bench with his back to the tower; woman frozen at a countdown notice; shopkeeper sweeping | Billboard: "KNOW YOUR DATE. REPORT EVERY DREAM." with Registry seal | Footsteps, café chatter |
| 11 | 33.5–37.0 | town_center | day | LOW ANGLE from behind Eli up at the tower (Eli lower third, tower fills frame) | He stops, looks up. The spire has one dark gap where a shingle is missing (**C1 pays off**) | C1 pay-off | Music drops out; one distant pigeon wing-flap |
| 12 | 37.0–40.0 | registry | day | ESTABLISHING from the bottom of the steps, columns, dark doors, seal | Eli climbs the stair toward the dark doors, small against the columns | Motto above door: WHAT IS DREAMED IS KEPT | Wind, flag rope ticking |
| 13 | 40.0–43.0 | registry / corridor | day | WIDE symmetrical corridor (ref01), chandelier | Eli walks toward the intake doors; clerk silhouettes behind glass | Navy-and-gold town flags by the doors | Echoing footsteps, clocks ticking |
| 14 | 43.0–48.0 | registry / interview room | day (interior lamps) | MEDIUM-WIDE: desk + 2 chairs, round wall lights (ref10); Morrow left, Eli right | "I fell. From the bell." "And your name?" Morrow stops typing, reaches under the desk | Desk nameplate: I. MORROW · INTAKE; a jar of wrapped sweets for children (she's done this with kids before) | Typewriter-keyboard clicks stop dead |
| 15 | 48.0–54.0 | registry / interview room | day | OTS from behind Morrow onto Eli; folder in foreground on the desk | She opens a thick faded folder: red COUNTDOWN stamp, OPENED 19 DEC 2021 00:00 · ENDS 19 DEC 2026 00:00; a child-size handprint visitor sticker clipped inside | **C7**: second stamp, lower right, "TRANSFER REQUEST — J. MARSH — PENDING" (in focus ≈0.4 s, readable on pause) | Deep sub hit on "counted" |
| 16 | 54.0–60.0 | registry / interview room | day | CU (1 of max 3) Eli's face, slow push | "You were ten… Your mother signed… What is dreamed is kept." | — | Sustained string tone |
| 17 | 60.0–66.0 | registry / Wall of the Counted | day (cold fluorescents) | TRACKING alongside Eli down the grey-carpet corridor of name panels (ref11), then holds on one panel | His panel: ELI MARSH · 19·XII·2026 · 00:00. Morrow at the corridor end: "They always come back on the last night." | Two panels below his: one BLANK panel, already mounted (**C8**) | Hum of lights; heartbeat-like kick |
| 18 | 66.0–71.0 | residential (Maple Lane) | blue → night | AERIAL / high establishing down Maple Lane toward No. 14, clock tower on the skyline (impostor, correct bearing) | Street empties: a neighbour pulls a kid inside, shutters close, porch lights on one by one | Tower clock 23:40 on the skyline | Doors, shutters, wind; music returns low |
| 19 | 71.0–77.0 | house14 / porch | night | FULL-BODY two-shot from the front path: June and Eli on the porch swing | "You knew." "Every day." … "I wanted you to spend them living." She takes his hand | June's cardigan; her Registry visitor sticker (same design as in folder) still on her sleeve (**C9**) | Swing chain creak; piano returns |
| 20 | 77.0–82.5 | house14 / porch | midnight | MEDIUM-WIDE locked, slow push; tower glow on horizon behind them | Bell strikes 1…12 (montage cuts 1,2,3 / 10,11,12); on 12 Eli exhales, laughs-cries. Silence. Strike 13, lower. Camera's slow push reveals the swing seat beside him empty, still rocking; cardigan on the slats | C9 on the cardigan | 12 strikes; 1.2 s silence; detuned 13th strike; swing creak only |
| 21 | 82.5–84.0 | house14 / porch | midnight | MW reverse from behind Eli onto the empty lane | "Mom?" | — | Room tone |
| 22 | 84.0–88.0 | registry / Wall of the Counted | midnight (dark, single red exit light) | SLOW DOLLY onto the panels | Eli's panel is now blank. The blank panel below is filled: JUNE MARSH · 19·XII·2026 · 00:00. NARR final two lines. Hard cut to black on "thirteen". | C8 pays off | Low bell resonance; final sting on "thirteen" |

Total 88.0 s. If audio runs long, drop S10 or S21 first.

---

## Clue list (plant → pay-off)
| ID | Clue | Planted | Pays off |
|---|---|---|---|
| C1 | Wet copper-green shingle on his blanket | S04/S05 (≈9 s) | S11 gap in the spire (≈35 s): the dream was physically real |
| C2 | Child's crayon drawing, tower + falling figure, "ELI, 10" behind bedroom door | S05 (≈13 s) | S16 "You were ten": he drew this dream five years ago and forgot |
| C3 | Calendar, 18 DEC circled many times | S06 (≈16 s) | S15/S17 date: the last day |
| C4 | Five porch photos 2022–2026 on the fridge, one per year | S06 | S19 "five years living": she counted the five good years |
| C5 | Registry envelope "COPY — CONSENT TO KEEP" under fruit bowl | S07 (≈20 s) | S16 "Your mother signed" |
| C6 | "TWELVE STRIKES" on info screen | S09 (≈27 s) | S20 the thirteenth strike is wrong |
| C7 | "TRANSFER REQUEST — J. MARSH — PENDING" stamp | S15 (≈51 s) | S20/S22 June gone; her name on the wall |
| C8 | Blank panel already mounted under Eli's | S17 (≈63 s) | S22 filled with JUNE MARSH |
| C9 | June's Registry visitor sticker on her cardigan sleeve | S19 | She went to the Registry today too (to file/confirm the transfer) |
| (extra) | June in yesterday's clothes; pancakes on a weekday; June's countdown watch | S06–S08 | She never slept: last morning with her son |

## Rules shown through events (not explained)
Rule 1/3 manifestations appear and stay (shingle, candy house) · Rule 4 records (his file) ·
Rule 5 death ⇒ five-year countdown (stamp dates) · Rule 6 avoiding doesn't help (implied: he was
safely home) · Rule 7 dreams linked to other residents (transfer) · Rule 9 Registry knows more
(kept dreams) · Rule 10 forbidden records (TRANSFER is a form residents are never told about).
