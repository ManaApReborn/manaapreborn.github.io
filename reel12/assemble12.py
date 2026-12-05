import json, re, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
from multiprocessing import Pool
TL = json.load(open('/home/claude/d12r/studio/timeline.json')); END = TL['END']; CAPS = json.load(open('/home/claude/d12r/caps.json'))
NF = int(END * 30); W, H = 1080, 1920; Y = 1450; OUTV = sys.argv[1] if len(sys.argv) > 1 else 'v1'
FX = ImageFont.truetype('/home/claude/d12r/studio/Poppins-ExtraBold.ttf', 50)
FO = f'/home/claude/d12r/fo_{OUTV}'; os.makedirs(FO, exist_ok=True)
def parts(s): return [(p, i % 2 == 1) for i, p in enumerate(re.split(r'</?b>', s)) if p]
HIDE = ['Nellore <b>97', 'emaipoyindi', 'aapedhi evaru', '39 floors', 'Vijayawada, Kadapa', 'Kurnool, Tirupati', 'meerem', 'oorlu kuda', '278 kotha', 'Nellore ni aapalante', 'okkate dhaari']
def cap(img, G):
    c = [x for x in CAPS if x[0] - .03 <= G <= x[1] + .05 and not any(h in x[2] for h in HIDE)]
    if not c: return img
    a, b, s = c[-1]; al = max(0, min(1, (G - a + .03) / .08, (b + .05 - G) / .06))
    d = ImageDraw.Draw(img, 'RGBA'); words = []
    for txt, hi in parts(s):
        for w in txt.split(' '):
            if w: words.append((w, hi))
    lines, cur, cw = [], [], 0
    for w, hi in words:
        ww = d.textlength(w + ' ', font=FX)
        if cur and cw + ww > 900: lines.append(cur); cur, cw = [], 0
        cur.append((w, hi)); cw += ww
    if cur: lines.append(cur)
    lh = 66; top = Y - lh * len(lines) / 2
    wmax = max(sum(d.textlength(w + ' ', font=FX) for w, _ in L) for L in lines)
    d.rounded_rectangle([W / 2 - wmax / 2 - 26, top - 10, W / 2 + wmax / 2 + 16, top + lh * len(lines) + 8], radius=30, fill=(14, 27, 61, int(175 * al)))
    for i, L in enumerate(lines):
        lw = sum(d.textlength(w + ' ', font=FX) for w, _ in L); x = W / 2 - lw / 2; yy = top + lh * i + lh / 2
        for w, hi in L:
            d.text((x, yy), w, font=FX, fill=(255, 210, 63, int(255 * al)) if hi else (255, 255, 255, int(255 * al)), anchor='lm', stroke_width=3, stroke_fill=(10, 18, 40, int(255 * al)))
            x += d.textlength(w + ' ', font=FX)
    return img
VIG = None
def vignette():
    global VIG
    if VIG is None:
        import numpy as np
        y, x = np.mgrid[0:H, 0:W]; r = ((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2; a = np.clip((r - .55) / .9, 0, 1) * 110
        VIG = Image.fromarray(a.astype('uint8'), 'L')
    return VIG
import numpy as np
from scipy import ndimage
def sky(im):
    a = np.asarray(im).astype(np.int16); bg = np.array([223, 230, 204])
    m = (np.abs(a - bg).max(2) < 20); lab, n = ndimage.label(m)
    top = set(np.unique(lab[0][lab[0] > 0])); sk = np.isin(lab, list(top)) if top else np.zeros_like(m)
    ys = np.where(sk.any(1))[0]; hz = ys.max() if len(ys) else 0
    y = np.arange(H)[:, None] / max(hz, 1); y = np.clip(y, 0, 1)[..., None]
    c0, c1, c2 = np.array([70, 120, 210]), np.array([150, 185, 235]), np.array([255, 205, 160])
    g = np.where(y < .6, c0 + (c1 - c0) * (y / .6), c1 + (c2 - c1) * ((y - .6) / .4))
    g = np.broadcast_to(g, (H, W, 3))
    sk = ndimage.gaussian_filter(sk.astype(np.float32), 1.2)[..., None]
    rest = (m & ~(sk[..., 0] > .5))[..., None]
    out = a * (1 - sk) + g * sk
    out = np.where(rest, out * .55 + np.array([116, 170, 90]) * .45, out)
    return Image.fromarray(np.clip(out, 0, 255).astype('uint8'))
def site(f):
    if 447 <= f <= 512: p = f'/home/claude/d12r/site16/vizag/f{f - 447:03d}.jpg'
    elif 513 <= f <= 580: p = f'/home/claude/d12r/site16/chittoor/f{f - 513:03d}.jpg'
    else: return None
    im = sky(Image.open(p).convert('RGB').resize((W, H)))
    im = ImageEnhance.Color(im).enhance(1.15); im = ImageEnhance.Contrast(im).enhance(1.06)
    warm = Image.new('RGB', (W, H), (255, 190, 120)); im = Image.blend(im, warm, .07)
    im.paste((0, 0, 0), (0, 0), vignette())
    for s0 in (447, 513):
        if s0 <= f < s0 + 5: im = Image.blend(Image.new('RGB', (W, H), 'white'), im, (f - s0 + 1) / 6)
    o = f'/home/claude/d12r/ov3/o{f:04d}.png'
    if os.path.exists(o): ov = Image.open(o).convert('RGBA').resize((W, H)); im = im.convert('RGBA'); im.alpha_composite(ov); im = im.convert('RGB')
    return im
def src(f):
    for g in (f, f - 1, f + 1, f - 2):
        for d in ('fr5', 'fr4'):
            p = f'/home/claude/d12r/{d}/f{g:04d}.jpg'
            if os.path.exists(p): return p
def frame(f):
    im = site(f)
    return im if im is not None else Image.open(src(f)).convert('RGB').resize((W, H))
def work(f):
    G = f / 30; out = f'{FO}/f{f:04d}.jpg'
    img = cap(frame(f), G)
    if f >= NF - 12:
        k = (f - (NF - 12) + 1) / 12; img = Image.blend(img, frame(0), k)
    img.save(out, quality=93)
if __name__ == '__main__':
    with Pool(2) as p: p.map(work, range(NF), chunksize=10)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{FO}/f%04d.jpg', '-i', '/home/claude/d12r/audio/mix12.wav', '-map', '0:v', '-map', '1:a',
                    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', f'/home/claude/d12r/AP_Reborn_Day12_{OUTV}.mp4'], check=True)
    print('done')
