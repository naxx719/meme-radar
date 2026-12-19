# Location / reference-sheet index

Maps each location to its set module (`studio/web/dw/sets/<set>.js`), its reference-library folder
(`shorts-output/10-dream-world/reference-library/<folder>/`) and its camera anchors (the names in the
module's `cams`). Checked against the code on 18 Dec 2026, after the Ep1 render started.
Status: **BUILT** means the module exists and was used or rendered · **NOT BUILT** means there is no module.

| Location | Set module | Ref-library folder | Status | User refs | Cam anchors (from code) | Used in Ep1 |
|---|---|---|---|---|---|---|
| Clocktower Square / Town Center (+ belfry, candy house, station front) | `town_center.js` (+ `town_center_kit.js`, `lib/skyline.js`) | `town-center/` | BUILT | ref02, 14, 19, 20, 26, 27 | aerial_establish, aerial_top, aerial_wide_landscape, belfry_aerial, belfry_inside, belfry_eli_wide, tower_fall, tower_close, tower_lowangle, square_establish, square_street_level, east_crosswalk, shopfront_track, bench_oldman, notice_woman_ots, two_scoops, diner, candy_house, pharmacy, souvenirs, station_corner, station_gates, main_street_registry, lantern_ave_east, lantern_ave_west_bridge, fountain_park, bus_stop, newsstand, dream_debris_door, harbor_view_aerial | S01–S03 (midnight dream), S09–S11 |
| Dream Registry (exterior, entry, hall, waiting, booths, corridor, interview, investigator, records, director, ops/map room, Wall of the Counted, atrium, archive) | `registry.js` (+ `registry_tex.js`) | `dream-registry/` | BUILT | ref01, 03, 06, 08, 10, 11, 16, 21 | ext_aerial, ext_tower_view, ext_establish, ext_steps_low, ext_queue, ext_portico, entry_security, hall_wide, hall_desk, waiting_wide, waiting_low, booths_wide, corridor_sym, corridor_door, interview_wide, interview_side, interview_ots, interview_folder, interview_cu_visitor, investig_wide, records_wide, director_wide, ops_wide, ops_map, counted_track, counted_corridor, counted_panel, atrium_down, atrium_up, archive_aisle, archive_table, archive_cage, archive_door | S12–S17, S22 |
| Eli's bedroom (14 Maple Lane, upstairs) + June's sewing room + Registry employee flat | `bedroom.js` (+ `bw_util.js`) | `bedrooms/` | BUILT | ref13, 14, 04 | bed_foot, bed_ots_door, door_drawing, shingle_cu, boy_wide, boy_clocks, boy_window_ots, boy_desk, boy_door, boy_top, boy_floor, sew_wide, adult_wide, adult_bed, adult_window, adult_nightstand | S04, S05, S05b |
| 14 Maple Lane interior (kitchen, hall, living room) | `house14.js` (+ `_house14_shell.js`) | `house-14-maple-lane/` | BUILT | ref04, 17/18 | kitchen_wide, kitchen_table2, kitchen_ots_june, kitchen_calendar, kitchen_fridge, hall_front, hall_stairs, living_wide (+ all residential cams) | S06–S08 |
| Lantern Hill / Maple Lane / Hill Green / porch / Harbor Row | `residential.js` (+ `_res_lib.js`, `_house14_shell.js`) | `residential/` | BUILT | ref05, 09, 12, 17, 18 | maple_aerial, lantern_hill_aerial, green_aerial, green_fountain, maple_street, maple_street_east, no14_front, no14_wide, porch_front, porch_push, porch_reverse, chalk_drawing, fence_talk, envelope_porch, rundown_16, bus_stop, harbor_aerial, harbor_boardwalk, skyline_west | S18–S21 |
| Forbidden Underground | `underground.js` | (none yet) | BUILT | ref24, 25 | platform_wide, platform_reverse, track_level, cake_medium, swing_tunnel, stair_sealed, corridor_entry, corridor_red, grin_reveal, office_wide, office_desk, storage_wide, storage_door, gate_pell, hospital_bed, registry_door | — (Ep 2 candidate) |
| Greywood Forest + Stillwater Lake + chapel | `forest_lake.js` | (none yet) | BUILT (not reviewed by the bible) | ref09, 15 | aerial, establishing_shore, boat_pov, reflection_low, dock_wide, dock_reflection, underwater_peek, church_approach, church_back_to_docks, forgotten_road, mr_long, cabin, forest_path | — |
| Dream District | `dream_district.js` | — | NOT BUILT (only the viewer page `view_dream_district.html` exists) | ref22, 23 | — | — |
| Dreamworld / dream transitions | `dreamworld.js` | — | NOT BUILT (viewer page only) | ref14, 26/27 | — | — |
| Nightmare locations | `nm_common.js` (shared lib only) | — | NOT BUILT as a set | ref07, 15 | — | — |
| Old Pell | — | — | NOT BUILT | ref07 | — | — |
| Characters (Eli, June, Morrow, Hale, NPC roles) | `lib/people.js` | `characters/` | BUILT | — | makeBoyW, makeJune/makeMum, makeMorrow/makeRegistryClerk, makeHale, makeNPC(seed, role) | all |
| Town map | `world-bible/town-map.png/.svg` | — | BUILT | ref02, 05, 09 | — | — |

Ep1 per-shot camera positions (several are tuned variants of the anchors above) are in
`studio/web/dw/ep1/shots.js`.

Rule: when a location appears again, shoot it from its set and a cam anchor. Never rebuild it.
