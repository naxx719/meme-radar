# 03 · Characters (build sheets)

All characters are Roblox-style: blocky limbs, rounded head, expressive eyes, the same proportions
family as `lib7.js` humans. Silhouette first. Every character must read from 30 m away by shape
and colour. Builders: `studio/web/dw/lib/people.js` (makeNPC roles) + lib7.

## MAIN CHARACTER: ELI MARSH (15) = `makeBoy()` (NEVER redesigned)
- Green spiky hair, green zip-up sweater, grey pants, black shoes, exactly as lib7. Height
  ~1.55 m. No hats, no hoods, no outfit changes. Props may be carried (a phone, the shingle,
  school bag).
- Personality: curious, quick, a bit too polite to adults, lies badly (he looks away and touches
  his sweater zip). Walks fast with hands in pockets.
- Lives at 14 Maple Lane with his mother. Year 10 at Wakeford High. Loves the Slow Wheel and old
  maps.
- Secret (Ep1): counted at age ten. The dream was kept.

## Family
**June Marsh (41), mother.** `makeMom()` base.
- Look: brown hair in a low loose bun with strands falling; an **oatmeal knit cardigan** (her
  signature) over a dusty-blue blouse, dark jeans, tan flats, a small gold watch on her left wrist.
- Tired eyes. She holds things with both hands.
- Works as a typesetter at the Wakeford Gazette, on days only.
- She signed the Keeping consent in 2021 and filed Form 13 (transfer) in 2026. Status after Ep1:
  unknown.

**Daniel Marsh, father (absent).** He appears in no photo after 2019. Eli's Registry file has the
father's line blacked out. A deliberate open thread; do not resolve.

## Residents (10)
| Name | Age | Role / where | Build notes (colours · hair · clothes · props · silhouette) |
|---|---|---|---|
| **Ines Morrow** | 61 | Registry intake clerk (Intake 3) | silver chin-length bob, round tortoiseshell glasses on a chain, navy cardigan over a white Peter-Pan collar, grey pleated skirt, gold eye-in-keyhole pin; slim upright silhouette; prop: rubber stamps, a sweet jar |
| **Augustin Hale** | 68 | Registrar General | tall, broad, white swept-back hair, charcoal three-piece suit, gold watch chain, black gloves always on; triangle silhouette; never hurries |
| **Wren Calloway** | 38 | Registry Investigator (office ref21) | dark-brown skin, black hair in a short natural cut, long camel trench coat, olive turtleneck, notebook, red pencil behind the ear; tall-and-narrow coat silhouette |
| **Abel Thorne** | 79 | Retired tower keeper; the old man on the bench | brown flat cap, grey wool overcoat, white stubble, walking stick with a brass bell handle; hunched; **always sits with his back to the tower** |
| **Philippa "Pip" Ferrow** | 8 | Child who dreamed the candy house | yellow raincoat, red wellies, two black puffs of hair, crayon box; tiny bright silhouette; draws whatever she dreams |
| **Dolores Kemp** | 55 | Owner, Kemp's Cold Comforts | pink-and-white striped apron, mint headscarf, round build, scoop in hand; closes at 22:00 exactly, shutter down |
| **Owen Straker** | 34 | Bus driver, Route 1 | navy uniform jacket with gold piping, cap, ginger beard; counting down (`07·I·2027`) but tells nobody; keeps a paper calendar on his dashboard |
| **Sgt. Hollis Brand** | 50 | Night Warden (police) | dark-navy warden coat with reflective gold band, peaked cap, lantern-torch, whistle; square silhouette; walks the square at 23:30 calling "Homeward" |
| **Marisol Vey** | 27 | Dream District tour guide | violet blazer, white trousers, a lanyard, a folded umbrella used as a pointer, bright auburn ponytail; cheerful; her tour script never mentions Old Pell |
| **Sunny Adeyemi** | 15 | Eli's best friend (Ep 2+) | orange puffer vest over a white tee, black cargo trousers, white trainers, round glasses, close-cropped hair, camera on a strap; small and fast |

## Background roles (people.js)
tourist (sun hat, gift bag), guide (violet blazer), clerk (navy cardigan), guard (Registry: black
suit, gold pin), officer/warden (navy coat + gold band), child, elder, parent, shopkeeper (apron),
jogger, dog-walker, works crew (hi-vis yellow over navy).

## Expressions / acting guide (poseHuman)
- Eli: neutral `open/small`; fear `wide/o`; lying `eyes:'open', look away, mouth:'flat'`; grief
  `sad/frown`; relief `happy/small` (rare).
- June: default `sad/small` (a tired smile); the porch scene `cry/flat`. She never shows `grin`.
- Morrow: `open/flat` always. Her kindness lives in her hands and voice, not her face.
