# The prompts

The 55 prompts behind the pictures of this site, word for word, scene by scene.

Unless a prompt says otherwise, the model is **Nano Banana 3** (in Higgsfield), 16:9, 2k, thinking level high.

## How a god is made

1. **Key picture.** One picture of the whole scene. It sets the pose, the light and the colours.
2. **Layers.** The same picture again with things removed: the sky alone, the figure alone, the props alone. Each becomes a layer of the page.
3. **3D shape.** The figure alone goes into an image-to-3D tool.
4. **Drawn again.** The bare model is rendered from the page's camera, and the image model redraws that render in the engraving style. The drawing is laid back onto the model in Blender, so a flat drawing can turn, breathe and move.

The one line that keeps every picture in the same world is the medium: *a richly hand-coloured copperplate engraving*. Change that line and you have a different site.

## The look: where it started

### The first cover

Text only. GPT Image 2.6, 16:9.

```text
Wide cinematic 16:9 scene. A colossal white marble statue of Zeus, bearded, wrapped in heavy carved marble robes, kneels on a storm cloud in the upper left of the frame. The statue is alive and caught in motion: his right arm is drawn back, about to hurl a lightning bolt down at a small modern single-family house with a dark shingle gable roof in the lower right. On that roof stands a tiny marble statue of a roofer wearing a real safety-orange hard hat and a real orange safety harness, calmly looking up at Zeus with one hand on his hip. The statues are real carved stone with crisp chisel detail and soft reflections, lit like physical objects. The sky and clouds behind them are a flat hand-made picture, clearly a different medium from the stone. Safety orange is the only saturated colour anywhere in the picture. The middle of the frame is open sky, left clear. No text, no logos, no watermark.
```

```text
The sky: a page from an antique celestial atlas, deep navy paper engraved with fine white and pale gold ink lines: crosshatched storm clouds, constellation figures, stars, thin compass circles. The marble: smooth pure white marble, softly lit so it stands out bright against the dark engraved sky. The lightning bolt is polished gold.
```

### From stone to hand-coloured engraving

Input: the first cover. This picture sets the medium of the whole site.

```text
Edit this picture: redraw the two marble statues as hand-coloured copperplate engraving figures, exactly the way a 17th-century celestial atlas draws its constellation figures: the forms shaded with fine ink hatching and cross-hatching lines, and transparent washes of colour laid over the lines by hand. They must look printed and painted on the same deep navy page as the sky, flat and inked, part of the atlas itself: not carved stone, not a 3D render, not a photograph.
Zeus: keep his pose, size and place in the frame, his face, hair, beard and robes. Skin in a warm flesh wash, hair and beard in silver grey, the robe in deep crimson with a gold border, a sash of ultramarine blue. The lightning bolt stays gold.
The roofer on the roof: keep his pose, size and place. Work clothes in a pale cream wash, boots in brown. His hard hat and harness in saturated safety orange, the strongest colour in the whole picture.
Keep everything else exactly as it is: the navy sky, the engraved clouds, the constellation figures, the circles, the border and the house. No text, no logos, no watermark.
```

### A new sky: night storm over Los Angeles

Input: the engraving test, plus one picture for the medium. The second block goes in the place marked in the first.

```text
Edit the first picture. Keep Zeus, the roofer and the house exactly as they are: the same poses, sizes, places in the frame, faces, clothes and colours. Replace everything else, the whole navy star-atlas background (the navy paper, the constellation figures, the thin circles, the compass star, the stars and the border line), with a new sky, described below. Draw the new sky as a richly hand-coloured copperplate engraving: fine ink hatching and cross-hatching, with deep saturated washes of colour laid over the lines by hand, the same medium and the same richness as the second picture (use the second picture only for its medium and richness, not for its colours, its place or its figure). The sky must fill the whole frame edge to edge, with no border and no paper margin. Zeus still sits in a great bank of cloud that hides his legs; that cloud takes the colours and light of the new sky. Keep the middle of the picture, the open space between Zeus's reaching hand and the roofer, calmer and darker than the rest, so that pale lettering can be read on it.
The new sky: <one of the three below>
No text, no letters, no logos, no watermark.
```

```text
a night storm rolling in over Los Angeles. Above: a deep teal and indigo night sky with heavy storm clouds lit from within by pale lightning, and a few stars in a clear patch. Below, far beneath the house and reaching to the horizon: the Los Angeles basin at night seen from the hills, a glowing carpet of warm amber street lights in a grid, dark hills on the horizon, tall thin palm trees in silhouette near the house.
```

## The cover

### The sky alone

Input: the cover.

```text
Edit this picture: remove Zeus completely, with his robes and the gold lightning bolt, remove the bank of cloud he sits in, and remove the house and the roofer standing on it. Keep everything else exactly as it is and in the same place: the deep teal and indigo night sky, the storm clouds with their lightning, the stars, the hills on the horizon, the carpet of amber city lights of Los Angeles, and the palm trees, all in the same hand-coloured engraving style. Where Zeus and his cloud were, continue the night sky and the storm clouds naturally; where the house was, continue the city lights, the dark hillside and the palm trees. The picture must be a complete empty night view with no figures and no buildings in the foreground, filling the whole frame to its edges. No text, no logos, no watermark.
```

### Zeus alone, for 3D

Input: the first cover. This picture went into the image-to-3D tool.

```text
From this picture, isolate only the white marble statue of Zeus as a clean reference for 3D modelling. The same statue exactly: same face, hair and beard, same robes, same carving style, same pose with the right arm drawn back and the left arm reaching forward, seen from the same angle. Show the complete figure from head to toes, including the legs, knees and feet that the cloud hides, carved in the same marble. His right fist is closed and empty: no lightning bolt. No cloud, no sky, no house. Plain flat mid-grey background, soft even studio light with no hard shadows, the whole statue inside the frame with space around it. Photorealistic polished white marble. No text, no logos, no watermark.
```

### Zeus, drawn back onto his 3D model

Inputs: a plain render of the 3D model from the page's own camera, then the style picture.

```text
Redraw the white statue in the first picture as a hand-coloured copperplate engraving figure, in exactly the style and colours of Zeus in the second picture: forms shaded with fine ink hatching and cross-hatching lines, transparent washes of colour laid over by hand, like a constellation figure in a 17th-century celestial atlas.
Trace the first picture exactly: the same outline, the same pose, the same size and the same place in the frame, every fold of cloth, every lock of hair, every finger where it is. Do not move, turn, resize, crop or add anything. His raised right fist is closed and empty.
Colours: skin in a warm flesh wash, hair and beard silver grey, the robe deep crimson with a gold border, the sash across his chest ultramarine blue. The rock under his feet: plain grey ink hatching.
Flat and inked, no photographic light, no glossy highlights, not a 3D render. Keep the background the same plain flat navy, with nothing on it. No text, no logos, no watermark.
```

### The roofer alone, for 3D

Input: the first cover.

```text
From this picture, isolate only the small statue of the roofer who stands on the roof, as a clean reference for 3D modelling. Show him large, filling the frame from head to boots: a white marble statue of a roofer in work clothes and work boots, standing with his feet apart, one hand on his hip, the other arm hanging relaxed, head tilted back looking up to the left, calm and unimpressed. He wears a real safety-orange hard hat and a real safety-orange harness with straps over the shoulders, round the waist and round the thighs, and a tool belt. Carved in the same white marble as a classical statue, with crisp chisel detail in the face, the folds of the clothes and the boots. He stands on nothing: no roof, no base, no ground, no floor shadow. Plain flat mid-grey background, soft even studio light with no hard shadows. Photorealistic. No text, no logos, no watermark.
```

### The roofer, drawn back onto his 3D model

Inputs: the render of the model, then the style picture.

