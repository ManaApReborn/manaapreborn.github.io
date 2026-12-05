import numpy as np, json, scipy.io.wavfile as W
from scipy.ndimage import minimum_filter1d
SR = 44100
TL = json.load(open('/home/claude/d11r/studio/timeline.json')); T = {int(k): v for k, v in TL['T'].items()}; END = TL['END']; Bv = TL['B']
N = int(END * SR)
def rd(f):
    sr, a = W.read(f); a = a.astype(np.float32) / 32768; return a.mean(1) if a.ndim > 1 else a
voice = np.zeros(N, np.float32); sfx = np.zeros(N, np.float32); mus = np.zeros(N, np.float32)
def put(buf, x, t, g=1.0):
    i = int(t * SR); n = min(len(x), N - i)
    if n > 0 and i >= 0: buf[i:i + n] += x[:n] * g
for i in T: put(voice, rd(f'/home/claude/d11r/audio/w{i}.wav'), T[i], 1.2 if i != 2 else 1.4)
rs = np.random.RandomState(5); tt = lambda d: np.arange(int(d * SR)) / SR
def whoosh(t0, d=.45, g=.14):
    n = int(d * SR); x = np.convolve(rs.randn(n), np.ones(30) / 30, 'same'); put(sfx, (x * np.sin(np.linspace(0, np.pi, n)) ** 2 * g * 6).astype(np.float32), t0)
def pop(t0, f=880, g=.2):
    t = tt(.12); put(sfx, (np.sin(2 * np.pi * (f + 600 * np.exp(-t * 40)) * t) * np.exp(-t * 30) * g).astype(np.float32), t0)
def chime(t0, fs, g=.16, d=.9):
    t = tt(d); put(sfx, (sum(np.sin(2 * np.pi * f * t) for f in fs) * np.exp(-t * 4) * g / len(fs) ** .5).astype(np.float32), t0)
def boom(t0, g=.5):
    t = tt(.8); put(sfx, (np.sin(2 * np.pi * (40 + 90 * np.exp(-t * 16)) * t) * np.exp(-t * 4.5) * g).astype(np.float32), t0)
def riser(t0, d, g=.05):
    t = tt(d); f = 300 * 2 ** (t / d * 1.8); ph = 2 * np.pi * np.cumsum(f) / SR; e = (t / d) ** 2 * np.minimum(1, (d - t) / .05)
    put(sfx, ((np.sin(ph) * .6 + np.convolve(rs.randn(len(t)), np.ones(40) / 40, 'same') * 4) * e * g).astype(np.float32), t0)
def tick(t0, g=.05): pop(t0, 2600, g)
def crash(t0, g=.09):
    x = np.arange(int(1.6 * SR)) / SR; nz = np.convolve(rs.randn(len(x)), [1, -1], 'same'); put(mus, (nz * np.exp(-x * 2.6) * g).astype(np.float32), t0)
def rewind(t0, d=.4, g=.12):
    t = tt(d); f = 1800 * np.exp(-t * 6) + 120; ph = 2 * np.pi * np.cumsum(f) / SR; put(sfx, (np.sign(np.sin(ph)) * .3 * np.exp(-t * 3) * g * 3).astype(np.float32), t0)
def sting(t0, g=.12):   # sad "wah-wah"
    for k, f in enumerate([392, 370, 349, 311]):
        t = tt(.32 if k < 3 else .7); fm = f * (1 + .01 * np.sin(2 * np.pi * 6 * t)); ph = 2 * np.pi * np.cumsum(fm) / SR
        put(sfx, ((np.sin(ph) + .4 * np.sin(2 * ph)) * np.exp(-t * 2) * g).astype(np.float32), t0 + k * .3)
def heart(t0, g=.2):
    for o in (0, .2):
        x = np.arange(int(.3 * SR)) / SR; put(sfx, (np.sin(2 * np.pi * (48 + 110 * np.exp(-x * 35)) * x) * np.exp(-x * 11) * g * (1 if o == 0 else .6)).astype(np.float32), t0 + o)
# --- SFX timeline (v4 order)
Bv = TL['B']
heart(.08, .22); heart(.85, .22); riser(.2, 1.55, .05)
boom(1.85, .6); chime(1.87, [880, 1320, 1760], .2, 1.3)
whoosh(Bv[2] - .05, .5, .16)
rewind(Bv[3], .45, .14); heart(Bv[3] + .6, .18); heart(Bv[3] + 1.5, .16)
riser(Bv[4] + .1, 2.0, .06); boom(Bv[4] + 2.1, .55); crash(Bv[4] + 2.1, .1)
chime(Bv[5] + .05, [1047, 1568, 2093], .16, .8)
for k in range(9): chime(Bv[5] + .65 + k * .26, [1568, 2093], .05, .4)
whoosh(Bv[6] - .2, .5, .14); boom(Bv[6] + .05, .35)
whoosh(Bv[7] - .1, .45, .14); boom(Bv[7] + 2.45, .5); chime(Bv[7] + 2.47, [784, 1175, 1568], .18, 1.0)
for x in (3.0, 3.9, 4.8, 5.7): whoosh(Bv[7] + x - .05, .3, .1)
for q in range(3): whoosh(Bv[8] + .3 + q * .2, .25, .07); pop(Bv[8] + .35 + q * .2, 700 + 80 * q, .1)
sting(Bv[8] + 2.5, .1); pop(Bv[8] + 4.6, 1200, .14)
def crackle(t0, g=.05, n=26):
    r = np.random.RandomState(int(t0 * 100))
    for q in range(n):
        tt0 = t0 + .25 + r.rand() * .9; x = tt(.03); put(sfx, (r.randn(len(x)) * np.exp(-x * 120) * g).astype(np.float32), tt0)
