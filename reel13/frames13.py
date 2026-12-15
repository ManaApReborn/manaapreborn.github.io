"""Render reel frames. Usage: python3 frames13.py START END STEP PORTOFF"""
import sys, subprocess, time, os, json
from playwright.sync_api import sync_playwright
os.chdir('/home/claude/d13r/studio'); FR=os.environ.get('FR','/home/claude/d13r/fr'); OVD=os.environ.get('OVD','/home/claude/d13r/ov'); os.makedirs(FR, exist_ok=True); os.makedirs(OVD, exist_ok=True)
MEME = tuple(json.load(open("/home/claude/d13r/studio/lines.json"))["meme"])
port = 8860 + int(sys.argv[4])
srv = subprocess.Popen(['python3', '-m', 'http.server', str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
a, b, step = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
try:
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = br.new_page(viewport={'width': 540, 'height': 960}, device_scale_factor=2)
        pg.on('pageerror', lambda e: print('pageerror:', e, flush=True))
        pg.goto(f'http://127.0.0.1:{port}/studio13.html'); pg.wait_for_function('window.shotReady === true', timeout=300000)
        for wg in (2.0, 12.0, 30.0): pg.evaluate(f'shot({wg})'); pg.screenshot(type='jpeg'); pg.wait_for_timeout(1000)
        t0 = time.time(); k = 0
        for f in range(a, b, step):
            G = f / 30
            if MEME[0] <= G < MEME[1]: continue
            if False:
                out = f'{OVD}/o{f:04d}.png'
                if os.path.exists(out): continue
                pg.evaluate(f'shot({G})'); pg.screenshot(path=out, omit_background=True)
            else:
                out = f'{FR}/f{f:04d}.jpg'
                if os.path.exists(out): continue
                pg.evaluate(f'shot({G})'); pg.screenshot(path=out, type='jpeg', quality=92)
            k += 1
            if f % 30 == 0: print('frame', f, round((time.time() - t0) / k, 2), 's/frame', flush=True)
        br.close()
finally:
    srv.terminate()