```text
Redraw the figure in the first picture as a hand-coloured copperplate engraving figure, in exactly the style of the roofer in the second picture: forms shaded with fine ink hatching and cross-hatching lines, transparent washes of colour laid over by hand, like a figure in a 17th-century celestial atlas.
Trace the first picture exactly: the same outline, the same pose, the same size and the same place in the frame, every strap, buckle, pocket and fold where it is. Do not move, turn, resize, crop or add anything.
Colours: shirt and trousers in a pale cream wash, skin in a warm flesh wash, hair brown, boots brown, tool pouches tan leather. The hard hat and every strap of the harness in saturated safety orange, the strongest colour in the picture. Buckles in grey ink.
Flat and inked, no photographic light, no glossy highlights, not a 3D render. Keep the background the same plain flat navy, with nothing on it. No text, no logos, no watermark.
```

### The house alone

Input: the cover. See-through background.

```text
Edit this picture: keep only the house in the lower right, exactly as it is, in exactly the same position and at the same size in the frame: the same white siding walls, dark shingle gable roof, window with dark shutters, white trim and gutter, seen from the same angle. Remove the roofer standing on the roof and complete the roof ridge where he stood. Remove everything else: the sky, the stars and constellations, the clouds, the statue of Zeus, the border. Everything that is not the house is fully transparent. Photorealistic. No text, no logos, no watermark.
```

### The cloud in front

Input: the cover. See-through background.

```text
Edit this picture: keep only the large engraved storm cloud on the left that the statue of Zeus kneels on, in exactly the same position and at the same size in the frame, in the same antique engraving style: fine white and pale gold ink lines on deep navy. Remove the statue and complete the parts of the cloud it covered, in the same engraved style, so the cloud is one whole billowing bank with a rounded top edge. The cloud is solid: its inside is filled with the deep navy tone and the engraved lines. Remove everything else: the sky, the stars and constellations, the circles, the other clouds, the house, the roofer, the border. Everything outside this one cloud is fully transparent. No text, no logos, no watermark.
```

## Chapter I: Storm Damage (Aeolus)

### The key picture

Input: the style picture. The two blocks are one prompt.

```text
A plate from an antique illustrated book of the Greek gods, wide 16:9, drawn as a richly hand-coloured copperplate engraving in exactly the drawing style of the figures in the reference picture: forms shaded with fine ink hatching, then washed by hand in strong, vivid, transparent colour. Unlike the reference, this plate has a completely different world and palette: no navy page, no star chart, no constellations; the whole background is a full, living, colourful scene. The god Aeolus, keeper of the winds, is the subject of the picture, like the sitter of a grand portrait: large, the picture composed around him, his face clear. He is an old, strong, weathered man with a wild wind-blown silver beard and hair. He keeps a straight, serious face. One modern thing is in the picture, in saturated safety orange, the most saturated colour in it. Leave a calm area of the background in the lower left for a title. No text, no letters, no logos, no watermark.
```

```text
The world: a stormy sunset over the sea cliffs of Aeolus's island, the sky in bands of coral, rose and violet with towering peach thunderheads, a teal sea far below. Aeolus is shown half-length, a little right of centre, turned three-quarters to us, in a deep teal cloak with a gold border whipping in the wind. With a perfectly serious face he holds a modern safety-orange leaf blower in both hands, like a sceptre, and a long engraved gale streams out of it across the sky, bending two palm trees.
```

### The sky alone

Input: the key picture.

```text
Edit this picture: remove Aeolus completely, with his cloak and the orange leaf blower, and remove the stream of wind that comes out of the blower. Keep everything else exactly as it is and in the same place: the coral, rose and violet sunset sky, the peach clouds, the cliffs, the palm trees, the sea and the waves, in the same hand-coloured engraving style. Where Aeolus was, continue the sky, clouds and sea naturally so the picture is a complete empty seascape. Also remove the cream paper border and the ornamental frame: the scene must fill the whole picture to its edges. No figures, no text, no logos, no watermark.
```

### Los Angeles in the distance

Input: the sky alone.

```text
Edit this picture so that the place is unmistakably the coast of Los Angeles at dawn, not a tropical island. Keep everything exactly as it is and in the same place: the coral, rose and violet sky, the peach clouds, the cliffs on the left, the tall palm trees, the sea and its waves, the same hand-coloured engraving style with fine ink hatching, the same colours and the same light. Add only these things, small and far away, drawn in the same engraving style:
1. Far across the bay, on the horizon line in the middle of the picture: the Santa Monica pier reaching out over the water with its Ferris wheel, and behind it, faint in the morning haze, the cluster of downtown Los Angeles towers and a long line of low mountains.
2. On top of the cliffs on the left, among the palms: three or four small Californian homes with pitched shingle roofs, one with a warm lit window.
3. Along the foot of the far shore: a thin line of tiny lights of the coast road.
Do not add any people or figures. Do not change the upper left sky or the right half of the picture. The scene fills the whole frame to its edges, no border. No text, no logos, no watermark.
```

### Aeolus alone, for 3D

Input: the key picture.

```text
From this picture, isolate only Aeolus with the orange leaf blower he holds, as a clean reference for 3D modelling. The same figure exactly: same face, hair and beard, the same teal cloak with its gold border, the same pose, the same hands on the blower, seen from the same angle, drawn in the same hand-coloured engraving style. Show the complete figure from head to feet, standing, including the legs and feet the frame cut off, with the cloak hanging. No wind stream, no sky, no sea, no border, nothing under his feet: plain flat mid-grey background, the whole figure inside the frame with space around it. No text, no logos, no watermark.
```

### Aeolus, drawn back onto his 3D model

Inputs: the render of the model, then the picture above.

```text
Redraw the figure in the first picture as a hand-coloured copperplate engraving figure, in exactly the style and colours of Aeolus in the second picture: forms shaded with fine ink hatching and cross-hatching lines, transparent washes of colour laid over by hand.
Trace the first picture exactly: the same outline, the same pose, the same size and the same place in the frame, the leaf blower, both hands, every fold of the cloak, every lock of hair and beard where it is. Do not move, turn, resize, crop or add anything.
Colours as in the second picture: skin in a warm flesh wash, hair and beard silver grey, the cloak and tunic deep teal blue with a gold Greek-key border, the sandals brown leather. The leaf blower in saturated safety orange with a black tube, the strongest colour in the picture.
Flat and inked, no photographic light, no glossy highlights, not a 3D render. Keep the background the same plain flat navy, with nothing on it. No text, no logos, no watermark.
```

### The roof from the drone

Input: the key picture, for the medium.

```text
A hand-coloured copperplate engraving in exactly the medium of the reference picture: fine ink hatching and cross-hatching, with transparent washes of colour laid over the lines by hand, an antique print made in the morning after a storm.
The scene: a bird's-eye view looking straight down at the roof of one Los Angeles house in the morning after a windstorm. A dark grey asphalt shingle roof with a hip and a ridge, filling most of the frame, seen from a small drone hovering above it; the drone's shadow falls on the shingles. The storm's damage is clear: a patch of shingles torn away showing the pale wooden deck beneath, a few shingles lifted and curled, loose shingles and palm fronds lying on the roof, a bent gutter at the edge. Each damaged place is circled by hand with a bold ring of safety-orange ink, like an inspector's marks on a photograph, with a small handwritten orange number beside each ring, 1 to 4. Around the roof, at the edges of the frame, a little of the yard: a palm tree's crown, a strip of lawn, a driveway.
The only strong colour is the safety orange of the rings and numbers; everything else in soft warm greys, ochres and muted greens. Plain light parchment around the edges of the picture, no frame, no border. No text, no letters except the small numbers, no logos, no watermark.
```

### The orange tarp at night

Input: the key picture, for the medium.

```text
A hand-coloured copperplate engraving in exactly the medium of the reference picture: fine ink hatching and cross-hatching, with transparent washes of colour laid over the lines by hand, an antique print.
The scene: the same night as a storm in Los Angeles, rain still falling in fine slanted lines. The roof of a single-storey Los Angeles house seen from the street at a low three-quarter angle. A large bright safety-orange tarp has just been stretched tight over the damaged part of the roof, held down along its edges by wooden battens nailed through it, its corners folded neatly over the ridge; rain beads and runs off it. A tall aluminium ladder leans against the gutter. The house's windows glow warm yellow; a porch light is on. Above: a deep night-blue sky with heavy storm clouds breaking up, one patch of stars. Palm trees in silhouette, bending a little in the wind.
The safety-orange tarp is the strongest colour in the whole picture, almost glowing against the night blue. Plain light parchment around the edges of the picture, no frame, no border. No people, no text, no logos, no watermark.
```

