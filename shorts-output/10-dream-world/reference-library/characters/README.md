# Characters reference (v1)
`01-canon-characters.jpg` (1920×1080): June Marsh, Eli Marsh, Ines Morrow, Augustin Hale, shown to scale in metres.
Rendered by studio/web/dw/view_chars.html?scene=family through studio/dw/chars/still.js.

Library: `studio/web/dw/lib/people.js`
- `makeJune()` (alias `makeMum`): oatmeal knit cardigan #c9b089 over a dusty-blue blouse #7f9bb8, dark jeans #2a3550, tan flats #c8a070, brown low bun #6b3e26 with loose strands, gold watch on the left wrist (arms[0]). Default face is lib7 `sad/small`. Scale 0.361 (about 1.68 m).
- `makeMorrow()` (alias `makeRegistryClerk`): silver chin bob #b4b4ba, round tortoiseshell glasses on a gold chain, navy cardigan #1f2a44 with gold buttons, white Peter-Pan collar, grey pleated skirt #5e5e66, Registry keyhole-eye pin, MORROW name tag, and a rubber stamp in her right hand (`P.items.stamp`; pass `{stamp:false}` to hide it). Default face `open/flat`. Scale 0.353.
- `makeHale()` (alias `makeRegistryDirector`): charcoal three-piece suit #3a3d44, white swept-back hair, black gloves, gold watch chain, Registry pin. Scale 0.408.
- Eli is lib7 `makeBoy()`, unchanged. Use scale 0.335 (about 1.56 m), or `makeBoyW()`, which sets `P.scale`.
- Pose with `poseNPC(P,{t,x,z,ry,walk,sit,eyes,mouth,talk,...})`. It wraps lib7 `poseHuman`, uses `P.scale` automatically, and falls back to the character's default eyes/mouth. You can also call `L.poseHuman(P,{...,scale:P.scale})` directly.