def burst(t0, g=.35):
    t = tt(.5); put(sfx, (np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 8) * g).astype(np.float32), t0); crackle(t0)
for a_ in (.32, .55, .75): burst(Bv[1] + a_, .25)
for a_ in (2.45, 2.65, 2.85, 3.05, 3.95, 4.85, 5.9, 6.2, 6.5, 6.8, 7.1): burst(Bv[7] + a_, .18)
whoosh(Bv[9] - .1, .5, .12); boom(Bv[9] + .05, .4); chime(Bv[9] + .1, [523, 784, 1047, 1568], .16, 1.6)
# --- music: Am F C G pad + beat; energy by section
bpm = 100; beat = 60 / bpm; bar = 4 * beat; t = np.arange(N) / SR
CH = [[220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [261.6, 329.6, 392.0], [196.0, 246.9, 293.7]]
def energy(x):
    if x < 1.85: return .5
    if x < Bv[2]: return 2
    if x < Bv[3]: return 1
    if x < Bv[4]: return 0
    if x < Bv[4] + 2.1: return 1
    if x < Bv[5]: return 2
    if x < Bv[6]: return .5
    if x < Bv[7] + 2.45: return 1
    if x < Bv[8]: return 2
    if x < Bv[9]: return 1
    return 2
def kick(t0, g):
    x = np.arange(int(.3 * SR)) / SR; put(mus, (np.sin(2 * np.pi * (48 + 110 * np.exp(-x * 35)) * x) * np.exp(-x * 11) * g).astype(np.float32), t0)
def snare(t0, g):
    x = np.arange(int(.22 * SR)) / SR; nz = np.convolve(rs.randn(len(x)), [1, -1], 'same'); put(mus, ((nz * .5 * np.exp(-x * 22) + np.sin(2 * np.pi * 190 * x) * np.exp(-x * 30)) * g).astype(np.float32), t0)
def hat(t0, g):
    x = np.arange(int(.05 * SR)); nz = np.convolve(rs.randn(len(x)), [1, -1], 'same'); put(mus, (nz * np.exp(-x / SR * 90) * g).astype(np.float32), t0)
g0 = 1.85 - beat * np.floor(1.85 / beat)
for bi in range(-1, int(END / bar) + 2):
    b0 = g0 + bi * bar
    if b0 > END: continue
    ch = CH[bi % 4]; n = int(bar * SR); xx = np.arange(n) / SR
    e = energy(max(0, b0) + .01); lvl = {0: 0, .5: .45, 1: .75, 2: 1.0}[e]
    if lvl:
        env = np.minimum(1, xx / .25) * np.minimum(1, (bar - xx) / .3)
        pad = sum(np.sin(2 * np.pi * f * xx) * .5 + np.sin(2 * np.pi * f * 2.004 * xx) * .14 for f in ch) * env * .05 * lvl
        put(mus, pad.astype(np.float32), max(0, b0))
    for k in range(4):
        kt = b0 + k * beat
        if kt < 0 or kt > END - .3: continue
        ek = energy(kt)
        if ek >= 1: kick(kt, .32 if ek == 2 else .24)
        if ek == .5 and k == 0: kick(kt, .16)
        if ek == 2 and k in (1, 3): snare(kt, .15)
        if ek >= 1:
            for h in ((1, 2, 3) if ek == 2 else (2,)): hat(kt + h * beat / 4, .03)
        if ek == 2:
            y = np.arange(int(beat * .9 * SR)) / SR; put(mus, (np.sin(2 * np.pi * ch[0] / 4 * y) * np.exp(-y * 2.5) * .15).astype(np.float32), kt)
crash(1.85, .12); crash(Bv[6], .08); crash(Bv[7] + 2.45, .09); crash(Bv[9], .08)
# 0.2 s music cut right before the win
c0, c1 = int(1.65 * SR), int(1.85 * SR); mus[c0:c1] *= 0
# duck music under the voice
env = np.abs(voice); k = int(.25 * SR); sm = np.convolve(env, np.ones(k) / k, 'same'); duck = np.where(sm > .008, .5, 1.0).astype(np.float32)
duck = minimum_filter1d(duck, int(.5 * SR)); duck = np.convolve(duck, np.ones(int(.3 * SR)) / int(.3 * SR), 'same')
fade = np.minimum(1, t / .05) * np.minimum(1, (END - t) / .4)
mix = voice + mus * duck * fade + sfx
mix /= max(1.0, np.abs(mix).max() / .95)
W.write('/home/claude/d11r/audio/mix11v5.wav', SR, (mix * 32767).astype(np.int16)); print('peak', np.abs(mix).max(), 'dur', END)