### The roof repaired in the morning

Input: the tarp picture, so it is the same house.

```text
Edit this picture: the same house, seen from the same place, the next morning after the repair. Keep the house exactly: the same walls, porch, windows, door, shrubs, fence, driveway and palm trees, drawn in the same hand-coloured engraving style with fine ink hatching. Change only these things: the storm is over and it is a clear bright morning, with a soft blue sky, a few small white clouds and low warm sunlight; the rain and the puddles are gone and the street and lawn are dry; the windows are no longer lit. The orange tarp is gone, and where it lay the roof is whole again: neat new dark grey shingles in straight rows, a clean ridge, a straight gutter. The ladder still leans against the gutter, and on the lawn beside it lies the orange tarp, neatly folded into a small square, the only strong colour in the picture. Plain light parchment around the edges of the picture as before, no frame. No people, no text, no logos, no watermark.
```

### The living room from above

Input: the cover, for the medium.

```text
A richly hand-coloured copperplate engraving, in exactly the medium of the reference picture: fine ink hatching and cross-hatching with deep washes of colour laid over the lines by hand. Use the reference only for its medium, not for its place.
We look straight down from above into the living room of a small Los Angeles house at night, as if its roof had been taken away: an exact top view, a plan, with no horizon, no walls rising toward us and no ceiling. In the middle of the picture: a patterned rug in deep red and blue, a sofa seen from above with two cushions and a crumpled blanket, a low wooden table with a lit lamp that throws a round pool of warm amber light over the rug, an open book face down, a cup. On the floorboards in the light stands a metal bucket, half full, with rain falling into it and rings spreading on the water, and round it a dark wet puddle on the wood. A brown dog sits beside the bucket with its head tipped back, looking straight up at us, worried and funny.
Rain falls in from above, away from us, down into the room: fine pale strokes that all run in toward the middle of the picture, with small splashes where they land. Away from the lamp the room sinks into deep cold blue shadow toward all four edges of the picture.
Everything important stays in the middle two thirds of the picture. The picture fills the whole frame edge to edge, no border. No people, no text, no letters, no logos, no watermark.
```

### The torn hole in the paper

Text only, on a green to cut away.

```text
One sheet of thick old cream parchment paper seen exactly from the front, lying perfectly flat, filling the whole picture from edge to edge in one even colour, light cream (#f0e7d3), smooth and empty, with no writing, no stains, no frame and no drawn border.
In the middle of the sheet a storm has torn one big ragged hole, wider than it is high, about two thirds of the picture's width and two thirds of its height, of an irregular shape with long rips running out of its corners. All round the hole the torn paper is bent up toward us in curled flaps and tongues of different sizes, with thick, pale, fibrous broken edges; the flaps show their lighter back side and throw soft brown shadows on the sheet around them. They all lean a little to the left, as if a strong wind from the right had ripped them.
Drawn in the medium of a hand-coloured copperplate engraving: fine brown ink hatching in the shadows and on the flaps, with delicate washes of colour.
Inside the hole there is nothing but one perfectly flat, pure, bright green (#00ff00), with no shading, no shadow and no line in it. Green is used nowhere else. No text, no letters, no logos, no watermark.
```

### The orange tarp

Text only, on a green to cut away.

```text
One orange tarpaulin seen exactly from straight above, stretched out flat as roofers lay it over a damaged roof: a wide rectangle of heavy woven plastic cloth in vivid safety orange (#ff7a1f), wider than it is high, about 86 percent of the picture's width and 84 percent of its height, in the middle of the picture, lying straight.
Its edges are doubled and stitched, with a row of round steel eyelets along all four sides. The cloth is pulled tight from its corners, so long crisp folds and soft wrinkles run in toward the middle from each corner, with deeper burnt-orange in the folds and paler orange on the ridges; its edges wave a little; a few raindrops and one small puddle lie on it. Four wooden battens, pale new wood, lie across it near its left and right ends and along its top and bottom edges, each nailed down with a row of round nail heads.
Drawn in the medium of a hand-coloured copperplate engraving: fine dark ink lines and cross-hatching with deep washes of colour over them.
The whole background is one perfectly flat, pure, bright green (#00ff00), with no shading, no cast shadow and no line in it. Green is used nowhere else. No text, no letters, no logos, no watermark.
```

## Chapter II: Leaks & Gutters (Poseidon)

### The key picture

Input: Aeolus's key picture, for the medium. The two blocks are one prompt.

```text
A richly hand-coloured copperplate engraving, in exactly the medium of the reference picture: fine ink hatching and cross-hatching, with deep saturated washes of colour laid over the lines by hand. Use the reference only for its medium and richness, not for its colours, its place or its figure. The picture fills the whole frame edge to edge: no border, no paper margin, no frame.
The hour and the place: a rainy morning over Los Angeles, the day after a night of storm. The whole picture is in sea greens, turquoise and rain greys, with heavy slanting rain drawn as fine engraved lines; it must look nothing like a sunset and nothing like a night. Far off, small in the rain: low Los Angeles rooftops, wet palm trees, a line of hills.
The figure is the subject of the picture and large in it: Poseidon, god of the sea, a powerful old god with long wet sea-green hair and beard streaming with water, bare-chested, a wet deep-green cloth round his hips edged with a gold wave pattern, a crown of shells and coral. His face is perfectly serious. He is seen from the front, turned a little, his whole outline clear against the sky, his arms held away from his body.
The only modern thing in the picture is in saturated safety orange, the strongest colour in it:
<one of the three below>
Leave open sky with nothing important in it along the lower middle of the picture, where lettering will go. No other figures, no text, no logos, no watermark.
```

```text
With one arm he tips an enormous ancient bronze urn, and the sea pours out of it in a great engraved cataract. The water falls into a long safety-orange rain gutter that he holds out level in his other hand like a sceptre; the gutter runs across the picture and down its side, carrying all the water neatly away in a clean stream. He stands three-quarter length, a little left of centre, towering above the rooftops.
```

### The sky alone

Input: the key picture.

```text
Edit this picture: remove Poseidon completely, with his cloak, his crown, the bronze urn, the orange gutter and downspout, and all the water pouring and splashing from them. Where they were, continue the rainy sky, the clouds, the slanting rain and the distant rooftops, palms and hills naturally, so the picture is a complete empty rainy view of Los Angeles. Keep the same place, the same view and the same hand-coloured engraving style with fine ink hatching.
Make the colours richer and livelier than the original, which is too grey: the storm clouds in deep sea-green, teal and slate blue, a band of luminous turquoise light breaking low over the hills, the rain silvery against it, the wet rooftops and palms in saturated greens and terracotta. It must still read as a rainy morning, but full of colour, not grey. The scene fills the whole frame to its edges, no border. No figures, no text, no logos, no watermark.
```

### Poseidon alone, for 3D

Input: the key picture.

```text
From this picture, isolate only Poseidon, as a clean reference for 3D modelling. The same figure exactly: the same face, wet sea-green hair and beard, crown of shells and coral, bare chest, deep-green cloak with its gold wave border, drawn in the same hand-coloured engraving style. Show the complete figure from head to feet, standing, including the legs and feet the frame cut off. Keep his pose: the right arm raised above his head holding the bronze urn tipped as before, the left arm held out level to his side with the hand open, palm up, empty. No gutter, no downspout, no pouring water, no rain, no sky, no rooftops: plain flat mid-grey background, the whole figure inside the frame with space around it, nothing under his feet. No text, no logos, no watermark.
```

### Poseidon, drawn back onto his 3D model

Inputs: the render of the model, then the picture above.

