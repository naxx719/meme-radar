# Location / reference-sheet index

Maps each location to its set module (`studio/web/dw/sets/<set>.js`), its reference-library folder
(`shorts-output/10-dream-world/reference-library/<location>/`) and its camera anchors.
Status as of the last check of `studio/web/dw/sets/` (18 Dec 2026, 14:30):
**BUILT** = module exists with `cams` · **NOT BUILT** = no module yet. Cam names marked *(req)* are
the ones requested in `studio/dw/story/shot_requests.md`, not confirmed in code.

| Location | Set module | Status | User refs | Cam anchors |
|---|---|---|---|---|
| Clocktower Square / Town Center | `town_center.js` (kit: `town_center_kit.js`) | NOT BUILT (kit only) | ref02, 14, 19, 20, 26, 27 | *(req)* belfry_aerial, belfry_inside, tower_fall, square_establish, shopfront_track, tower_lowangle |
| Dream Registry (exterior, reception, corridor, interview, records hall, Wall of the Counted, map room, investigator, director, restricted hall) | `registry.js` (textures: `registry_tex.js`) | NOT BUILT (textures only) | ref01, 03, 06, 08, 10, 11, 16, 21 | *(req)* steps_establish, corridor_wide, interview_mw, interview_ots_clerk, interview_cu_visitor, wall_track, wall_dolly_night |
| 14 Maple Lane (porch, kitchen, bedroom, attic) | `house14.js` | NOT BUILT | ref04, 13, 17/18 | *(req)* bed_foot, bed_ots_door, kitchen_wide, kitchen_table2, kitchen_ots_june, porch_front, porch_push, porch_reverse |
| Lantern Hill residential (Maple Lane, Hill Green) | `residential.js` (lib: `_res_lib.js`) | NOT BUILT (lib only) | ref05, 09, 17, 18 | *(req)* maple_aerial |
| Harbor Row | (part of residential) | NOT BUILT | ref12 | — |
| Bedrooms / dream transitions | `bedroom.js`, `dreamworld.js` | NOT BUILT (viewer pages only) | ref13, 14 | — |
| Dream District | `dream_district.js` | NOT BUILT (viewer page only) | ref22, 23 | — |
| Nightmare locations | `nm_common.js` (+ view_nm) | NOT BUILT (common lib only) | ref07, 15 | — |
| Greywood Forest + Stillwater Lake | — | NOT BUILT | ref09, 15 | — |
| Old Pell | — | NOT BUILT | ref07 | — |
| **Forbidden Underground** | `underground.js` | **BUILT** | ref24, 25 | platform_wide, platform_reverse, track_level, cake_medium, swing_tunnel, stair_sealed, corridor_entry, corridor_red, grin_reveal, office_wide, office_desk, storage_wide, storage_door, gate_pell, hospital_bed, registry_door |
| Characters sheet | `lib/people.js` + `view_chars.html` | BUILT (lib) | — | — |
| Town map | `world-bible/town-map.png/.svg` | BUILT | ref02, 05, 09 | — |

Rule: when a location appears again, shoot it from its set + cam anchor. Never rebuild it.
