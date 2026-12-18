# Town Center: Clocktower Square, WAKEFORD

Module: `studio/web/dw/sets/town_center.js` (with its helper `town_center_kit.js`). ORIGIN is [0,0,0], at the foot of the clock tower.
Preview: `web/dw/view_set.html?set=town_center&look=day|golden|blue|night|midnight`. Stills: `nice -n 15 node dw/still.js town_center <out> 1080 1920 look:cam`.
The far tower for other sets: `web/dw/lib/skyline.js` provides `addTowerImpostor(group, ORIGIN, {look, time:[23,40]})`.

## Images (1080×1920)
| file | cam | look | shows |
|---|---|---|---|
| 01-square_establish-day.jpg | square_establish | day | Street-level shot down Main St S, tower centred, zebra crossing in the foreground. Info screen C6 reads "BELL TONIGHT 00:00 · TWELVE STRIKES · BE HOME BY THE FIRST" (a large screen by the crossing and a small one on the plaza). Town flag, Registry billboard. The cam target was nudged right after this render. |
| 02-tower_lowangle-day.jpg | tower_lowangle | day | Low angle up the tower. The missing spire shingle (C1) shows as a dark gap on the south face. |
| 03-belfry_aerial-midnight.jpg | belfry_aerial | midnight | Violet streaked sky with stars (ref26/27), warm clock faces, teal slit windows under the clock, empty square. |
| 04-belfry_inside-midnight.jpg | belfry_inside | midnight | Inside the belfry: the bronze Midnight Bell on its yoke at frame left, floorboards, balustrade, the town beyond. |

## Cam anchors
Ep1 names: belfry_aerial, belfry_inside, tower_fall, square_establish, shopfront_track (track.from/to x −34→34 at z −33.2, shops on the north side), tower_lowangle.
Other anchors: aerial_establish, aerial_top, aerial_wide_landscape, belfry_eli_wide, tower_close, square_street_level, square_establish_high, east_crosswalk, candy_house, bench_oldman, notice_woman_ots, two_scoops, diner, pharmacy, souvenirs, station_corner, station_gates, main_street_registry, lantern_ave_east, lantern_ave_west_bridge, fountain_park, bus_stop, newsstand, dream_debris_door, harbor_view_aerial.

## API (the `api` field of build())
`opts.clockTime=[h,m,s]` or `update(t,{clock:[0,0,0]})` sets the hands (defaults: day 10:10, golden 18:40, blue 20:15, night 21:45:27, midnight 00:00). `update(t,{bell:amp})` swings the bell (midnight default 0.42 rad). `update(t,{floorTilt:rad})` tilts the belfry floor.
`api.belfry`: floorY ≈ 26.87, eliSpot [1.9,26.87,1.4], bellPivot. `api.candy` is the candy-house group (toggle `.visible`). `api.hideCrowd()`. `api.shadowFocus(x,z,ext)`.
Scale: makeBoy at scale 0.34 ≈ 1.6 m in this set.

## Contents
Square: 52 m paved plaza with the tower (41.5 m to the crescent finial). Three lawns with low brick walls and stone pillars (ref19/20). The fountain court is in the SE corner. The ring road has lane markings, parking bays, zebra crossings, traffic lights, storm drains and kerbs.
Shops (sign names): Night & Day Pharmacy, Bookends, The Copper Kettle, Wakeford Gazette, Tick-Tock Clock Repair, Rise & Shine Bakery, Moonrise Diner, Two Scoops, Clean Cut Barbers, Bellini's Trattoria, Spin Cycle Laundry, Nightbloom Florist, Sleep Safe Mattresses, The Regent cinema, Dream Tours, Post Office, Lantern Noodle House, Sweet Dreams Souvenirs, Town Hall (brick, clock cupola), Hotel Meridian, Wakeford Savings, Hollow Market. Generated shop rows run along all four streets.
Disused art-deco Wakeford Central Station (SW corner): chained gates and a NO ENTRY notice.
The candy house stands on the FERROW ST lot (east side, z 11–24), with tape, a "MANIFESTATION · DO NOT TOUCH · WAKEFORD WORKS" sign and 2 crew members.
Dream debris: a door to nowhere with violet light, a giant chess pawn, a sunken piano, stairs to nowhere and a bathtub of black water.
Ads and screens: the Registry billboard (KNOW YOUR DATE… with the 24-hours line), Visit the Dream District, Sleep Safe, Final Five Travel, Two Scoops. Info screens show C6, weather and buses, DREAM REPORT DEADLINE 9 AM, a MIDNIGHT BELL countdown and "LOST: a nightmare… Mr. Long". The newsstand headline reads COUNTDOWN COMPLETE: HARLAN MOSS, 71.
NPCs: an old man on a bench with his back to the tower (−14,−38), a woman at the countdown notice board (4,−39.6), a shopkeeper sweeping, a child chalk-drawing "Mr. Long", tourists and a guide, and 16 walkers. At midnight the crowd is hidden and one shopkeeper pulls down the bakery shutter.
Far context: the Registry stand-in at (0,−178) with its pediment, a water tower, Lantern Hill houses, the forest band, the Hollow River with Dreamgate Bridge, Dream District domes and the bay with mansard silhouettes (ref12).

Refs: ref02/ref14 (toy downtown density, rooftop clutter, water tower), ref05 (road markings, crossings, palms, police car), ref09 (water tower, autumn edge), ref19/20 (brick and pastel shopfronts, striped awnings, low brick walls, black lamp posts), ref26/27 (violet midnight, glowing clock, teal windows).

## Known limits
- NPCs are kit placeholders. dw/lib/people.js and props.js now exist but are not wired in yet.
- Only 4 reference images exist; the full 12–18 sheet was deferred for Ep1 priority. Golden, blue and night looks are built but have not been reviewed in a still.
- The missing shingle is small at tower_lowangle distance (it has to be about 34 m out because the belfry cornice hides the lower spire from closer). Use fov ~25 for a tighter version.
- The tower stone reads a little flat and bright in the day look.
