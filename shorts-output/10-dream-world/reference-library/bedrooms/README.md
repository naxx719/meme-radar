# Bedrooms — Eli Marsh's room, 14 Maple Lane (Ep1 build)

Module: `studio/web/dw/sets/bedroom.js` (helpers in `bw_util.js`). Preview: `studio/web/dw/view_bedroom.html?look=dawn&cam=bed_foot&cast=1&w=540&h=960`.
Stills: `nice -n 15 node studio/dw/bedroom/still.js <outdir> <w> <h> look:cam[:t][:cast(1)][:name]`. About 1.3 s per frame at 1080×1920.

**Placement.** The room follows the Residential worker's house shell (`_house14_shell.js`). It is the front-west upstairs corner ('kid' windows), with the front window (blinds) facing north onto Maple Lane and the side window (curtains) facing west toward the tower. One assumption: the shell origin is at world (410,0,34.5). The room's floor centre is `BOY_ROOM=[406.275,3.6,36.625]`, it measures 4.25 × 3.95 m, and the ceiling is 2.6 m. Eli is `makeBoy()` at scale 0.335.

**Looks:** dawn (Ep1 S04/S05: cool light, blinds open), day, golden, night (lamp-lit, fairy lights), midnight (moonlight, red alarm digits).

**Ep1 props:**
- **C1:** wet copper-green shingle on the blanket. It is visible by default only in the dawn look. Toggle it with `opts.shingle`, `update(t,{shingle})` or `api.props.shingle.visible`.
- **C2:** faded crayon drawing pinned to the inside of the door at about 1.0 m: violet night, the tower, a tiny green-haired figure falling, and "ELI, 10". The door is on a hinge: `update(t,{door:0..1})`, where 0 is closed (drawing visible) and 1 is open about 80° into the room. `api.props.door` is the hinge group.
- **Clue:** the wall clock runs 3 minutes ahead of the red alarm clock (dawn 6:12 / 6:15).
- **Dressing:** dream journal ("don't go to the end of the dock"), half-filled Registry FORM DR-7, family photo, laptop forum page, corkboard, original posters (The Pale Lanterns, Greywood trail map, Moths Over Wakeford), bookshelf, wardrobe, backpack, skateboard, basketball and rug.

**Cams (world coords):**
- `bed_foot` (S04, from the foot of the bed toward the front window)
- `bed_ots_door` (S05, over the right shoulder of Eli sitting up in bed, with hips ≈ room-local (1.45,0.56,-1.25), ry 0, toward the door)
- `door_drawing`, `shingle_cu`, `boy_wide`, `boy_clocks`, `boy_window_ots` (west window + tower), `boy_desk`, `boy_door`, `boy_top`, `boy_floor`
- Also in the module: `sew_wide` (June's sewing/spare room in the back-east corner) and `adult_*` (a ref13-style dark flat for a Registry clerk, separate location)

**Images:** 01 bed_foot dawn (Eli + shingle) · 02 bed_ots_door dawn · 03 door_drawing dawn · 04 boy_wide night.

**Refs:** ref04 (fairy lights, cosy) · ref14 (cosy bedroom direction) · ref13 (adult flat lighting).

**Limits:**
- The exterior seen through the windows is a lightweight stand-in street, not the Residential set.
- The placeholder facade is off by default.
- The sewing room and adult flat are not reviewed.
- Dreamworld and Dream District are not built yet (postponed until after Ep1).