```text
Redraw the figure in the first picture as a hand-coloured copperplate engraving figure, in exactly the style and colours of Poseidon in the second picture: forms shaded with fine ink hatching and cross-hatching lines, transparent washes of colour laid over by hand.
Trace the first picture exactly: the same outline, the same pose, the same size and the same place in the frame, the urn, both hands and every finger, every fold of the cloak, every lock of hair and beard, both legs and feet where they are. Do not move, turn, resize, crop or add anything. His outstretched hand is open and empty; nothing pours from the urn.
Colours as in the second picture: skin in a warm flesh wash, wet hair and beard in sea-green and silver, a crown of shells and coral, the cloak and tunic deep green with a gold wave border, the urn in aged bronze with its engraved band.
Flat and inked, no photographic light, no glossy highlights, not a 3D render. Keep the background the same plain flat navy, with nothing on it. No text, no logos, no watermark.
```

### The gutter alone

Input: the key picture.

```text
From this picture keep only the orange rain gutter with its orange downspout, alone, and remove everything else: no man, no hand, no urn, no water, no splashes, no drops, no rain, no sky, no city.
Draw the gutter complete and dry: wherever the hand, the fingers or the water covered it in the picture, draw the gutter itself there, its empty open trough, its rim, its seams and its brackets. The trough is empty.
Keep the gutter and the downspout exactly as they are: the same place in the frame, the same size, the same angle and perspective, the downspout running down out of the bottom edge of the frame, the same hand-coloured copperplate engraving style with fine ink hatching, the same saturated safety orange.
The background is one plain flat pure green, #00FF00, edge to edge, with no shading, no texture and no shadow. No text, no logos, no watermark.
```

### The water alone

Inputs: a capture of the scene as built, with no water in it; then the key picture, for the style.

```text
Draw only the water that belongs in the first picture, alone on a plain flat magenta background.
The water: a thick stream pours out of the open mouth of the bronze urn, arcs down and drops into the left end of the orange gutter, where it strikes with a big white splash that throws drops up and over the gutter's rim. From there the water runs along inside the gutter's open trough all the way to its right end, with lively crests and small splashes rising above its rim along the way. At the gutter's right end it spills off in one heavy waterfall that falls straight down, just to the right of the downspout, and runs out of the bottom edge of the frame, shedding drops.
Place the water exactly for the first picture: the same frame, the stream starting exactly at the urn's mouth where it is, the water lying exactly along the gutter where it is, the waterfall exactly at the gutter's right end. Do not move or resize anything.
Draw nothing but the water: no man, no hand, no urn, no gutter, no downspout, no sky, no clouds, no rain, no city.
The water's style, as the water in the second picture: a hand-coloured copperplate engraving, white foam, pale turquoise and sea-green washes, fine dark teal ink lines that follow the flow, loose drops with ink outlines. Flat and inked, no photographic look.
The background is one plain flat pure magenta, #FF00FF, edge to edge, with no shading and no texture. No text, no logos, no watermark.
```

## Chapter III: Roof Replacement (Athena's temple)

### The temple from the front

Input: Poseidon's key picture, for the medium. The two blocks are one prompt.

```text
A richly hand-coloured copperplate engraving, in exactly the medium of the reference picture: fine ink hatching and cross-hatching, with deep saturated washes of colour laid over the lines by hand. Use the reference only for its medium and richness, not for its colours, its place or its figure. The picture fills the whole frame edge to edge: no border, no paper margin, no frame.
The hour and the place: high noon over Los Angeles, the day after a night of storm; the storm is gone. A clean, deep cobalt-blue sky with a few bright white engraved clouds and strong sunlight with crisp short shadows. The whole picture is in warm white marble, cobalt blue and sunlit gold; it must look nothing like a sunset, nothing like a night and nothing like rain.
The only modern things in the picture are in saturated safety orange, the strongest colour in it: a roofing nail gun and builders' scaffolding. No other figures, no text, no logos, no watermark.
```

```text
<the shared instruction>
A Greek Doric temple of warm white marble stands on the top of a dry golden hill above Los Angeles, seen from the front and a little from the left, the whole temple inside the frame with sky around it. Far below and behind the hill, small: low Los Angeles rooftops, palm trees, the downtown towers and a line of ocean.
Its roof is half rebuilt. The left half of the roof is still covered with old cracked moss-grey clay tiles, some of them missing. The right half is stripped down to bare pale timber rafters with the blue sky showing through them. Safety-orange scaffolding stands against the right side of the temple.
Inside the temple, seen between the front columns and as tall as the columns themselves, stands Athena, a living giant goddess, like the great statue that once stood in the Parthenon: a bronze-gold crested helmet pushed back on her head, a long deep-blue peplos with a gold meander border, the aegis on her chest (a short scaled cape with a small gorgon's face), her round shield resting at her side. Her face is perfectly serious. In her raised right hand, held upright the way she would hold her spear, is a safety-orange roofing nail gun, its orange air hose trailing down to the floor.
Leave the sky above and beside the temple open and calm, where lettering will go.
```

### The new roof from above

Inputs: the medium, and the temple from the front. The shared block above comes first here too.

```text
<the shared instruction>
The second reference picture shows this same temple and this same goddess from the front; keep them the same and show them now from above.
The viewer hovers in the air above the temple's roof, looking steeply down along it. The roof fills the lower two thirds of the picture, running from the lower left toward the upper right; beyond its far edge all of Los Angeles is spread out under the noon sky, as far as the ocean.
The roof is shown being built in clear bands, like a cutaway drawing of how a roof is made. Farthest from the viewer: finished dark charcoal-slate shingles in neat overlapping rows, with a ridge cap along the top. Next, nearer: a band of pale blue-grey underlayment sheet with faint ruled lines. Next: a band of bare pale wooden deck boards. Nearest the viewer: the open timber rafters with nothing on them yet.
Down through the open rafters, inside the temple, Athena is seen from above, her helmeted face turned up toward the viewer, raising the safety-orange nail gun toward the rafters. A corner of the safety-orange scaffolding shows at the roof's side edge.
```

### The panorama of Los Angeles at noon

Inputs: the two key pictures. 4:1.

```text
A richly hand-coloured copperplate engraving, in exactly the medium of the reference pictures: fine ink hatching and cross-hatching, with saturated washes of colour laid over the lines by hand. The picture fills the whole frame edge to edge: no border, no paper margin, no frame, no text.
A very wide panorama with no figures and nothing in the foreground: the view from a high hill over Los Angeles at high noon, the day after a storm has passed, the same city and the same sky as in the reference pictures.
The horizon is perfectly level and lies a little below the middle of the picture's height, straight across the whole width.
The sky: a clean deep cobalt blue, paler toward the horizon, drawn with fine horizontal engraved lines, with a few bright white clouds low near the horizon only. The top edge of the picture is plain deep blue sky with no clouds in it.
Below the horizon: mountains at the far left, the Pacific ocean as a blue band along the right third, and between them the whole city spread out seen from above: thousands of tiny rooftops, palm trees, streets, the small cluster of downtown towers standing in the right half. The bottom edge of the picture is nearer rooftops and treetops seen from above. No hill, no grass, no temple, no scaffolding, no foreground objects.
Even noon light across the whole width, no vignette. The far left and far right edges are plain sky over plain low city, calm enough to be joined to each other.
```

### A sheet of stone

Inputs: the two key pictures. These are the surfaces of the temple's 3D shapes.

```text
A sheet of flat material samples for a model-maker, drawn as a richly hand-coloured copperplate engraving in exactly the medium of the reference picture (fine ink hatching and cross-hatching, washes of colour laid by hand), in the same warm white marble as the temple in the reference picture.
Everything is drawn perfectly flat-on, like an architect's elevation: no perspective at all, evenly lit, no cast shadows, no vignette, no figures, no sky. Every area is filled completely, edge to edge.
The layout:
The top third of the picture, across its full width, is one long straight horizontal strip: a Doric entablature seen exactly from the front. From its bottom to its top: a plain architrave band, then a frieze of evenly repeated triglyphs and plain square metopes, then a projecting cornice. It is perfectly level and the same from the left edge to the right edge, like a wallpaper border that could repeat.
The lower two thirds of the picture is divided into three equal panels side by side, each filled edge to edge:
Left panel: a wall of large rectangular warm-white marble ashlar blocks in regular level courses with fine joints, a few grey veins and hairline cracks.
Middle panel: a floor of large square warm-white marble paving slabs seen from straight above, with fine joints and a few veins.
Right panel: the fluting of a Doric column unrolled flat: evenly spaced, perfectly vertical, parallel flutes running from the very top of the panel to the very bottom, every flute the same width, each a shallow groove shaded with fine hatching.
Thin plain white gaps separate the four areas. No text, no labels, no numbers, no border.
```

