# Art book

The first painting set the palette and materials. Built-in OpenAI ImageGen then produced the separate release paintings, wordmark and transparent object sheets. The images in [docs/art](../docs/art) are the production masters the game and site actually read. All references for generation came from this project. The initial style study is represented by its prompt.

The visual target was a room small enough to pick up. Old cloth, edge wear and a thumbprint finish catch a low strip of amber light. The swallow repeats on a mug, a key, the shirt, the moving boxes and the last two cups. A second color of steel comes into the last shot from the other side.

[Room](../docs/play/room.js) draws sprites, occlusion, window light, motes and a moving mesh ribbon. It lights the actual clock segments and draws the disappearing red gap and white crease. Its source rectangles are in the `sheet` table. The fan, hook and cuff move independently. [Site](../docs/site.js) drives the separate playful field guide. The project’s own SVGs include [Sir Clove](../docs/art/knight.svg), [the clock](../docs/mark.svg) and [interface symbols](../docs/icons.js).

## Production files

| Purpose | File |
| --- | --- |
| Dawn bedroom backdrop | [room.webp](../docs/art/room.webp) |
| Tape case, hand, pillow, books and mug | [bedside.webp](../docs/art/bedside.webp) |
| Bed, bedside drawers, fan and alarm | [fixtures.webp](../docs/art/fixtures.webp) |
| Sock, shirt and moving luggage | [laundry.webp](../docs/art/laundry.webp) |
| House key, hook, boxes and ivy | [keepsakes.webp](../docs/art/keepsakes.webp) |
| Landscape painting | [cover.webp](../docs/art/cover.webp) |
| Portrait painting | [portrait.webp](../docs/art/portrait.webp) |
| Wordmark | [lettering.webp](../docs/art/lettering.webp) |
| Epilogue still | [tea.webp](../docs/art/tea.webp) |
| Kit’s sleeve and hand | [nudge.webp](../docs/art/nudge.webp) |
| Social image | [social.jpg](../docs/media/social.jpg) |
| Landscape cover and film poster | [cover.jpg](../docs/media/cover.jpg) |
| Game captures | [Near the rim](../docs/media/nightstand.jpg), [the fold](../docs/media/crease.jpg), [the gap](../docs/media/laundry.jpg), [the clock](../docs/media/clock.jpg) |

The release artwork is stored directly in WebP. The image generation service is not needed to build, play or recapture the media. Regenerate both composites and all four in-engine captures with `npm run stills`.

## Image generation prompts

These are historical generation inputs. Details in the game reflect the final crops and layout.

### Study for light and material (not part of the runtime)

```text
Use case: stylized-concept
Asset type: art direction and finished wide landscape key art for an original indie physics game Five More Meters. No text, no logos, no title, no interface.
An intimate early dawn bedroom cutaway as a lovingly handcrafted miniature. Toy-scale absurd drama. Low side-on view at pillow height. From the far left a very sleepy adult's brown hand in a faded indigo pajama sleeve dotted with tiny ivory stars holds a chunky, rounded sea-green measuring tape case with amber thumb control on a striped pillow. A single long butter-yellow spring steel measuring tape blade with black millimeter ticks bows out across a pile of worn clothbound books and just catches the lip of a large speckled ivory ceramic coffee mug with a cobalt blue hand painted swallow on it. A red retro digital alarm clock with glowing amber digits sits tauntingly in the distance on a wooden dresser to the right, faded teal vintage desk fan, hanging soft laundry. Warm peach sunlight streams through venetian blinds over a cluttered tiny attic room with blue shadows, glimmering dust, patterned quilt. Visual storytelling, tension, delicious cinematic close foreground, art directed shallow focus. Exquisite tactile painted stop motion puppet film, gouache and colored pencil surface wear, matte painted wood, little chips and seams, fabric fibers and embroidery and rich simple silhouettes. Color style deep ink blue and muted jade, bright marigold steel ribbon, persimmon orange and apricot against cool shadows. Asymmetric panoramic horizontal composition, wide 16:9, a frame from a prestige handcrafted animated short. NOT glossy, no generic 3D, no photoreal people, no watermark.
```

