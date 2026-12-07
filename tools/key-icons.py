# Chroma-key the generated icon raws (pure magenta #FF00FF) into 96x96 RGBA
# assets, mirroring the sprite pipeline: magenta-distance alpha, despill,
# 1px alpha erosion, trim to content, fit with padding.
import math, os
from PIL import Image, ImageFilter

RAW = os.path.expanduser('~/workspace/point-and-click/lightkeeper/tools/icon-raw')
OUT = os.path.expanduser('~/workspace/point-and-click/lightkeeper/game/assets')
FILES = {
    'sardines': 'media-generation-iconraw-sardines-0-6706a94b-050d-4a06-85b5-df6f2f6909cc.png',
    'key':      'media-generation-iconraw-key-0-885fb0a5-9512-42f3-bfe7-c6ce9cfc6deb.png',
    'oil':      'media-generation-iconraw-oil-0-4e5c2772-1e5a-4fe9-9002-a52d35263654.png',
    'lens':     'media-generation-iconraw-lens-0-2233409a-2ba1-4c86-8abb-177a2a967261.png',
    'rope':     'media-generation-iconraw-rope-0-d45faae8-f258-42bb-9d40-63a0ebddf3a7.png',
    'compass':  'media-generation-iconraw-compass-0-57300a9f-fee0-4825-87ec-58541d4c0c30.png',
    'photo':    'media-generation-iconraw-photo-0-a4dae4fd-72a4-4728-8814-2acebc86e3da.png',
    'aid':      'media-generation-iconraw-aid-0-9ae5e7f1-bc60-4e0e-a1d8-7e67d058dbd1.png',
    'cloth':    'media-generation-iconraw-cloth-0-a322c959-27d5-4c4f-9759-ab8f2c0500b3.png',
    'nails':    'media-generation-iconraw-nails-0-7db99c2e-019e-4203-a037-5b48955dac05.png',
    'fish':     'media-generation-iconraw-fish-0-4c974d1c-104e-4f8b-b3f6-2c559018a8c7.png',
}
T0, T1 = 46.0, 150.0  # magenta-distance band for the alpha ramp

for name, fn in FILES.items():
    im = Image.open(os.path.join(RAW, fn)).convert('RGB')
    px = im.load()
    w, h = im.size
    alpha = Image.new('L', (w, h), 0)
    apx = alpha.load()
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    opx = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            d = math.sqrt((r - 255) ** 2 + g ** 2 + (b - 255) ** 2)
            a = 0 if d <= T0 else 255 if d >= T1 else int(255 * (d - T0) / (T1 - T0))
            if a == 0:
                continue
            # despill: where the pixel leans magenta (r,b >> g), pull r,b toward g
            m = min(r, b)
            if m > g:
                spill = m - g
                r -= spill // 2
                b -= spill // 2
            apx[x, y] = a
            opx[x, y] = (r, g, b, a)
    alpha = alpha.filter(ImageFilter.MinFilter(3))  # 1px erosion
    out.putalpha(alpha)
    bbox = alpha.point(lambda v: 255 if v > 12 else 0).getbbox()
    crop = out.crop(bbox)
    cw, ch = crop.size
    scale = min(84 / cw, 84 / ch)
    crop = crop.resize((max(1, round(cw * scale)), max(1, round(ch * scale))), Image.LANCZOS)
    canvas = Image.new('RGBA', (96, 96), (0, 0, 0, 0))
    canvas.paste(crop, ((96 - crop.size[0]) // 2, (96 - crop.size[1]) // 2), crop)
    dest = os.path.join(OUT, f'icon-{name}.png')
    canvas.save(dest)
    print(name, '->', dest, os.path.getsize(dest), 'bytes')
print('done')