### A sheet of roofing

Inputs: the two key pictures. 4:1.

```text
A sheet of four flat material samples for a model-maker, drawn as a richly hand-coloured copperplate engraving in exactly the medium of the reference pictures (fine ink hatching and cross-hatching, washes of colour laid by hand), with the same roofing materials and colours as the roof in the second reference picture.
Four equal square panels side by side in one row, each filled completely edge to edge. Each panel shows its surface seen from straight above it, perfectly flat-on: no perspective at all, evenly lit, no cast shadows from anything outside the panel, no vignette, no figures, no sky. In every panel the rows run perfectly horizontal and level.
Panel 1, leftmost: an old roof of cracked, weathered, moss-grey clay tiles in overlapping rows, a few of them broken or missing.
Panel 2: a new roof deck of pale golden wooden boards laid horizontally, tight together, with small nail heads in neat vertical lines.
Panel 3: roofing underlayment: a smooth pale blue-grey sheet laid in wide horizontal overlapping courses, with faint ruled lines and tiny fasteners along the laps.
Panel 4, rightmost: new dark charcoal-slate roof shingles in neat overlapping horizontal rows, staggered like brickwork.
Thin plain white gaps separate the panels. No text, no labels, no numbers, no border.
```

### The carvings

Input: the temple from the front. 4:1.

```text
A sheet of carved marble reliefs for a model-maker, drawn as a richly hand-coloured copperplate engraving in exactly the medium of the reference picture (fine ink hatching and cross-hatching, washes of colour laid by hand), in the same warm white marble as the temple in the reference picture. Everything is seen perfectly flat-on from the front, like an architect's elevation: no perspective, evenly lit from the upper left, no vignette, no text.
The sheet has two parts on a plain white background.
The upper two thirds: one very wide, very low triangle, its base running the full width of the sheet and its point in the middle at the top of the sheet: the carved gable of a Greek temple, completely filled from corner to corner with figures in deep high relief, against a background painted deep blue. The figures are ancient Greek workers in short tunics building a roof, in the noble manner of the Parthenon's sculptures: in the middle, standing tallest, a man raising a hammer; on either side of him men carrying long beams on their shoulders, men passing slate tiles from hand to hand, a man climbing a ladder; toward the two low corners the figures kneel, then crouch, then recline, so the group fits the triangle exactly. Small touches of gold paint on tools and hems.
The lower third: one straight row of ten separate upright rectangular carved panels, all exactly the same size, each a little taller than wide, evenly spaced with thin white gaps. Each is a square-cut marble panel with a background painted deep red and one simple carved relief: a hammer, an owl, a man carrying a tile, a lightning bolt, a horse's head, a ladder, a wind god's face blowing, a three-pointed trident, a helmet, a rising sun.
```

### The hall

Input: the temple from the front. 1:1.

```text
A sheet of flat surface designs for a model-maker building the inside of a Greek temple, drawn as a richly hand-coloured copperplate engraving in exactly the medium of the reference picture (fine ink hatching and cross-hatching, washes of colour laid by hand). Everything is seen perfectly flat-on: no perspective at all, evenly lit, no cast shadows, no vignette, no text. Four separate rectangular areas on a plain white background, with thin white gaps between them, each filled completely edge to edge:
1. The whole upper half of the sheet, full width: one long painted temple wall, seen straight on. From bottom to top: a dark red painted base course, a narrow gold and blue key-pattern band, then a tall painted mural across the whole width on a deep blue ground, in the manner of ancient Greek wall painting with figures in cream, ochre, red and gold: Zeus hurling lightning, a wind god blowing, Poseidon pouring water over rooftops, and men with ladders repairing a roof; then another gold and blue key-pattern band; then a top course of warm white marble. The bands run perfectly level from the left edge to the right edge.
2. Lower left, a perfect square: a floor of inlaid marble seen from straight above, perfectly symmetrical: a large round medallion with a sixteen-pointed star in dark blue, deep red, ochre and white marble, inside a square border of key pattern.
3. Lower right, upper part, a wide rectangle: the front of a statue's marble base, carved with a frieze of olive branches and an owl in the middle, with a moulding along its top and its bottom.
4. Lower right, lower part, one long narrow level strip: a painted band of Greek key pattern in gold on deep blue, with a thin red line along its top and its bottom edge, perfectly regular and repeating.
```

### The hilltop from straight above

Input: the temple from the front. 1:1.

```text
The top of a hill seen from straight above, like a map or an aerial photograph looking exactly vertically down, drawn as a richly hand-coloured copperplate engraving in exactly the medium of the reference picture (fine ink hatching and cross-hatching, washes of colour laid by hand). No perspective at all, no horizon, no sky, evenly lit at noon, no long shadows, no vignette, no border, no text, no buildings, no people, no trees. The picture fills the whole square edge to edge.
In the exact middle: a large upright rectangular terrace of pale warm stone paving, about half as wide as the picture and two thirds as tall, made of big irregular old flagstones closely fitted together, with a little dry grass in the joints and its edges broken and uneven. From the middle of its lower edge a straight path of the same flagstones, a quarter as wide as the terrace, runs down to the bottom edge of the picture.
All round the terrace: dry golden late-summer grass, drawn as many small tufts and strokes, with patches of bare pale earth, a few scattered grey rocks, low olive-green shrubs, and thin footpaths worn by feet. Toward the four edges of the picture the grass becomes darker, with more green shrubs.
```

### The objects

Input: the temple from the front. See-through background.

```text
A sheet of separate objects for a model-maker, on a fully transparent background, each drawn as a richly hand-coloured copperplate engraving in exactly the medium of the reference picture (fine ink outlines, hatching and cross-hatching, washes of colour laid by hand), lit by noon sun from the upper left. Every object is whole, seen straight from the front at eye level, standing upright, with clear empty space all round it: nothing touches or overlaps anything else, and there is no ground and no shadow under them. No text, no labels, no people.
Top row, left to right, six objects: an old gnarled olive tree with a silver-green crown; a tall slender dark green cypress tree; a low dry golden and green shrub; a group of three grey rocks; an ancient Greek bronze tripod fire bowl with tall orange flames; a marble palmette ornament, the kind that stands on the corner of a Greek temple's roof.
Bottom row, left to right, six objects: a heap of broken old moss-grey clay roof tiles; a wooden pallet stacked with bundles of new dark charcoal slate shingles tied with safety-orange straps; a stack of three pale blue-grey rolls of roofing underlayment; a stack of fresh pale timber boards; a carved marble lion's head seen from the front, round, mouth open, a water spout; a straight wooden ladder leaning against nothing, seen flat from the front.
```

### Athena alone, for 3D

Input: the temple from the front.

```text
From this picture, isolate only the goddess Athena, as a clean reference for 3D modelling. The same figure exactly: the same young serious face, long dark blonde hair, bronze-gold crested helmet pushed back on her head so her whole face is open, the scaled golden aegis with the small gorgon's face over her shoulders and chest, the long deep-blue peplos with its gold meander borders falling in deep vertical folds to her sandalled feet, drawn in the same hand-coloured copperplate engraving style with fine ink hatching.
She is seen exactly from the front, standing tall, calm and monumental like the great statue in the Parthenon, her face turned straight to the viewer, her eyes open.
Her right arm, on the left of the picture, is raised high and well clear of her head and body, the elbow bent, the hand above the height of her helmet, gripping a modern pneumatic roofing nail gun in saturated safety orange and black, held up like a raised weapon, its nose pointing straight up to the sky. There is no hose.
Her left arm, on the right of the picture, hangs away from her body, clear daylight between the arm and her side, and the hand rests on the top rim of a large round golden shield that stands on its edge on the ground beside her, facing the viewer, with a relief of an owl on it.
Show the complete figure from the helmet's crest to her feet, all inside the frame with space around it. Plain flat mid-grey background, nothing under her feet: no ground, no base, no plinth, no shadow. No temple, no columns, no text, no logos, no watermark.
```