### Dawn bedroom backdrop

```text
Use case: stylized-concept
Asset type: finished clean background plate, very wide panoramic horizontal 2.65:1 landscape image, for side-scrolling cutaway game.
Reference is for the precise handcrafted miniature stop motion film art direction, palette and tiny material details. Make a NEW image of ONLY the distant background of this room, camera looking straight ahead from the same low height, in side-on elevation. The room itself is the subject. We see a faded dark indigo wooden attic wall and ceiling beams, at the left third a small old window with half-closed wooden venetian blinds glowing with pink grapefruit dawn sun streaming through, on the sill a little trailing plant. On the right: a simple high shelf with old sketchbooks, paperbacks and a trailing pothos vine and three or four little taped postcard-sized paintings of swallows and clouds, and a far right angled timber beam. Simple, hushed shapes, visually calm and quiet, not cluttered. Bottom half should be almost entirely dim dark washed blue wooden wall in shadow, mellow muted navy negative space all the way down. Top has a bit of shadow. Warm backlighting, soft shadows. Consistent slight lens defocus on this whole distant wall; we will add the sharp foreground scene in the game engine. Beautiful handmade cozy sleepy painted wood, faded chipped paint, sunlit dust. Panoramic, frame the entire wide wall.
CRITICAL: absolutely NO foreground whatsoever, no hand, no bed, no blankets, no tape, no clock, no tables, no mugs, no fan, no chairs, no hanging laundry, no dressers, no people, no UI, no type. No bright white. No bokeh circles or graphic effects.
```

### Tape case, hand, pillow, books and mug

```text
Use case: precise-object-edit
Recreate the key foreground props from the reference as FOUR individual completely separate game sprites. Transparent alpha image for a 2 by 2 game sprite sheet. Side view, straight-on, near orthographic projection. Preserve tactile handmade painted stop-motion wood and woven fabric miniature, gorgeous scuffed paint and detail, peach rim of light on upper left, warm shadows.
Divide image into 4 equal quadrants with NO visible grid. Each sprite is isolated completely within its own quadrant separated from the other objects by generous clear air. NO overlap, NO ground shadows, NO background or atmospheric haze. Keep a clear gutter between rows AND columns.
TOP LEFT: exactly the same sleeper's single brown hand curling around the sea-green tape measure case with thumb resting on the orange trigger, indigo pajama cuff with cream stars extending horizontally off to the left. Side elevation facing towards right, no pillow. Only the closed tape measure and hand. No extended blade at all. No yellow ribbon exiting the case.
TOP RIGHT: a soft, wide, plump bed pillow in faded indigo and ivory vertical stripe ticking fabric from the reference, slight depression on top, lying horizontal, seams, side on. No hand or tape.
BOTTOM LEFT: stack of four old clothbound books (navy, green, rust, brown) lying horizontally in a stepped pile with the top edge almost flat horizontal. Embossed tiny gold leaves, worn paper, ribbons.
BOTTOM RIGHT: one single large ivory speckled ceramic mug with the hand painted navy swallow and gold rim. Profile. Big loop handle on its LEFT side, open hole through it to the transparent background. Level top, only a sliver of the inside visible.
No writing, no labels. NO tape strip in ANY section! All props complete and separate against transparent alpha only.
```

### Bed, bedside drawers, fan and alarm

