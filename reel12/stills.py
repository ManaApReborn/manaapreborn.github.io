import sys, subprocess, time, os
from playwright.sync_api import sync_playwright
os.chdir('/home/claude/d12r/studio'); out=os.environ.get('OUT','/home/claude/d12r/st'); os.makedirs(out, exist_ok=True)
port=8850; srv=subprocess.Popen(['python3','-m','http.server',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
TS=[float(x) for x in sys.argv[1:]]
try:
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=br.new_page(viewport={'width':540,'height':960},device_scale_factor=2)
        pg.on('pageerror',lambda e:print('pageerror:',e,flush=True))
        pg.on('console',lambda m: print('console:',m.text,flush=True) if m.type in('error','warning') else None)
        pg.goto(f'http://127.0.0.1:{port}/studio12.html'); pg.wait_for_function('window.shotReady === true',timeout=300000)
        pg.evaluate('shot(1)'); pg.wait_for_timeout(1500)
        for G in TS:
            pg.evaluate(f'shot({G})'); pg.wait_for_timeout(300); pg.screenshot(path=f'{out}/s{G:05.2f}.jpg',type='jpeg',quality=90); print('ok',G,flush=True)
        br.close()
finally: srv.terminate()
