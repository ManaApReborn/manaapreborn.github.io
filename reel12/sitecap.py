import sys, json, os
from playwright.sync_api import sync_playwright
STY={"version":8,"sources":{},"layers":[{"id":"bg","type":"background","paint":{"background-color":"#dfe6cc"}}]}
CL={'vizag':({'c':[83.2007,17.6676],'z':17.3,'p':55,'b':0},{'c':[83.2007,17.6700],'z':17.8,'p':66,'b':32},66),
    'chittoor':({'c':[79.09585,13.21058],'z':18.25,'p':60,'b':130},{'c':[79.09585,13.21058],'z':18.55,'p':64,'b':165},68)}
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=br.new_page(viewport={'width':540,'height':960},device_scale_factor=float(os.environ.get('DSF','1.5')))
    pg.add_init_script('window.MAP_STYLE='+json.dumps(STY))
    pg.on('pageerror',lambda e:print('ERR',e,flush=True))
    pg.goto('http://127.0.0.1:8903/index.html')
    pg.wait_for_function('window.__map && window.__map.loaded()',timeout=120000)
    pg.add_style_tag(content='.maplibregl-ctrl,.maplibregl-control-container{display:none!important}')
    pg.evaluate("document.querySelectorAll('body > *').forEach(e=>{ if(!e.contains(__map.getContainer())) e.style.visibility='hidden'; })")
    pg.evaluate("window.__idle=(ms)=>new Promise(r=>{const m=__map;let t=setTimeout(r,ms);m.once('idle',()=>{clearTimeout(t);r();});m.triggerRepaint();})")
    for name in sys.argv[1:]:
        a,b,n=CL[name]; n=int(os.environ.get('N',n)); out=f'/home/claude/d12r/site16/{name}'; os.makedirs(out,exist_ok=True)
        js=f"window.__st=(u)=>{{const a={json.dumps(a)},b={json.dumps(b)},L=(x,y)=>x+(y-x)*u;return {{center:[L(a.c[0],b.c[0]),L(a.c[1],b.c[1])],zoom:L(a.z,b.z),pitch:L(a.p,b.p),bearing:L(a.b,b.b)}}}}"
        pg.evaluate(js)
        for u in (0,.5,1,0): pg.evaluate(f"__map.jumpTo(__st({u}));0"); pg.evaluate('__idle(20000)')
        for i in range(n):
            u=i/(n-1); e=2*u*u if u<.5 else 1-(-2*u+2)**2/2
            if os.path.exists(f'{out}/f{i:03d}.jpg'): continue
            pg.evaluate(f"__map.jumpTo(__st({e}));0"); pg.evaluate("__idle(3000)")
            pg.screenshot(path=f'{out}/f{i:03d}.jpg',type='jpeg',quality=92)
        print('done',name,flush=True)
    br.close()