```text
Use case: precise-object-edit
Create another game prop sprite sheet for this exact same stop motion miniature cutaway world. Four SEPARATE completely isolated objects in precisely two rows and two columns on transparent alpha. Camera orthographic straight-on front elevation at desk height, very little perspective. Gorgeously real fibers and hand-painted wood texture, warm peach raking sunrise from upper left, deep ink shadows, little imperfections and stitching. Air gap gutters between all objects, each complete.
TOP LEFT: a stout persimmon red-orange vintage electric alarm clock with squat feet and a huge dark blank black smoked glass inset rectangular display, absolutely NO digits or marks, smooth flat top edge where we will add a button. View STRAIGHT ON, horizontally centered, softly rounded rectangular case, tiny brass screws, enamel. No cable, no buttons, no visible control on top.
TOP RIGHT: an old elegant sea green midcentury tabletop fan exactly from the reference, front elevation, five teal blades seen through a spoked fine wire guard and a small round copper hub, on short chipped pedestal stand. Perfectly round symmetrically circular cage.
BOTTOM LEFT: a single wide antique walnut bedside dresser with large rectangular top and two broad wooden drawers with pairs of small brass knobs, as wide as possible within quadrant, plain clean flat edge across the very top with NOTHING on the dresser, front elevation with symmetrical short legs and straight sides, full width, no perspective / no side view.
BOTTOM RIGHT: one handmade patchwork quilt folded over the edge of a mattress, horizontal strip of thick blanket, edges slightly irregular, warm rust navy and mustard diamond and star and half circle geometric pattern, embroidered gold visible big stitches. Like reference quilt viewed from side, fills that quadrant. No other bed, no pillow.
No floors or room, no labels or typography, NO drop shadow under any of the four objects, no other objects. All four fully separate on transparent alpha.
```

### Sock, shirt and moving luggage

```text
Use case: stylized-concept
A fresh 2 by 2 game sprite sheet of separate objects for the same miniature bedroom. Match the reference style, physical miniature objects, stop-motion, side view. Sunrise peach light from upper left and dusky indigo shadows. Very tactile woven fibers, chipped warm paint and art directed tiny imperfections. Transparent background. Strictly four separate cutouts, a sprite per quadrant, each within its quadrant, canvas divided into four equal rectangles with no visible grid. Large fully transparent gaps between sprites, no overlaps, no ground shadows, no text.
Top left: a small, faded red and ivory narrow striped cotton sock hanging vertically by its cuff from one small natural wood clothespin, toe angled right. No clothesline.
Top right: a warm pale cream and faded teal blue checkered long sleeve work shirt with gold stitching, sleeve angles down toward the left. Shirt hung up by two little wooden clothespins at shoulders, projecting the pale rolled-up left cuff to the left like a horizontal shelf. Tiny sewn-on gold swallow motif at chest. Shirt hangs straight down. No hanger, no clothesline.
Bottom left: a handsome large scuffed vintage brown ochre leather suitcase with two rich chestnut straps, travel stickers with clouds and swallows, little brass latches and handle on face, facing straight forwards. Lying flat with wide horizontal straight top edge. Seams, stitching.
Bottom right: one single worn whale-blue footlocker trunk with some scratched brass metal corners, beautiful patina, stout latch and leather handle facing camera. Slightly taller than suitcase. Straight horizontal top. No other objects, no people, no room, no words. Keep all objects separate against ONLY transparent alpha.
```

### House key, hook, boxes and ivy

```text
Use case: stylized-concept
Production sprite sheet of four completely isolated items for the scene shown in the reference. The reference is for artistic treatment. Very detailed stop motion miniature props with worn edges, tiny brush imperfections and warm apricot dawn light from upper left. Straight-on orthographic. Transparent alpha in all empty areas. Four SEPARATE cutouts arranged in two columns, two rows, large clear gap between each object. Each in its own quadrant, entirely visible, nothing touching or crossing any other.
TOP LEFT: a single beautiful little old-fashioned brass house key, hanging perfectly vertically down with teeth at the bottom. A cerulean blue enamel oval key fob shaped like a flying swallow on a small brass ring at top. No cord, we will add string in game.
TOP RIGHT: a small silver steel L-shaped flat measuring tape end hook, exactly side-on with three small circular brass rivets in the horizontal upper part, claw turns down at its very right end. No blade or tape. Just the little scuffed steel end hook.
BOTTOM LEFT: pair of tied-up moving boxes made of brown corrugated cardboard with a folded navy blanket peeking out from the top. A tiny taped hand-painted picture of a blue swallow against clouds on one, tan packing tape seams. No writing.
BOTTOM RIGHT: a single small potted trailing pothos plant with beautiful sculpted dark jade heart shaped leaves and a chipped terracotta pot, side view with one long trail of leaves curling to right.
No text. No ground, no background, no drop shadows. All four objects separate and cleanly isolated against genuine transparent alpha.
```

