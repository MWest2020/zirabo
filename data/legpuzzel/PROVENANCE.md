# Legpuzzel pictures: where they come from

The six pictures in `public/klassiek/legpuzzel/img/` were made for Cortibo on 18 Dec 2026 with Google's
image model (Imagen) through the Antigravity CLI (`agy` 1.6.0, its `generate_image` tool, called by the
`agy:image` wrapper; no permission-skipping flags), on Mark's own subscription. No stock photo, no
existing artwork, no franchise or brand: every prompt asks for original work and names no artist. Each
picture was looked at by eye before it went in (no text, no people, no logos, no watermark).

The originals (1152×864 or 864×1152, JPEG) were re-encoded at JPEG quality 0.8 in Chromium (canvas),
without any crop or edit, to keep each file under 400 KB (`tests/unit/legpuzzel.test.mjs` checks size,
shape and this list).

Every prompt ends with the same sentence:

> Original artwork, no text, no letters, no logos, no signature, no watermark, no people, no brand or
> franchise elements, not in the style of any named artist. Calm, muted, adult palette, soft natural
> light, rich detail spread over the whole frame (good for a jigsaw puzzle: varied textures and colours
> in every area, no large empty single-colour areas).

| File | Name (NL / EN) | Shape | Prompt (before the common sentence) | sha256 (first 16) |
|---|---|---|---|---|
| `polder.jpg` | Polder in de ochtend / Polder in the morning | 4:3 | A painterly landscape of a Dutch polder at early morning: a straight canal reflecting a pale sky, a row of pollard willows, a distant windmill, grazing sheep as small shapes, reeds in the foreground, light mist. | ae858dd188654afe |
| `stilleven.jpg` | Stilleven met kan / Still life with a jug | 3:4 | A still life painting on a wooden table: a blue-white ceramic jug, pears, a halved lemon, a folded linen cloth, a few walnuts and a sprig of rosemary, dark warm background, soft window light from the left. | d980743144a2916d |
| `kust.jpg` | Duinpad aan zee / Dune path by the sea | 4:3 | A painterly North Sea coast at late afternoon: dunes with marram grass in the foreground, a wooden beach path, a wide beach with shallow tide pools reflecting the sky, soft clouds, a few gulls far away. | b0c34b9426c49db5 |
| `tegels.jpg` | Tegeltableau / Painted tiles | 4:3 | A flat, calm decorative pattern of hand-painted ceramic tiles in a grid, each tile a different simple motif (flowers, birds, waves, stars, leaves, geometric rosettes) in indigo, ochre, sage green and terracotta on cream glaze, slightly uneven hand-made edges. | 20609937cb747718 |
| `bos.jpg` | Beukenbos in de herfst / Beech wood in autumn | 3:4 | A painterly autumn beech forest path: tall grey trunks, a carpet of copper leaves, ferns, soft fog between the trees, a small wooden bench, low golden sunlight through the canopy. | 087500d7b270e3ea |
| `markt.jpg` | Bloemenkraam / Flower stall | 4:3 | A painterly flower market stall seen from the front: buckets full of tulips, ranunculus, eucalyptus and dried grasses in many soft colours, wooden crates, a striped awning edge at the top, cobblestones at the bottom. | 85c0657c3f0a7575 |

The aspect ratio in each prompt was "4:3 landscape" or "3:4 portrait".
