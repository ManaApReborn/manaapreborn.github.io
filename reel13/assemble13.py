import json, re, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
from multiprocessing import Pool
R = '/home/claude/d13r'
TL = json.load(open(f'{R}/studio/timeline.json')); END = TL['END']; CAPS = json.load(open(f'{R}/caps.json'))
MEME = json.load(open(f'{R}/studio/lines.json'))['meme']
NF = int(END * 30); W, H = 1080, 1920; Y = 1330; OUTV = sys.argv[1] if len(sys.argv) > 1 else 'v1'
FR = os.environ.get('FR', f'{R}/fr'); FO = f'{R}/fo_{OUTV}'; os.makedirs(FO, exist_ok=True)
FX = ImageFont.truetype(f'{R}/studio/Poppins-ExtraBold.ttf', 40)
M0, M1 = round(MEME[0] * 30), round(MEME[1] * 30)
MOFF = 0.40; MF = sorted(os.listdir(f'{R}/meme/fr'))[round(MOFF * 30):]
def parts(s): return [(p, i % 2 == 1) for i, p in enumerate(re.split(r'</?b>', s)) if p]
HIDE = ['Nellore, Vizag', 'Prathi floor', 'Joke kaadu', 'idi mana', 'bomma towers', 'follower peru!', 'Vizag <b>151', 'Follow</b> ayyi', 'ooru peru <b>comment', 'Idi mana', '308 floors', '7 towers', '4 towers', 'rendesi', 'mee <b>illu', 'mee <b>floor', '<b>undha', '<b>Pause']
def cap(img, G):
    if MEME[0] - .05 <= G < MEME[1]: return img
    c = [x for x in CAPS if x[0] - .03 <= G <= x[1] + .05 and not any(h in x[2] for h in HIDE)]
    if not c: return img
    a, b, s = c[-1]; al = max(0, min(1, (G - a + .03) / .08, (b + .05 - G) / .06))
    d = ImageDraw.Draw(img, 'RGBA'); words = [(w, hi) for txt, hi in parts(s) for w in txt.split(' ') if w]
    lines, cur, cw = [], [], 0
    for w, hi in words:
        ww = d.textlength(w + ' ', font=FX)
        if cur and cw + ww > 720: lines.append(cur); cur, cw = [], 0
        cur.append((w, hi)); cw += ww
    if cur: lines.append(cur)
    lh = 54; top = Y - lh * len(lines) / 2
    wmax = max(sum(d.textlength(w + ' ', font=FX) for w, _ in L) for L in lines)
    d.rounded_rectangle([W / 2 - wmax / 2 - 26, top - 10, W / 2 + wmax / 2 + 16, top + lh * len(lines) + 8], radius=24, fill=(14, 27, 61, int(175 * al)))
    for i, L in enumerate(lines):
        lw = sum(d.textlength(w + ' ', font=FX) for w, _ in L); x = W / 2 - lw / 2; yy = top + lh * i + lh / 2
        for w, hi in L:
            d.text((x, yy), w, font=FX, fill=(255, 210, 63, int(255 * al)) if hi else (255, 255, 255, int(255 * al)), anchor='lm', stroke_width=2, stroke_fill=(10, 18, 40, int(255 * al)))
            x += d.textlength(w + ' ', font=FX)
    return img
def meme(f):
    k = min(len(MF) - 1, f - M0); m = Image.open(f'{R}/meme/fr/{MF[k]}').convert('RGB')
    bg = m.resize((int(H * m.width / m.height), H)).crop(((int(H * m.width / m.height) - W) // 2, 0, (int(H * m.width / m.height) - W) // 2 + W, H))
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(40))).enhance(.45)
    fg = m.resize((W, int(W * m.height / m.width)), Image.LANCZOS); bg.paste(fg, (0, (H - fg.height) // 2)); return bg
def src(f):
    for g in (f, f - 1, f + 1, f - 2, f + 2):
        p = f'{FR}/f{g:04d}.jpg'
        if os.path.exists(p): return p
def frame(f):
    if M0 <= f < M1: return meme(f)
    return Image.open(src(f)).convert('RGB').resize((W, H))
def work(f):
    out = f'{FO}/f{f:04d}.jpg'; img = cap(frame(f), f / 30)
    if f >= NF - 12: img = Image.blend(img, frame(0), (f - (NF - 12) + 1) / 12)
    img.save(out, quality=93)
if __name__ == '__main__':
    fs = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else range(NF)
    with Pool(2) as p: p.map(work, fs, chunksize=10)
    if len(sys.argv) > 2: sys.exit()
    # music/sfx mix + meme's own audio at original speed in its slot
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{R}/studio/audio/mix13.wav', '-i', f'{R}/meme/meme.mp4', '-filter_complex',
        f'[1:a]atrim=start={MOFF},asetpts=PTS-STARTPTS,aresample=44100,pan=mono|c0=.5*c0+.5*c1,volume=1.7,adelay={int(MEME[0]*1000)}[m];[0:a][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]',
        '-map', '[a]', f'{R}/studio/audio/final13.wav'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{FO}/f%04d.jpg', '-i', f'{R}/studio/audio/final13.wav', '-map', '0:v', '-map', '1:a',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', f'{R}/AP_Reborn_Day13_{OUTV}.mp4'], check=True)
    print('done')