### Landscape painting

```text
Use case: ads-marketing
Create the definitive new cinematic landscape cover illustration for this indie game. No title or words anywhere, just the scene. Extremely wide 2:1 landscape composition designed for text added later in the upper left. Use the reference for tactile miniature stop motion art style, lighting and exact props. NOT a sprite sheet.
At pillow level across the bedroom. The HERO of this image is an impossibly endearing red-orange vintage digital alarm clock, BIG and close on the RIGHT THIRD. Like the rounded chipped persimmon case with stub legs in image 2. It's planted on a stack of old books and a walnut nightstand on the right, in three-quarter view facing us and a little toward the left. Its glowing amber seven segment clock face reads EXACTLY “6:00” and nothing else. A deliciously chunky bright RED wide raised rectangular snooze bar on top with a visible dark space beneath the button. From the extreme bottom left edge a striped pillow and a hint of a sleepy brown hand in blue star pajamas grip the small green tape case. A vivid extended curved yellow steel measuring tape ribbon with black tiny increment tick marks rises in a graceful long sweeping arch from the bottom left, OVER a small swallow mug closer to the middle of the image, curling up toward the RED SNOOZE BUTTON. Little steel hook just about to land on the button. Capture the tension right before the last reach. Gorgeous handmade props, matte paint, patina, worn threads, tiny chips. Distinct foreground, glimmering dust. Soft-focus distant bedroom. Glowing dawn light through Venetian blinds in the TOP RIGHT behind the clock with luminous pink-orange light shafts. Warm coral and apricot rim light on the clock silhouette. A hint of that teal vintage fan, quilt and faded attic blue woodwork. Deep cozy ink blue shadows.
CRITICAL layout: the upper left half of the frame must be a very dark quiet ink navy wall in shadow, relatively empty and clean, ideal negative space to typeset over later. Left foreground hand down near bottom edge of frame. All light and action concentrated on the RIGHT and along the BOTTOM edge. Genuinely dimensional like an extremely detailed handcrafted puppet movie, very tactile, cinematic depth of field. No visible person except the hand. ABSOLUTELY NO writing, typography, logo or UI, except a single clear CLOCK time 6:00.
```

### Portrait painting

```text
Use case: precise-object-edit
This is the finished landscape key art, please REFRAME it as a vertical portrait mobile poster, 9:16 ratio, no typography. Preserve these exact characters, objects, the tactile handmade stop motion movie look, warm peach sunset colored dawn, subtle depth of field, indigo wood tones and lighting. Rearrange to give it a LOT of dark navy blue empty wall above. In the LOWER HALF only, the same red vintage digital alarm clock with the EXACT time 6:00 glowing amber and a big chunky raised RED snooze bar on its top, atop books on the right. Hook of a single long golden yellow marked measuring tape curving from a rough handmade adult hand in indigo star pajamas holding the tape case on the striped pillow at bottom left to the red bar atop the clock. Speckled mug with hand painted swallow, patchwork quilt at bottom, window with glowing blinds only on lower right behind clock. Atmospheric dimly lit indigo attic above.
The ENTIRE TOP 43% of the poster is open negative space with a very dark indigo wood wall in soft focus in shadow for overlaying the logo LATER. The action and bright light are all in the bottom 57%. Keep all important props well inside the image, allowing room at both sides. No logo, no writing, no UI, no lettering, no person other than a hand. Only the clock face reads 6:00.
```

### Wordmark