### Athena, drawn back onto her 3D model

Inputs: the render of the model, then the picture above.

```text
Redraw the figure in the first picture as a hand-coloured copperplate engraving figure, in exactly the style and colours of Athena in the second picture: forms shaded with fine ink hatching and cross-hatching lines, transparent washes of colour laid over by hand.
Trace the first picture exactly: the same outline, the same pose, the same size and the same place in the frame, the nail gun and the hand that holds it, the other hand and every finger on the shield's rim, the helmet and its crest, every fold of the dress, the shield's outline, both feet where they are. Do not move, turn, resize, crop or add anything.
Her face: young, calm and serious, beautiful and clear, large open eyes looking straight at the viewer, fine eyebrows, closed mouth, exactly where the face is in the first picture.
Colours as in the second picture: skin in a warm flesh wash, dark blonde hair, the helmet in bronze gold, the aegis in golden scales with the small gorgon's face, the dress in deep blue with gold key-pattern borders, the shield in gold with its studded rim, its ring of waves and the carved owl, the nail gun in saturated safety orange and black.
Flat and inked, no photographic light, no glossy highlights, not a 3D render. Keep the background the same plain flat navy, with nothing on it. No text, no logos, no watermark.
```

### The house, asphalt shingle

Input: the repaired roof, for the medium.

```text
A drawing in exactly the medium of the reference picture: a hand-coloured engraving, fine black ink lines and cross-hatching with soft washes of watercolour laid over them. New subject, new composition:

One single-storey Los Angeles bungalow, alone, drawn as a vignette on a PURE WHITE background (#ffffff), like an illustration printed in the middle of a book page. The white background is completely empty: no sky, no clouds, no paper texture, no border, no shadow box. The ground is only a narrow strip of lawn and planting at the foot of the house, fading out softly into the white at both ends.

The view: from straight in front and a little above, as if from a tree across the street, so the roof is the main thing in the picture and takes up almost half of the house's height. The house is wide and low. ONE large simple roof plane faces us: a side-gabled roof whose long front slope is a wide, clean, regular four-sided shape. Its eaves line at the bottom and its ridge line at the top are both perfectly horizontal in the picture, and its two ends are straight and lean in only slightly toward the top. No dormers, no second gable, no skylight, no vent pipes and no ladder on the roof. Nothing overlaps the roof: no tree, palm or branch in front of it. One plain stucco chimney stands behind the ridge, rising above it, at about a quarter of the way from the right end.

The roof is covered with new charcoal grey architectural asphalt shingles, laid in clearly visible, perfectly straight horizontal rows from the eaves up to the ridge, about eighteen rows, with a neat row of ridge caps on top. A straight white gutter runs along the whole eaves.

Below: warm cream stucco walls, a wooden front door in the middle under a shallow porch, two wide windows with white frames on each side, low green shrubs, two agaves, a short path to the door. Two tall palm trees stand well behind the house, to the far left and far right, outside the roof's outline.

Clear bright daylight from the upper left. The whole house is inside the frame with white space all round it. No people, no text, no logos, no watermark.
```

### The same house, clay tile

Input: the first house.

```text
Edit this picture. Change ONLY the covering of the one big roof plane. Everything else stays exactly as it is, in exactly the same place and at the same size, line for line: the outline of the roof, its horizontal eaves line, its horizontal ridge line, its two slanting ends, the white gutter, the chimney, the walls, windows, door, porch, shrubs, agaves, lawn, path and both palm trees, and the pure white background. Do not move, zoom or crop the picture. Same hand-coloured engraving: fine black ink lines and hatching with soft watercolour washes.
The new roof covering: warm terracotta barrel clay tiles, the old Spanish Los Angeles roof: rounded half-pipe tiles in straight vertical columns from the ridge down to the eaves, overlapping in clearly visible straight horizontal rows, about fourteen rows, each tile a slightly different burnt orange, rose or ochre; a row of rounded clay caps along the ridge. No people, no text, no logos, no watermark.
```

### The same house, standing-seam metal

Input: the first house.

```text
Edit this picture. Change ONLY the covering of the one big roof plane. Everything else stays exactly as it is, in exactly the same place and at the same size, line for line: the outline of the roof, its horizontal eaves line, its horizontal ridge line, its two slanting ends, the white gutter, the chimney, the walls, windows, door, porch, shrubs, agaves, lawn, path and both palm trees, and the pure white background. Do not move, zoom or crop the picture. Same hand-coloured engraving: fine black ink lines and hatching with soft watercolour washes.
The new roof covering: standing-seam metal: long flat steel panels running straight down from the ridge to the eaves, side by side, about thirty panels, each joined to the next by one crisp thin raised vertical seam with a fine dark shadow along it; a cool blue-grey metal with soft bands of reflected sky and a few long light streaks; a clean folded metal cap along the ridge. No horizontal rows, no shingles. No people, no text, no logos, no watermark.
```

### The same house, slate

Input: the first house.

```text
Edit this picture. Change ONLY the covering of the one big roof plane. Everything else stays exactly as it is, in exactly the same place and at the same size, line for line: the outline of the roof, its horizontal eaves line, its horizontal ridge line, its two slanting ends, the white gutter, the chimney, the walls, windows, door, porch, shrubs, agaves, lawn, path and both palm trees, and the pure white background. Do not move, zoom or crop the picture. Same hand-coloured engraving: fine black ink lines and hatching with soft watercolour washes.
The new roof covering: natural slate: thin real stone slates with slightly uneven hand-cut edges, laid in clearly visible straight horizontal rows, about sixteen rows, each slate a slightly different blue-grey, green-grey or plum-violet with fine engraved stone grain; a neat dark lead cap along the ridge. Plainly richer, more varied and bluer than plain grey shingles. No people, no text, no logos, no watermark.
```

### The wax seal

Text only. See-through background.

```text
One round wax seal, seen exactly from straight above, alone in the middle of the picture on a transparent background. Drawn in the medium of a hand-coloured engraving: fine ink lines and cross-hatching with washes of colour over them. The wax is vivid safety orange (#ff7a1f), thick and glossy, its outer edge irregular and softly lobed where the hot wax ran and squeezed out, with two or three small drips. Pressed into its flat round middle, standing up in relief: a front-facing owl of Athena with big round eyes, standing on a small pitched roof, between two olive branches that curve up its sides, inside a thin beaded ring. Deep burnt-orange shadows inside the relief, a few pale cream highlights on the gloss. No letters, no numbers, no text anywhere, no ribbon, no paper, no cast shadow outside the wax.
```

## Chapter IV: Solar (Helios)

### Before the plug goes in

Input: Poseidon's key picture, for the medium. The two blocks are one prompt.

```text
A richly hand-coloured copperplate engraving, in exactly the medium of the reference picture: fine ink hatching and cross-hatching, with deep saturated washes of colour laid over the lines by hand. Use the reference only for its medium and richness, not for its colours, its place or its figure. The picture fills the whole frame edge to edge: no border, no paper margin, no frame.
The hour and the place: late afternoon over Los Angeles, two days after a night of storm, the air washed perfectly clear. The sky is a deep golden yellow, honey and pale lemon, with a few long flat engraved clouds lit from below. Against that light everything on the ground lies in cool deep shade: the rooftops are blue-violet and indigo, with only thin gold edges where the sun catches them. Two colours rule the picture, gold above and blue-violet below; it must look nothing like a pink dawn, nothing like a blue noon and nothing like rain.
The only modern thing in saturated safety orange, redder and stronger than anything in the golden sky and the strongest colour in the picture, is a thick extension cord with a heavy three-pronged plug. No other figures, no text, no logos, no watermark.
```

