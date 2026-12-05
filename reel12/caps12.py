import json, re
L = json.load(open('/home/claude/d12r/lines.json'))['lines']
C = [[["Nellore <b>97…</b>"], ["Vizag <b>emaipoyindi?</b>"], ["Vizag <b>emaipoyindi?</b>"]],
 [["Nellore ni <b>aapedhi evaru?</b>"]],
 [["inka <b>39 floors</b> venaka."], ["Prathi comment tho…"], ["okko floor <b>daggara!</b>"]],
 [["<b>Vijayawada, Kadapa,</b>", "<b>Kurnool, Tirupati…</b>"], ["meerem <b>ayyaru?</b>"]],
 [["Towers e kaadu…"], ["mana <b>oorlu kuda</b> perigai."], ["<b>278 kotha illu!</b>"]],
 [["mana page ni <b>follow</b> ayyi,", "mee <b>ooru peru</b> comment chesthe…"], ["mee oorlo mee peru tho <b>oka illu.</b>"], ["Dhaantho paatu,", "mee jilla tower lo", "mee peru tho <b>oka floor kuda!</b>"]],
 [["Nellore ni aapalante…"], ["okkate dhaari."], ["<b>Follow</b> ayyi mee jilla peru…"], ["ippude <b>comment cheyandi!</b>"]]]
caps = []
for ln, ch in zip(L, C):
    segs = ln['segs']; assert len(segs) == len(ch), (ln['k'], len(segs), len(ch))
    for (a, b), parts in zip(segs, ch):
        n = [len(re.sub('<[^>]+>', '', p)) for p in parts]; tot = sum(n); t = a
        for p, k in zip(parts, n):
            d = (b - a) * k / tot; caps.append([round(t - .05, 3), round(t + d + .05, 3), p]); t += d
json.dump(caps, open('/home/claude/d12r/caps.json', 'w'), indent=0); print(len(caps))
