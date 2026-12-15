# reel13 — Day 13 reel pipeline (v6, 10 Dec 2026)
Copy to /home/claude/d13r. The studio also needs `studio/node_modules` (`npm i three@0.170 @fontsource/poppins`). `studio/Poppins-ExtraBold.ttf` is made from the fontsource woff2 with fontTools (needs brotli).
The voice mp3s (ElevenLabs) and the meme clip are NOT stored here; the user sends them again.

Order:
1. `cd studio && python3 ../voice13.py` → audio/voice.wav + lines.json. The keys are the upload filename prefixes; MEME=2.43 (meme trimmed from 0.40 s).
2. Write timeline.json: B = [0, 3.2, 6.57, meme_end] + (line starts 4..8 − 0.15) + [END].
3. `python3 caps13.py` → caps.json.
4. `python3 mix13.py` → studio/audio/mix13.wav (synth music + SFX; no crackers).
5. `python3 stills13.py t1 t2 …` (OUT env) → stills to check.
6. `python3 frames13.py start end step offset` → fr/ (2 parallel procs, ~0.55 s/frame). The meme slot is skipped.
7. `python3 assemble13.py vN` → captions (40 px, Y 1330), meme comp (blur fill, original speed, own audio ×1.7), 12-frame loop blend, mp4.