```text
<the shared instruction>
The figure is the subject of the picture and very large in it: Helios, god of the sun, a young, powerful, beardless god with golden skin, thick wind-blown golden hair and a crown of long sharp golden rays standing out round his head. He wears a short white tunic and a deep indigo cloak, edged with a gold sun pattern, streaming out behind him. His face is perfectly serious, concentrated, like a workman at his job. He rises out of the sky above the city, shown from the thighs up, right of the centre, leaning forward and down toward the viewer, his whole outline clear against the gold.
In his raised left hand, high at the upper right, he holds up the sun itself by a ring on its side like a great lantern: a burning ball of white-gold fire as big as his chest, with engraved flames licking round it. Out of the underside of the sun comes the thick safety-orange extension cord. It swings down in one long clean heavy curve behind his arm, across the front of his indigo cloak where it stands out sharply, and into his other hand. That right hand is stretched far out and down toward the lower left, toward the viewer, holding the big safety-orange three-pronged plug, its three brass prongs pointing down, only an arm's length from the roof below.
Below, filling the lower third of the frame: the near shingled roof of a low Los Angeles house in deep blue-violet shade, coming in from the lower left corner, with rows of dark, dull, sleeping solar panels lying on it, and on its ridge one heavy brass wall socket with three empty slots, waiting right under the plug. Behind it hundreds of low Los Angeles rooftops, every one carrying dark sleeping solar panels, with palm trees and the downtown towers far away, all in indigo shade, run back to a thin shining line of ocean on the horizon.
The moment is one second before the plug goes in. Leave the golden sky open and calm on the upper left, where lettering will go.
```

### The wave of panels

Inputs: the medium, and the picture above. The shared block comes first here too.

```text
<the shared instruction>
The second reference picture shows this same god, this same house, this same city and this same place from the same viewpoint; keep all of them the same. This is one second later: the plug is in.
The safety-orange plug is pushed home in the brass socket on the near roof's ridge, with a small hard burst of white-gold light round it, and the safety-orange cord runs from it, taut, in one long curve up through the sky to the sun in Helios's raised hand.
The solar panels have woken, and they are turning over like a wave: on the near roof every panel already stands tilted up toward the sun, blazing with mirror-bright gold and white light, its thin black grid showing. On the roofs behind, row after row of panels is caught in the middle of turning, some on edge, some half turned, some flashing. The bright wave runs away from the viewer, roof after roof, narrowing toward the horizon, where the farthest roofs are still dark and asleep. Where the wave has passed, warm yellow light has come on in the windows of the houses. The ground between the roofs stays in deep blue-violet and indigo shade, so the wave of light burns against it.
Helios, a little further away than before and right of the centre, has let go of the plug; that hand is open, held out over the city, and he watches the wave run, perfectly serious. The waking roofs are now the subject and fill the lower half of the frame. Leave the golden sky open and calm on the upper left.
```

### The far view

Input: the wave of panels. The window glass is pure green, so the page can find it and light it.

```text
Edit the first picture into an empty landscape, the backdrop of a stage. Exactly the same medium, colours, hour and place: the hand-coloured engraving, the golden late-afternoon sky, Los Angeles in blue-violet shade.
Remove completely: the god, his cloak, his crown, the sun, its flames and glow, the orange cord, and every house, roof, tree, pole and street that is near or in the middle distance.
What is left, filling the whole frame edge to edge: the golden sky in the upper part, deep gold at the very top and paler lemon toward the horizon, with a few long flat engraved clouds lit from below, spread evenly across the whole width; no sun anywhere in it. The horizon is one perfectly level line at exactly 55% of the picture's height from the top. On the horizon, from left to right: low violet mountains, a thin shining strip of ocean across the middle, and at the right the small far towers of downtown Los Angeles. Below the horizon, down to the bottom edge, only the far flat carpet of the city seen from high above: countless tiny low rooftops and treetops, no bigger than grains, in even blue-violet and indigo shade, getting only slightly larger toward the bottom edge, with no single building standing out and no streets leading the eye.
No figures, no text, no border, no paper margin.
```

### House parts, panel and socket

Input: the wave of panels.

```text
A sheet of flat surfaces for a stage set, in exactly the medium and colours of the reference picture: hand-coloured engraving, fine black ink lines and hatching with washes of colour, everything in the cool blue-violet evening shade that the houses have there.
Six separate rectangles in a regular grid, three across and two down, all the same size, with straight gaps of pure white between them. Each rectangle is seen EXACTLY from the front, perfectly flat, with no perspective, no cast shadows and no ground, and its drawing fills it completely to all four edges.
Top row, left to right:
1. The long front wall of a small Los Angeles bungalow: pale violet-grey stucco, a wooden door with two steps in the middle, one wide window on each side of it with white frames.
2. The long wall of another house: warmer grey-violet stucco, a closed garage door on the left half, one window and one small high window on the right half.
3. A shorter side wall: smooth violet stucco with one tall window in the middle of its lower half, and one small louvred attic vent centred high above it.
Bottom row, left to right:
4. The wall of a small two-storey apartment house: two rows of four equal windows, thin ledge between the floors.
5. One solar panel, upright: a thin silver frame all round, near-black indigo cells in a regular grid of six across and ten down, fine pale grid lines, a faint engraved sheen.
6. One heavy brass double wall socket plate, upright: two American three-hole sockets one above the other, a screw in the middle, engraved edges, warm yellow brass, filling the rectangle.
Every pane of window glass in walls 1 to 4 is one flat, pure, bright green (#00ff00) with no line, no shading and no reflection in it. Green is used nowhere else.
No people, no plants, no text, no numbers, no logos.
```

### Trees, pole and lamp

Input: the wave of panels. On magenta, to cut away.

```text
A sheet of separate cut-outs for a stage set, in exactly the medium and colours of the reference picture: hand-coloured engraving, fine black ink lines and hatching with washes of colour. They stand in the cool evening shade of that picture: deep blue-greens and violet, with a thin warm gold edge only along their right-hand sides, where the low sun catches them.
Eight things in two rows of four, each one whole, seen straight from the side at eye level, each standing well apart from the others, on a completely flat, even background of pure bright magenta (#ff00ff). No ground, no cast shadow, no white edge round them.
Top row, left to right: a very tall thin Los Angeles fan palm; a second tall fan palm, slightly bent, with a fuller skirt of dry leaves; a short thick date palm with long arching fronds; a wooden utility pole with two crossarms and insulators, no wires.
Bottom row, left to right: a broad round street tree; a smaller irregular tree with two crowns; a long low clipped hedge with bushes; a slim Los Angeles street lamp with one curved arm and one glass lantern.
No people, no buildings, no text, no logos.
```

### Helios alone, for 3D

Input: before the plug goes in.

```text
From this picture, isolate only the god Helios, as a clean reference for 3D modelling. The same figure exactly: the same young, serious, beardless face, thick golden wind-blown curls, the gold circlet with its crown of long sharp rays standing out round his head, the short white tunic belted at the waist, the deep indigo cloak with its broad gold sun-pattern border pinned at his shoulder with a round gold brooch, golden skin, strong bare arms and legs, drawn in the same hand-coloured copperplate engraving style with fine ink hatching.
Take everything else away: there is no sun, no flames, no glow, no ring, no plug, no cord, no roof, no city. Both his hands are empty, closed in firm fists, each as if gripping a thick rope that is not there.
He is seen from the front, standing in a wide, braced stance with both feet apart, his chest to the viewer, his face turned to the viewer, eyes open.
His left arm, on the right of the picture, is raised high and out to the side, nearly straight, well clear of his head and of the crown's rays, the fist above the height of the rays.
His right arm, on the left of the picture, is stretched out to the side and a little down, nearly straight, well clear of his body, the fist at about the height of his waist.
Clear empty background shows between each arm and his body. The cloak hangs behind him and streams out only a little behind his legs to the right, not covering either arm.
Show the complete figure from the highest ray and the raised fist down to his sandalled feet, all inside the frame with space around it. Plain flat mid-grey background, nothing under his feet: no ground, no base, no shadow. No text, no logos, no watermark.
```

### Helios, drawn back onto his 3D model

Inputs: the render of the model, then the picture above.