```text
Use case: logo-brand
Create ONLY a big beautiful custom hand-lettered game title for the supplied handmade indie game art, isolated lettering on fully TRANSPARENT alpha. No background scene. A compact wide horizontal logo in exactly two tightly stacked lines.
LINE 1 spells: FIVE MORE
LINE 2 spells: METERS
No other words or letters. All upper case. Fill canvas width with super legible, bold, delightfully substantial off-kilter, slightly italic chunky vintage brush-sign lettering, hand-painted, inspired by 1950s toy boxes. Both lines same overall width. Top line warm creamy off-white, bottom line huge golden butter-yellow. Slight lively upward slant toward right, opaquely painted on lightly textured wood with scuffs, natural speckles, and small tactile warm highlights on upper edges. Thin dark navy outline and a chunky constant dark brick-red offset extrusion shadow like carved wood type. A couple tiny jaunty pale yellow four-point hand painted sparkles and three short red alarm rays around the far left and far right. Perfect for very dark navy background but leave all canvas outside letters transparent. Nothing behind. NO tape illustration, no boxes or containing badge shapes, no banner, NO props, no clock, no character, no text except FIVE MORE METERS. Aim overall very wide 2.5 to 1 aspect. Retro, charming, professionally designed bespoke title treatment, playful and clean, reading well at phone size.
```

### Epilogue still

```text
Use case: precise-object-edit
Make a new illustrated epilogue still set a few minutes later in the same story. Wide 16:9 composition. A magical, intimate shot of a painted miniature kitchen in that same house, at 6:05 am. NO text, NO watermark, NO clock. Same dimensional carved wood, wool, painted clay puppet stop motion art, tactile scratchy textures, cozy shadows, glowing butter orange dawn light slanting through blinds, just two old mugs of hot tea on a worn pine kitchen tabletop with crumbs and overlaid warm ribbons of light. Shot low from a seated angle. Absolutely quiet.
In the left 1/3, a middle-aged mother's relaxed brown puppet hand with indigo pajama cuff with ochre stars like the references cradles the warm SPECKLED ivory ceramic mug with the hand painted indigo flying swallow motif. In the right 1/3 of the frame, a young adult son's slightly larger warm brown hand in rust corduroy sleeve rests by an old blue enamel mug. Both mugs and hands have real weight and intimate, natural poses. Both hands enter from opposite edges. Only the forearms and hands are visible. Anatomically correct subtle sculpted hands. The two ceramic mugs are treasured, scaled accurately, close to one another and lit against a defocused indigo background of a kitchen with an open packing box and a tipped up green tool box. A tiny matching golden swallow drawing on the second mug. Cups, hands, table edge and rim light details in the center band. Wood table stretches down to lower frame, falls into shadow for laying captions later. Upper 1/4 dark space. Blinds cast shadows on the table, atmospheric scattered dust, faint wisps of steam from both mugs meet like two pairs of wings. Cinematic, heartfelt, fond and still. Full-bleed, no borders or UI. Exclude people except for two hands. No tape, no clutter, no writing.
```

### Kit’s sleeve and hand

```text
Use case: precise-object-edit
We need one isolated anatomical puppet hand sprite for the ending of this stop motion indie game on a transparent background. Recreate only the son's brown clay puppet hand from the right of the tea still. Aim it pointed LEFT as if gently pushing a small object to the left with the pad of the index finger. The object is NOT visible. A very long rust corduroy sleeve runs off to the right. Forearm is perfectly horizontal. The index finger extends horizontally straight out to the LEFT, fingertip is the leftmost thing in the image. Other fingers curled naturally into his palm. Index finger in profile and nail facing up, palm facing down. Side view, straight-on near orthographic projection. Match the warm low-angle lighting, carvings and proportions of the handmade puppet in the tea image faithfully. Silhouette is all important. Only one brown hand, attached to long russet ribbed sleeve which stretches to far right edge. Fingers, hand, cuff and a whole long forearm all fully visible inside the frame. Transparent background, no table, no props, no drop shadows, no lines or border. Horizontal, wide.
```
