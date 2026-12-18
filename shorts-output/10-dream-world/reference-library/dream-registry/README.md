# Wakeford Dream Registry: reference sheet (Ep1 scope)

The set module is `studio/web/dw/sets/registry.js`, with its canvas textures in `registry_tex.js`. Preview page: `studio/web/dw/view_registry.html?look=&cam=&w=&h=[&folder=open][&wall=after]`. Stills script: `studio/dw/registry/still.js <outdir> <w> <h> look:cam[:t][:query][:name] ...`, run under `nice -n 15` with one Chromium.

- World placement: `ORIGIN = (0,0,-170)`, at the north end of Main Street. The building faces south, toward the clock tower at (0,0,0).
- Interior floor level: `FL = 1.8`.
- The clock tower is drawn with `addTowerImpostor` at its true bearing.

## Images (1080×1920)
| file | cam | look | shows |
|---|---|---|---|
| 01-steps_establish-day.jpg | `steps_establish` | day | Seen from the bottom of the stair: pediment with the Registry seal, frieze reading WHAT IS DREAMED IS KEPT, 8 fluted columns, dark doors, WAKEFORD DREAM REGISTRY plus a small motto over the doors, guard, queue on the west side (S12) |
| 02-corridor_wide-day.jpg | `corridor_wide` | day | Symmetrical stone corridor (ref01) with arches, chandeliers, navy-and-gold town flags on stands, dark double doors, bench (S13) |
| 03-interview_folder-day.jpg | `interview_folder` | day | Eli's record: label MARSH, ELI · 14 MAPLE LN; red COUNTDOWN stamp; OPENED 19 DEC 2021 00:00 · ENDS 19 DEC 2026 00:00; KEPT stamp; visitor sticker; signature "J. Marsh" on the consent line; blue stamp TRANSFER REQUEST — J. MARSH — PENDING (C7) |
| 04-wall_dolly_night-midnight-after.jpg | `wall_dolly_night` | midnight, `wall=after` | Wall of the Counted lit only by the red exit light. Eli's plaque is blank and JUNE MARSH · 19 · XII · 2026 · 00:00 is on the plaque below it (S22) |

## Ep1 camera anchors (world coordinates; `cam.rooms` toggles room visibility automatically)
`steps_establish`, `corridor_wide`, `interview_mw` (S14 two-shot: Morrow on the left behind the desk, visitor chair on the right), `interview_ots_clerk` (S15), `interview_cu_visitor` (S16), `interview_folder` (folder insert), `wall_track` (S17), `wall_dolly_night` (S22).
Other anchors: ext_aerial, ext_tower_view, ext_establish, ext_queue, ext_portico, entry_security, hall_wide, hall_desk, waiting_wide, waiting_low, booths_wide, corridor_door, interview_wide, investig_wide, records_wide, director_wide, ops_wide, ops_map, counted_corridor, atrium_down, atrium_up, archive_aisle, archive_table, archive_cage, archive_door. These rooms are built but were not reviewed for Ep1, so they have no reference stills.

## API
`build(THREE, scene, {look, folderOpen, folderHidden, wall:'before'|'after'})` returns `{group, cams, update(t, ctx), looks, show(rooms[]), setWall(state), wall:{heroX, eliY}, folder:{group, setOpen(k), setVisible(v)}, interview:{morrow, eliSeat:[x,y,z,ry], desk}, plan}`.
Positions inside these objects are LOCAL coordinates; add ORIGIN to get world coordinates.

- Looks: day, golden, blue, night, midnight, archive.
- Eli seated in the right-hand visitor chair: use `interview.eliSeat` with `poseHuman({sit:true, y: FL + .5 - .5*scale})`, scale `SCALE.boy = .335` (about 1.6 m).
- Hero plaques: the column at local x = -23.9 on the north wall (z = -57.6). Eli is at row 6, about 1.64 m above the floor; the blank plaque is directly below it.

## Floor plan (local coordinates)
```
exterior  podium, portico z0..5.5, stair z5.6..10.9, plaza, Main Street to the tower
entry     x -8..8   z 0..-8     security arches, guard desk
hall      x -14..14 z -8..-28   marble, chandelier, reception desk
waiting   x -32..-14 / booths x 14..32 (z -8..-28)
corridor  x -2.5..2.5 z -28..-58 (ref01)
interview x -16..-2.5 z -28..-40 (ref10)   investig x -16..-2.5 z -40..-52 (ref21)
counted   x -40..-2.5 z -52..-58 (ref11)   records x 2.5..26 z -28..-46 (ref16)
director  x 2.5..18 z -46..-58 (ref06)     ops x -16..16 z -58..-82 (ref08 + ref14)
atrium    x 16..34 z -58..-82, down to y -8 (ref03)
archive   x 10..44 z -82..-150, y -8: Ω cage, LOWER WORKS door at (39.5, -8, -149.8)
```

## References and limits
- Only materials, layout and lighting were taken from the user references. The seals, flags and text are all original Wakeford designs.
- Morrow and the background NPCs come from a local rig in registry.js that is compatible with lib7 `poseHuman`; they are not yet `people.js`.
- Frame time is 0.9–1.3 s at 1080×1920, plus about 2.3 s per page load.
- `interview_ots_clerk` and `interview_cu_visitor` have been checked only at low resolution with the visitor chair empty. The director should reframe them once Eli is placed.