```text
Redraw the figure in the first picture as a hand-coloured copperplate engraving figure, in exactly the style and colours of Helios in the second picture: forms shaded with fine ink hatching and cross-hatching lines, transparent washes of colour laid over by hand.
Trace the first picture exactly: the same outline, the same pose, the same size and the same place in the frame, both fists with every finger where they are, every ray of the crown, every curl of the hair, every fold of the tunic and of the cloak, the brooch, the belt, both legs, the sandals with their straps. Do not move, turn, resize, crop or add anything. Both hands stay empty.
His face: young, beardless, strong and serious, clear open eyes looking straight at the viewer, firm brows a little drawn together, closed mouth, exactly where the face is in the first picture.
Colours as in the second picture: skin in a warm golden flesh wash, golden hair, the crown and its rays in gold, the tunic in warm white with grey-ochre shading, a gold-brown belt, the cloak in deep indigo with its broad gold border of little suns, brown leather sandals.
Flat and inked, no photographic light, no glossy highlights, not a 3D render. Keep the background the same plain flat navy, with nothing on it. No text, no logos, no watermark.
```

## The finale

### The key picture

Input: the cover.

```text
Edit the picture: the same place, the same house, the same city and the same god, a few nights later, when the storm is over. Keep exactly the same medium: a richly hand-coloured copperplate engraving, fine ink hatching and cross-hatching with deep saturated washes of colour laid over the lines by hand. The picture fills the whole frame edge to edge, no border, no paper margin.
The sky: every storm cloud and all the lightning are gone. A perfectly clear, deep night sky, rich ultramarine and teal, full of fine bright stars and the soft band of the Milky Way, drawn by an engraver. Along the horizon the same warm amber glow. The Los Angeles basin below, its carpet of amber street lights, the hills and the palm trees stay the same.
Zeus is the same god: the same face, the same long grey curling hair and beard, the same crimson robe with a gold border and blue sash, at the left of the picture, the same size, sitting on the same soft bank of pale engraved cloud, which is now small, round and quiet. But now he is completely calm. His mouth is closed, his brow is smooth, his eyes are lowered to the roof: a grave, gentle, satisfied old craftsman who has finished the job. He leans forward a little, his left arm rests on his knee. His right arm, the one nearest to the house, is stretched out and down to the right toward the house, and with his thumb and two fingers he has just set his golden lightning bolt down, upright, on the very peak of the house's gable. His fingers are only just letting go of its top.
The lightning bolt is the same polished gold zigzag bolt, big, about as tall as the roofer. It stands straight up on its point on the peak of the roof, like a lightning rod or a weather vane, whole and steady, and it glows with a soft warm golden light that falls on the near shingles, on the white gable, on Zeus's fingers and on the roofer. The roof is perfect and unbroken: no sparks, no fire, no explosion, no smoke.
The house is in the same place at the lower right, with the same white walls and dark shingle roof, and warm light is now on in its window. The same roofer, with his safety-orange hard hat and safety-orange harness, the strongest colour in the picture, stands a few steps back along the ridge to the right of the bolt, relaxed, his hands on his hips, looking up at it. He is as small as before.
Leave the starry sky in the upper middle and upper right open and calm, where pale lettering will go. Only these two figures. No text, no letters, no logos, no watermark.
```

### Composed again, with room for the footer

Input: the key picture.

```text
Compose this picture again, from a new viewpoint, in exactly the same medium: a richly hand-coloured copperplate engraving, fine ink hatching and cross-hatching with deep saturated washes of colour laid over the lines by hand. The same night, the same two figures, the same golden lightning bolt. The picture fills the whole frame edge to edge: no border, no paper margin.
The viewpoint: we look straight at the long roof of the house from just in front of it. The roof slope of dark slate-grey shingles fills the whole lower part of the picture from the left edge to the right edge and from the bottom edge up to a little under half of the picture's height. Its ridge runs across the whole width of the picture as one long, level, nearly horizontal line. The slope is even, dark and quiet, neat rows of shingles in deep charcoal blue, with only soft moonlight on it and nothing at all standing or lying on it: no chimney, no vent, no window, no gutter, no people, because small pale lettering will be printed on it. The roof is perfect and unbroken.
Behind the ridge, far below and away, a low thin band of the Los Angeles basin at night shows between the figures: its carpet of warm amber street lights, the dark hills, two or three palm trees.
Zeus is behind the roof at the left, seen from the waist up, the ridge hiding the rest of him, his body about a quarter of the picture's width, with open sky above his head. The same god: the same face, long grey curling hair and beard, crimson robe with a gold border crossing his chest, blue sash. He is completely calm: mouth closed, brow smooth, eyes lowered to the bolt, a grave and gentle old craftsman who has finished the job. He leans forward a little over the ridge and rests one forearm on it, as a man leans on a garden wall. His other arm reaches along the ridge toward the middle of the picture, and with his thumb and two fingers he has just set the golden lightning bolt upright on the ridge, like a lightning rod. His fingers are only just letting go of its top. The bolt stands a little left of the middle of the picture, whole and steady, about as tall as his head and neck together, plain and elegant, with a soft warm golden light that falls on his fingers and on the nearest shingles. No sparks, no fire, no explosion.
The roofer is at the right, small, sitting at ease on the ridge with his legs toward us on the slope, in cream work clothes, safety-orange hard hat and safety-orange harness, the strongest colour in the picture, a paper cup of coffee in his hand, looking across at the bolt.
The sky fills the upper half: a perfectly clear, deep ultramarine and teal night after a storm, full of fine bright stars and the soft band of the Milky Way. The sky in the middle and at the upper right is calm and open, because pale lettering will go there.
Only these two figures. No text, no letters, no logos, no watermark.
```

### The roof and the night, no figures

Input: the final picture.

```text
Edit this picture: remove three things completely and change nothing else. Remove the big old god at the left with his robe, cloak and both arms. Remove the golden lightning bolt and every bit of its golden light, on the sky, on the ridge and on the shingles. Remove the roofer at the right with his coffee cup and his shadow.
Where they were, continue the picture as if they had never been there: behind the god, the same clear starry night sky going down to the same dark hills and the same thin band of amber city lights along the whole width, right to the left edge; on the roof, the same rows of dark slate-grey shingles and the same ridge tiles, unbroken from the left edge to the right edge, in even, dark, blue-grey moonlight, no warm light anywhere on the roof.
Everything else stays exactly where it is, line for line: the ridge at the same height, every shingle row, the stars, the Milky Way, the hills, the city lights, the palm trees and the bushes. The same hand-coloured copperplate engraving. No figures, no text, no border.
```

### Zeus alone

Input: the final picture. On green, to cut away.

```text
Edit this picture: keep only the big old god at the left, exactly as he is, at exactly the same place and the same size in the frame: every line of his face, hair, beard, body, both arms, hands, crimson robe and cloak, blue sash and gold border stays the same, traced line for line.
Remove everything else: the sky, the stars, the city, the hills, the trees, the whole roof with its ridge and shingles, the roofer, and the golden lightning bolt with its glow. The fingers of his raised hand stay exactly in their pinching pose, now holding nothing, and the thumb and fingers are complete and clean where the bolt was. His lower edge, where the ridge hid him, ends in the same line as before.
The whole background is one perfectly flat, pure, bright green (#00ff00), with no shading, no shadow, no glow and no line in it, also in every gap between his arms, his body and his curls. No green light falls on him. The same hand-coloured copperplate engraving. No text, no border.
```

### The roofer alone

Input: the final picture. On green, to cut away.

```text
Edit this picture: keep only the small roofer sitting at the right with his paper coffee cup, his safety-orange hard hat, harness and tool pouch, exactly as he is, at exactly the same place and the same size in the frame, traced line for line.
Remove everything else: the big god, the golden lightning bolt, the sky, the stars, the city, the hills, the trees, the whole roof with its ridge and shingles, and the roofer's shadow.
The whole background is one perfectly flat, pure, bright green (#00ff00), with no shading, no shadow and no line in it, also in the gaps between his arms, his legs and his body. No green light falls on him. The same hand-coloured copperplate engraving. No text, no border.
```
