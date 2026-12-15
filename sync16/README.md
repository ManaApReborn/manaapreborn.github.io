# sync16 — IG sync pipeline (15 Dec 2026)
1. Chrome (IG logged in): scrape followers + all posts' comments (+ child comments) via /api/v1 with X-IG-App-ID etc., blob download apr_d16_ig.json, device_stage_files.
2. `an16.py`: unfollower houses/floors, new followers with a recognised ooru (`alias.py` town aliases; add typos there).
3. `fl16.py`: new floors = followers commenting on tower reels (Day 10–13), not yet on a tower, district from comment.
4. `build16.py`: remove unfollowers, new followers reuse freed spots of the same town (innermost first) → data_stage1.json, pending list.
5. Chrome live site + /dev/boot14.js: PLAN(name, d.ext, {keep: NEAR ids}) free in-frame plots, CZONE excluded (18 m), SPOTPX = 0; villages VPLACE. Export spots json.
6. `build16b.py` → data_new.json; `ov16.py` overlap check (3 m / 15 m baked); yellow-road check in Chrome (≥14 m).
