"""Turns Rocketbox textures into the game's people pictures: Indian skin tones, dark hair and brown eyes, 1024 px (512 px in lo/).
  python tools/people/tone.py <folder with the Rocketbox avatars, Assets/Avatars/Adults> <assets/people>      Clothes are left as they are."""
import sys, glob, numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1:3]
SIDES = lambda y: [(0, y, .3, 1), (.7, y, 1, 1)]
# skin colour multiplier, and the parts of the body picture that hold bare skin (the rest may be khaki or tan cloth)
PEOPLE = {'Male_Adult_05': ((.84, .76, .69), SIDES(.82)), 'Male_Adult_07': ((.86, .80, .74), SIDES(.82)), 'Male_Adult_08': ((.76, .70, .64), SIDES(.72)), 'Male_Adult_14': ((.76, .68, .62), SIDES(.82)),
          'Male_Adult_02': ((.80, .73, .66), SIDES(.82)), 'Male_Adult_06': ((.74, .67, .60), SIDES(.72)), 'Male_Adult_13': ((.78, .72, .66), SIDES(.82)),
          'Female_Adult_05': ((.82, .75, .69), [(0, 0, .25, .3), (.75, 0, 1, .3)]), 'Female_Adult_09': ((.80, .73, .67), [(0, 0, .28, .3), (.72, 0, 1, .3), (.44, .44, .56, .58)]),
          'Female_Adult_03': ((.84, .78, .73), [(0, 0, 1, .52)]), 'Female_Adult_11': ((.84, .78, .74), [(0, 0, .22, .28), (.78, 0, 1, .28), (.4, .48, .6, .64), (0, .6, .35, .88), (.65, .6, 1, .88)])}
BROWN = {'Male_Adult_02': 116, 'Male_Adult_06': 112, 'Male_Adult_13': 110, 'Female_Adult_05': 84, 'Female_Adult_09': 96}   # light brown hair that has to become black: everything darker than this is hair
def load(p, n): return Image.open(p).convert('RGB').resize((n, n), Image.LANCZOS)
def tone(im, mul, boxes, head, brown=None):
    a = np.asarray(im).astype(np.float32); n = a.shape[0]; mx, mn = a.max(-1), a.min(-1); d = np.maximum(mx - mn, 1); sat = d / np.maximum(mx, 1); hue = ((a[..., 1] - a[..., 2]) / d)
    skin = (mx == a[..., 0]) & (hue > -.15) & (hue < .85) & (sat > .14) & (sat < .72) & (mx > 88); area = np.zeros((n, n), bool)
    for x0, y0, x1, y1 in boxes: area[int(y0 * n):int(y1 * n), int(x0 * n):int(x1 * n)] = True
    m = np.asarray(Image.fromarray(((skin & area) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(n / 340))).astype(np.float32)[..., None] / 255; out = a * (1 - m) + a * np.array(mul, np.float32) * m
    if head:
        hair = np.clip((112 - mx) / 40, 0, 1) * area * (1 - m[..., 0]); out *= (1 - .5 * hair)[..., None]
        if brown: lum = a @ np.array((.3, .59, .11), np.float32); dark = np.asarray(Image.fromarray((np.clip((brown - lum) / 30, 0, 1) * area * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[..., None] / 255; g = lum[..., None] * np.array((.40, .35, .32), np.float32); out = out * (1 - dark) + np.minimum(g, out) * dark
        y, x = np.mgrid[0:n, 0:n] / n; r = np.hypot(x - .263, y - .932); iris = (r < .024) & (r > .007); out[iris] = out[iris] * np.array((.62, .42, .28), np.float32)
    return Image.fromarray(out.clip(0, 255).astype('uint8'))
for name, (mul, boxes) in PEOPLE.items():
    if not glob.glob(f'{SRC}/{name}/Textures/*_body_color.tga'): continue   # only the avatars that are in the folder
    for part in ('body', 'head'):
        c = load(glob.glob(f'{SRC}/{name}/Textures/*_{part}_color.tga')[0], 1024); c = tone(c, mul, boxes if part == 'body' else ([(0, 0, 1, .6), (.17, .6, 1, .81), (.87, .6, 1, 1)] if name in BROWN else [(0, 0, 1, .6), (.36, .6, 1, .8)]), part == 'head', BROWN.get(name)); c.save(f'{OUT}/{name}_{part}_color.jpg', quality=85); c.resize((512, 512), Image.LANCZOS).save(f'{OUT}/lo/{name}_{part}_color.jpg', quality=78)
        if name == 'Male_Adult_08' or name in BROWN:
            b = load(glob.glob(f'{SRC}/{name}/Textures/*_{part}_normal.tga')[0], 512); b.save(f'{OUT}/{name}_{part}_normal.jpg', quality=85); b.resize((256, 256), Image.LANCZOS).save(f'{OUT}/lo/{name}_{part}_normal.jpg', quality=80)
