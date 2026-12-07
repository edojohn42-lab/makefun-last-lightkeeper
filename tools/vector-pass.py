# Vector-strengthening pass over the hybrid assets (Cio, 2026-12-07 18:58):
# shapes read FIRST, painting serves the shapes. Per-pixel tonal work only --
# no geometry changes, so every hotspot anchor survives untouched.
#  - lightness posterised into fewer, bolder bands, blended back with the
#    original so stone/sea/sky keep some softness (plates gentler, sprites
#    stronger);
#  - a mild contrast lift so subjects separate from their ground;
#  - sprites get a subtle darkened 1px silhouette rim (alpha boundary);
#  - plates/portraits get a light unsharp pass for crisper shape edges.
import os, shutil
from PIL import Image, ImageFilter, ImageEnhance

ASSETS = os.path.expanduser('~/workspace/point-and-click/lightkeeper/game/assets')
BACKUP = os.path.expanduser('~/workspace/point-and-click/lightkeeper/tools/assets-pre-vector')

def posterise_blend(im, levels, blend):
    """Posterise the L channel of an RGB image into `levels` bands and blend
    `blend` (0..1) of the result over the original."""
    ycbcr = im.convert('YCbCr')
    y, cb, cr = ycbcr.split()
    step = 255.0 / (levels - 1)
    yp = y.point(lambda v: int(round(v / step) * step))
    yb = Image.blend(y, yp, blend)
    return Image.merge('YCbCr', (yb, cb, cr)).convert('RGB')

def process_plate(path, levels=9, blend=0.5, contrast=1.05, sharp=0.55):
    im = Image.open(path).convert('RGB')
    im = posterise_blend(im, levels, blend)
    im = ImageEnhance.Contrast(im).enhance(contrast)
    if sharp:
        im = im.filter(ImageFilter.UnsharpMask(radius=2.2, percent=int(sharp * 100), threshold=2))
    im.save(path, quality=92)
    return 'plate levels=%d blend=%.2f contrast=%.2f unsharp=%.2f' % (levels, blend, contrast, sharp)

def process_sprite(path, levels=6, blend=0.7, contrast=1.07, rim=0.88):
    im = Image.open(path).convert('RGBA')
    rgb, alpha = im.convert('RGB'), im.split()[3]
    rgb = posterise_blend(rgb, levels, blend)
    rgb = ImageEnhance.Contrast(rgb).enhance(contrast)
    # silhouette rim: darken RGB where alpha is opaque but touches transparency
    eroded = alpha.filter(ImageFilter.MinFilter(3))
    rim_mask = alpha.point(lambda a: 255 if a > 200 else 0)
    import PIL.ImageChops as C
    edge = C.subtract(rim_mask, eroded.point(lambda a: 255 if a > 200 else 0))
    dark = rgb.point(lambda v: int(v * rim))
    rgb = Image.composite(dark, rgb, edge)
    out = rgb.convert('RGBA')
    out.putalpha(alpha)
    out.save(path)
    return 'sprite levels=%d blend=%.2f contrast=%.2f rim=%.2f' % (levels, blend, contrast, rim)

os.makedirs(BACKUP, exist_ok=True)
for fn in sorted(os.listdir(ASSETS)):
    src = os.path.join(ASSETS, fn)
    if os.path.isfile(src):
        shutil.copy2(src, os.path.join(BACKUP, fn))
print('backed up to', BACKUP)

for fn in sorted(os.listdir(ASSETS)):
    path = os.path.join(ASSETS, fn)
    if fn.startswith('plate-'):
        print(fn, process_plate(path))
    elif fn.startswith('portrait-'):
        print(fn, process_plate(path, levels=8, blend=0.55, contrast=1.05, sharp=0.5))
    elif fn.startswith('sprite-'):
        print(fn, process_sprite(path))
    elif fn.startswith('icon-'):
        print(fn, 'skipped (icons already own-colour, finished this session)')
print('done')
