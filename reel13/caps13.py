import json, re
L = json.load(open('/home/claude/d13r/studio/lines.json'))['lines']
C = [[["Sorry…"], ["mee comments valla", "oka <b>tappu</b> jarigindhi."]],
 [["Tower <b>meghalu daatesindhi…</b>"], ["vimanalaki kuda dhaari ledhu!"]],
 [["Joke kaadu…"], ["idi mana <b>Amaravati!</b>"]],
 [["Nellore…"], ["<b>308 floors!</b>"], ["Andhuke…"], ["<b>7 towers!</b>"]],
 [["Nellore, Vizag, Vijayawada…"], ["ivi <b>bomma towers</b> kaadu."], ["Prathi floor meeda…"], ["oka <b>follower peru!</b>"]],
 [["<b>Follow</b> ayyi,", "mee ooru peru <b>comment</b> chesthe…"], ["mee <b>illu,</b>"], ["mee <b>floor!</b>"]],
 [["Amaravati lo <b>2,000 ki paiga</b> perlu…"], ["mee peru <b>undha?</b>"], ["<b>Pause</b> chesi vethakandi!"]],
 [["Lekapothe…"], ["ippude <b>comment cheyandi!</b>"]]]
caps = []
for ln, ch in zip(L, C):
    segs = ln['segs']; assert len(segs) == len(ch), (ln['k'], len(segs), len(ch))
    for (a, b), parts in zip(segs, ch):
        n = [len(re.sub('<[^>]+>', '', p)) for p in parts]; tot = sum(n); t = a
        for p, k in zip(parts, n):
            d = (b - a) * k / tot; caps.append([round(t - .05, 3), round(t + d + .05, 3), p]); t += d
json.dump(caps, open('/home/claude/d13r/caps.json', 'w'), indent=0); print(len(caps))
