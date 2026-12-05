// Day 12 reel v5.1 "NELLORE NI AAPEDHI EVARU?"  window.shot(G) draws global reel time G (s).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const TL = await (await fetch('timeline.json')).json(); const B = TL.B;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeO = x => 1 - Math.pow(1 - clamp(x), 3), easeI = x => Math.pow(clamp(x), 3);
const back = x => { x = clamp(x); const c = 1.9, c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const LV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const idx = s => TW.findIndex(t => t.short === s);
const NEL = idx('NELLORE'), VIZ = idx('VIZAG'), KAK = idx('KAKINADA'), KAD = idx('KADAPA'), GUN = idx('GUNTUR'), NTR = idx('NTR'), KUR = idx('KURNOOL'), TPT = idx('TIRUPATI');
const S = TW[0].grp.parent, cnv = document.querySelector('canvas'), ov = document.getElementById('ov');
const crane0 = TW.map(t => t.crane.visible);
const SAFE = 150;
// ---------- soft sprite textures ----------
const glowTex = (inner, outer) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(.25, outer); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const GOLD = glowTex('rgba(255,255,230,1)', 'rgba(255,200,60,.55)'), CYAN = glowTex('rgba(240,255,255,1)', 'rgba(110,230,255,.5)');
const cloudTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const x = 60 + r() * 136, y = 80 + r() * 96, rr = 30 + r() * 50, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const spr = (tex, s, add = true) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false, fog: false })); m.scale.setScalar(s); S.add(m); m.visible = false; return m; };
// clouds: a layer of soft billboards high above the capital
const CLOUDS = []; { let q = 9; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const c = spr(cloudTex, 120 + r() * 140, false); c.position.set((r() - .5) * 1300, 540 + r() * 90, (r() - .5) * 1300 - 100); c.material.opacity = .85; CLOUDS.push(c); } }
const clouds = (on, op = .85, tint = 0xffffff) => CLOUDS.forEach(c => { c.visible = on; c.material.opacity = op; c.material.color.set(tint); });
// sparks / fireworks / comet trail: pooled glow sprites
const POOL = Array.from({ length: 260 }, () => spr(GOLD, 2));
let pi = 0; const P = (x, y, z, s, op = 1, tex = GOLD) => { const p = POOL[pi++ % POOL.length]; p.visible = true; p.position.set(x, y, z); p.scale.setScalar(s); p.material.opacity = op; p.material.map = tex; return p; };
const rnd = seed => { let q = seed; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
const burst = (x, y, z, t, n, R, seed, s = 2.2, g = 9, tex = GOLD) => { if (t < 0 || t > 1.4) return; const r = rnd(seed);
  for (let k = 0; k < n; k++) { const a = r() * 6.283, e = (r() - .3) * 2.6, v = R * (.6 + .4 * r()), d = easeO(t / 1.1) * v;
    P(x + Math.cos(a) * Math.cos(e) * d, y + Math.sin(e) * d - g * t * t, z + Math.sin(a) * Math.cos(e) * d, s * (1 - t / 1.6), clamp(1.4 - t), tex); } };
const FLARE = spr(GOLD, 40);
// shockwave ring
const RING = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); S.add(RING); RING.visible = false;
// one reel house (the site's own house model) on a green plot east of the hall
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
const hsc = await new Promise(r => gl.load('houses.glb', g => r(g.scene), undefined, () => r(null)));
const HOUSE = new THREE.Group(); S.add(HOUSE); HOUSE.position.set(150, 0, 120);
{ const plot = new THREE.Mesh(new THREE.BoxGeometry(30, .3, 30), new THREE.MeshStandardMaterial({ color: 0x74b85a, roughness: 1 })); plot.position.y = .15; plot.receiveShadow = true; HOUSE.add(plot);
  const fence = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7 }); for (const [w, d, x, z] of [[30, .4, 0, 15], [30, .4, 0, -15], [.4, 30, 15, 0], [.4, 30, -15, 0]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), fence); f.position.set(x, .8, z); HOUSE.add(f); } }
const HB = new THREE.Group(); HOUSE.add(HB);
if (hsc) { const h = hsc.children[0] ? hsc.children[0].clone(true) : hsc.clone(true); const bb = new THREE.Box3().setFromObject(h), sz = bb.getSize(new THREE.Vector3()), s = 14 / Math.max(sz.x, sz.z);
  h.scale.setScalar(s); h.position.set(-(bb.min.x + sz.x / 2) * s, -bb.min.y * s + .3, -(bb.min.z + sz.z / 2) * s); h.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); HB.add(h); }
else { const b = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10), new THREE.MeshStandardMaterial({ color: 0xf2e2c4 })); b.position.y = 3.3; HB.add(b); const rf = new THREE.Mesh(new THREE.ConeGeometry(8.5, 4, 4), new THREE.MeshStandardMaterial({ color: 0xc8282e })); rf.position.y = 8.3; rf.rotation.y = Math.PI / 4; HB.add(rf); }
// ---------- helpers ----------
const ghostOp = v => TW.forEach(t => t.gh.children[0].material.opacity = v);
const reset = () => { S.fog.near = 420; S.fog.far = 1600; clearOV(); night(1); clouds(false); POOL.forEach(p => p.visible = false); pi = 0; FLARE.visible = false; RING.visible = false; HOUSE.visible = true; HB.scale.set(1, 1, 1); TW.forEach(t => t.top.traverse(o => o.visible = true));
  cnv.style.filter = 'contrast(1.06) saturate(1.12)'; cnv.style.transform = ''; cnv.style.visibility = ''; document.documentElement.style.background = document.body.style.background = ''; ghostOp(.55);
  TW.forEach((t, i) => { t.grp.visible = true; setFloors(i, t.N); t.gh.visible = false; t.crane.visible = crane0[i]; t.gpl.material.color.setRGB(1, 1, 1); t.glass.emissiveIntensity = .9; }); };
const O = (html, cls, top, tin, tout = 99) => { if (tin < 0 || tout < 0) return null; const d = OV(html, cls, top); const i = clamp(tin / .22), o = clamp(tout / .15);
  d.style.opacity = Math.min(1, i * 3, o); d.style.transform = `scale(${.55 + .45 * back(i)})`; return d; };
const AT = (html, cls, x, y, tin = 1) => { const d = OV(html, cls, 0); d.style.left = (x - 270) + 'px'; d.style.right = 'auto'; d.style.width = '540px'; d.style.top = y + 'px'; d.style.opacity = clamp(tin / .15); d.style.transform = `scale(${.6 + .4 * back(clamp(tin / .25))})`; return d; };
const topOf = i => TW[i].hgt + 7;
const CNT = (i, n, col = '#fff', fs = 46, sub = '', sc = 1) => { const [x, y, z] = toScreen(TW[i].x, topOf(i), TW[i].z); if (z > 1) return;
  const d = document.createElement('div'); d.className = 'cnt'; d.style.left = (x - 120) + 'px'; d.style.width = '240px'; d.style.top = (y - fs * 1.35 - 22) + 'px'; d.style.fontSize = fs + 'px'; d.style.color = col;
  d.style.transform = `scale(${sc})`; d.innerHTML = (sub ? `<small>${sub}</small>` : '') + n; ov.appendChild(d); return d; };
const shake = () => {};
const flash = (k, col = '#fff') => { if (k > 0) { const d = OV('', 'flash', 0); d.style.opacity = k; d.style.background = col; } };
const grade = (warm = 0) => { const v = OV('', 'vig', 0); if (warm) { const d = OV('', 'flash', 0); d.style.background = 'linear-gradient(180deg,rgba(255,170,80,.18),rgba(20,60,90,.16))'; d.style.opacity = warm; d.style.mixBlendMode = 'overlay'; } };
const grain = op => { OV('', 'grain', 0).style.opacity = op; };
const only = ids => TW.forEach((t, i) => { if (!ids.includes(i)) t.grp.visible = false; });
const dir = i => { const t = TW[i], L = Math.hypot(t.x, t.z); return [t.x / L, t.z / L]; }; // outward unit
const front = (i, dist, y) => { const t = TW[i], [ux, uz] = dir(i); return [t.x - ux * dist, y, t.z - uz * dist]; }; // a point in front of the plates (toward the centre)
// camera framing two towers side by side from the centre side
const pairCam = (a, b, dist, h, ty) => { const A = TW[a], Bt = TW[b], mx = (A.x + Bt.x) / 2, mz = (A.z + Bt.z) / 2, L = Math.hypot(mx, mz); return [[mx - mx / L * dist, h, mz - mz / L * dist], [mx, ty, mz]]; };
const floorPlate = (i, k) => TW[i].floors.children[k] && TW[i].floors.children[k].userData.pl;

const SHOTS = [
  // 0 · HOOK: smooth crane up Nellore's glowing facade (97F), then glide out to reveal Vizag far lower. No shake, no flash.
  (u, D) => { only([NEL, VIZ]); night(.85); const T = TW[NEL], V = TW[VIZ], top = T.hgt;
    const [fx, , fz] = front(NEL, 70, 0), [pp, tt] = pairCam(NEL, VIZ, 300, 34, 185);
    const a = ease(u / 1.4), b = ease((u - 1.2) / (D - 1.2 - .25));
    const p1 = [fx, lerp(60, top + 14, a), fz], t1 = [T.x, lerp(80, top + 4, a), T.z];
    look(LV(p1, pp, b), LV(t1, tt, b), lerp(lerp(58, 50, a), 74, b));
    FLARE.visible = true; FLARE.position.set(T.x, top + 9, T.z); FLARE.scale.setScalar(60 + 8 * Math.sin(u * 3)); FLARE.material.opacity = .55 + .35 * a;
    for (let k = 0; k < 18; k++) { const r = rnd(k * 7 + 1), s2 = (u * .35 + r()) % 1; P(T.x + (r() - .5) * 26, top - 4 + s2 * 26, T.z + (r() - .5) * 26, .9 + r() * 1.1, .8 * (1 - s2)); }
    grade();
    if (u < 1.5) O('<span>🏁 AMARAVATI TOWER RACE · DAY 12</span>', 'lab', SAFE - 4, 1);
    if (u < 1.5) { O('<span>NELLORE</span>', 'big', SAFE + 34, u + .3); O('<span style="font-size:84px"><b>97F 🥇</b></span>', 'big', SAFE + 92, u - .55); }
    else { CNT(NEL, '97F', '#ffd23f', 72, 'NELLORE 🥇'); CNT(VIZ, '58F', '#fff', 56, 'VIZAG');
      O('<span>VIZAG<br><b>EMAIPOYINDI? 🤔</b></span>', 'big', 400, u - 1.5); } },
  // 2 · VILLAIN: worm's-eye from Nellore's base corner, the tower vanishing up into its gold glow, slow push + roll
  (u, D) => { night(.9); const k = ease(u / D), T = TW[NEL], [ux, uz] = dir(NEL), px = -uz, pz = ux;
    const cp = [T.x - ux * lerp(26, 18, k) + px * 14, 2.2, T.z - uz * lerp(26, 18, k) + pz * 14];
    look(cp, [T.x, T.hgt * lerp(.55, .8, k), T.z], 78, lerp(-.12, .05, k));
    FLARE.visible = true; FLARE.position.set(T.x, T.hgt + 9, T.z); FLARE.scale.setScalar(90); FLARE.material.opacity = .9;
    for (let q = 0; q < 60; q++) { const r = rnd(q + 9), s2 = (u * .25 + r()) % 1; P(cp[0] + (r() - .5) * 30 + ux * 10, .5 + s2 * 40, cp[2] + (r() - .5) * 30 + uz * 10, .12 + r() * .15, .45 * (1 - s2), CYAN); }
    grade();
    O('<span>NELLORE NI<br><b>AAPEDHI EVARU? 👀</b></span>', 'big', SAFE + 10, u - .1); },
  // 3 · GAP (golden hour): drone up Vizag's side, bracket 39 floors, comet comment -> +1 floor
  (u, D) => { night(0); S.fog.near = 1500; S.fog.far = 4000; clouds(true, .7, 0xffe2c0); const V = TW[VIZ], N = TW[NEL], C = 2.1, hit = 2.6; const nv = u > hit ? 59 : 58; setFloors(VIZ, nv, u > hit ? clamp((u - hit) / .35) : 1);
    const [ux, uz] = dir(VIZ), climb = ease(u / 1.2); const [pp, tt] = pairCam(VIZ, NEL, 330, V.hgt + 10, (V.hgt + N.hgt) / 2);
    const camP = LV([V.x - ux * 45, 8, V.z - uz * 45], pp, climb); look(camP, LV([V.x, V.hgt * .5, V.z], [tt[0], tt[1] - 20, tt[2]], climb), lerp(60, 62, climb));
    if (u < 1.4) cnv.style.filter += ` blur(${(1 - u / 1.4) * 2.5}px)`;
    grade(.8);
    if (u > 1.0) { const [x1, y1] = toScreen(V.x, V.hgt, V.z), [x2, y2] = toScreen(N.x, N.hgt, N.z); const gap = u > hit + .2 ? 38 : 39;
      const bx = Math.max(x1, x2) + 46, k2 = clamp((u - 1.0) / .4), ya = y1, yb = lerp(y1, y2, k2);
      const d = OV(`<svg width="540" height="960" style="position:absolute;left:0;top:0"><g stroke="#ffd23f" stroke-width="5" stroke-dasharray="12 8" fill="none"><line x1="${x1 + 12}" y1="${ya}" x2="${bx}" y2="${ya}"/><line x1="${x2 + 12}" y1="${yb}" x2="${bx}" y2="${yb}"/><line x1="${bx}" y1="${ya}" x2="${bx}" y2="${yb}"/></g></svg>`, '', 0); d.style.opacity = 1;
      if (k2 >= 1) { const tag = AT(`<span>${gap} FLOORS</span>`, 'tag', Math.min(bx + 70, 470), (ya + yb) / 2 - 20, u - 1.4); if (u > hit + .2 && u < hit + .6) tag.style.transform = `scale(${1 + .3 * (1 - (u - hit - .2) / .4)})`; } }
    if (u > C - .2 && u < hit) { const s = clamp((u - C + .2) / (hit - C + .2)); const sx = camP[0] + (V.x - camP[0]) * .2, sy = camP[1] - 40, sz = camP[2] + (V.z - camP[2]) * .2;
      for (let q = 0; q < 14; q++) { const w = clamp(s - q * .03); P(lerp(sx, V.x, easeI(w)), lerp(sy, V.hgt + 4, easeI(w)), lerp(sz, V.z, easeI(w)), 9 - q * .5, 1 - q / 14); }
      if (s > .05) { const hp = P(lerp(sx, V.x, easeI(s)), lerp(sy, V.hgt + 4, easeI(s)), lerp(sz, V.z, easeI(s)), 1, 0); const [x, y] = toScreen(hp.position.x, hp.position.y, hp.position.z); AT('<span>💬 Vizag 🔥</span>', 'tag', x, y - 50, 1); } }
    if (u > hit) { RING.visible = true; RING.position.set(V.x, V.hgt + .5, V.z); const r = (u - hit) / .6; RING.scale.setScalar(10 + 40 * easeO(r)); RING.material.opacity = clamp(1 - r); burst(V.x, V.hgt, V.z, u - hit, 40, 22, 7, 1.8, 6); if (u < hit + .3) shake(6, u); }
    if (u < C) O('<span>INKA<br><b>39 FLOORS VENAKA</b></span>', 'big', SAFE + 10, u - .2, C - u);
    else O('<span><b>1 COMMENT = +1 FLOOR 💬</b></span>', 'big', SAFE + 20, u - C);
    if (u > 1.4) O('<span>KAKINADA 43 · KADAPA 37 · GUNTUR 34</span>', 'lab', 812, u - 1.4); },
  // 4 · BIG CITIES CALL-OUT: 4 quick tower cuts, then the group under Nellore's shadow
  (u, D) => { night(.55); S.fog.near = 1500; S.fog.far = 4000; const L4 = [[NTR, 'VIJAYAWADA'], [KAD, 'KADAPA'], [KUR, 'KURNOOL'], [TPT, 'TIRUPATI']], seg = .69;
    const j = Math.floor(u / seg);
    if (j < 4) { const [i, nm] = L4[j], T = TW[i], s = (u - j * seg) / seg, [ux0, uz0] = dir(i), fr = Math.hypot(T.x, T.z) < 170 ? -1 : 1, ux = ux0 * fr, uz = uz0 * fr, sd = j % 2 ? 1 : -1, dd = fr < 0 ? lerp(62, 54, s) : lerp(48, 40, s);
      look([T.x + ux * dd + uz * 18 * sd, fr < 0 ? 46 : 3, T.z + uz * dd - ux * 18 * sd], [T.x, T.hgt * .85, T.z], 66, sd * .07);
      if (s < .15) cnv.style.filter += ` blur(${(1 - s / .15) * 6}px)`;
      O(`<span>${nm}<br><b>${T.N}F</b></span>`, 'big', SAFE + 10, s * seg); }
    else { const s = u - 4 * seg, k = ease(s / (D - 4 * seg)); const [p, t] = pairCam(KAD, TPT, 420, 70, 60); look(LV([p[0], 40, p[2]], [p[0] * 1.1, 90, p[2] * 1.1], k), [t[0], lerp(110, 170, k), t[2]], 56);
      [NTR, KAD, KUR, TPT].forEach(i => CNT(i, TW[i].N + 'F', '#fff', 28));
      CNT(NEL, '97F', '#ffd23f', 50, 'NELLORE');
      O('<span>MEERU<br><b>EM AYYARU? 👀</b></span>', 'big', 540, s - .1); }
    grade(.3); },
  // 5 · CITIES GREW: 0.8 s rise into the clouds, then real site clips (Vizag, Chittoor) are cut in at assembly; here only the text overlay (transparent)
  (u, D) => { if (u < .8) { night(0); clouds(true, .8, 0xffe2c0); const k = easeI(u / .8); look([lerp(60, 160, k), lerp(140, 640, k), lerp(220, 520, k)], [0, lerp(60, 400, k), -110], 46); grade(.8);
      if (u > .6) flash((u - .6) / .2 * .8); return; }
    cnv.style.visibility = 'hidden'; document.documentElement.style.background = document.body.style.background = 'transparent';
    if (u < 3.0) O('<span>OORLU KUDA<br><b>PERIGAI 🌳</b></span>', 'big', SAFE + 10, u - .85, 3.0 - u);
    else O('<span><b>+278</b><br>KOTHA ILLU 🏠</span>', 'big', SAFE + 10, u - 3.0); },
  // 6 · RULE: comment -> particle falls -> house rises -> particle shoots to the jilla tower -> gold floor
  (u, D) => { night(.15); const H = HOUSE.position, T = TW[NEL], hb = 3.8, fl = 6.1, land = 8.5; const n = T.N + (u > land ? 1 : 0); setFloors(NEL, n, u > land ? clamp((u - land) / .35) : 1);
    if (u > land) { const pl = floorPlate(NEL, n - 1); if (pl) pl.material.map = (pl.userData.goldMap ||= (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#0e1b3d'; g.font = '800 64px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@mee_id', 512, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })()); }
    HB.scale.set(1, u < hb ? 0.001 : back(clamp((u - hb) / .5)), 1);
    if (u < fl) { const k = ease(u / fl); look([H.x + 40 - 10 * k, lerp(70, 26, k), H.z + 50 - 10 * k], [H.x, 4, H.z], 46);
      if (u < 2.2) { const typed = 'Nellore 🔥'.slice(0, Math.floor(clamp((u - .1) / 1.0) * 10)); O(`<span>💬 <b>@mee_id</b>&nbsp; ${typed}<i style="opacity:${Math.sin(u * 12) > 0 ? 1 : 0}">|</i></span>`, 'cmt', 560, u - .2); }
      if (u > 1.9 && u < hb + .2) { const s = clamp((u - 1.9) / (hb - 1.9)); for (let q = 0; q < 12; q++) { const w = clamp(s - q * .025); P(H.x, lerp(160, 6, easeI(w)), H.z, 7 - q * .45, 1 - q / 12); } }
      if (u > hb) { burst(H.x, 3, H.z, u - hb, 30, 14, 3, 1.5, 4); const [x, y] = toScreen(H.x, 22, H.z); AT('<span>🏠 @mee_id</span>', 'pill', x, y - 40, u - hb); O('<span><b>🏠 MEE PERU THO ILLU</b></span>', 'mid', SAFE + 10, u - hb); }
      else O('<span><b>FOLLOW</b> + OORU PERU<br>COMMENT 💬</span>', 'big', SAFE + 10, u - .2); }
    else { const s = clamp((u - fl) / (land - fl)), e = easeI(s), top = T.hgt; const px = lerp(H.x, T.x, e), py = lerp(12, top - 2, e) + Math.sin(Math.PI * s) * 120, pz = lerp(H.z, T.z, e);
      for (let q = 0; q < 18; q++) { const w = clamp(s - q * .02), ew = easeI(w); P(lerp(H.x, T.x, ew), lerp(12, top - 2, ew) + Math.sin(Math.PI * w) * 120, lerp(H.z, T.z, ew), 9 - q * .4, (1 - q / 18) * (u < land ? 1 : 0)); }
      const [cx, , cz] = front(NEL, 80, 0); const k = ease((u - fl) / 1.6);
      if (u < land) look(LV([H.x + 30, 60, H.z + 40], [px - 50, py + 20, pz + 60], k), [px, py, pz], 54);
      else { const r = u - land; look([cx, top + 6, cz], [T.x, top - 2, T.z], 40 - 4 * ease(r / 1.2)); burst(T.x, top, T.z, r, 40, 18, 11, 1.6, 6); if (r < .25) shake(6, r);
        const pl = floorPlate(NEL, n - 1); if (pl) { const wp = new THREE.Vector3(); pl.getWorldPosition(wp); const [x, y] = toScreen(wp.x, wp.y, wp.z); AT('<span>🏢 @mee_id</span>', 'pill', x - 150, y - 18, r); } }
      O('<span>🏢 + MEE JILLA TOWER LO<br><b>MEE PERU THO FLOOR</b></span>', 'mid', SAFE + 10, u - fl - .2); }
    grade(.5); },
  // 7 · SEARCH: dive straight down into the house
  (u, D) => { night(.15); const H = HOUSE.position, k = easeI(u / D); look([H.x + 4, lerp(260, 30, k), H.z + 8], [H.x, 0, H.z], lerp(40, 60, k)); if (u > D - .3) cnv.style.filter += ' blur(3px)';
    const typed = '@mee_id'.slice(0, Math.floor(clamp(u / .7) * 7)); O(`<span>🔍 ${typed}<i>|</i></span>`, 'search', SAFE, 1); O('<span>MEE ILLU UNDHA?<br><b>(link in bio)</b></span>', 'mid', 640, u - .2); grade(.4); },
  // 8 · GHOST FLOOR CTA: night orbit around Vizag, hook lowers "@MEE PERU?", drop + shockwave + fireworks
  (u, D) => { const V = TW[VIZ], drop = 4.48; TW.forEach(t => { t.gh.visible = false; }); V.gh.visible = u < drop; V.top.position.y = V.hgt + FH; ghostOp(.45 + .3 * Math.abs(Math.sin(u * 5)));
    if (u > drop) { setFloors(VIZ, 59, clamp((u - drop) / .3)); V.gpl.material.color.setRGB(1, 1, .4); }
    const [ux, uz] = dir(VIZ), vx = uz, vz = -ux, a = lerp(-.7, .5, ease(u / D)), cx = -ux * Math.cos(a) + vx * Math.sin(a), cz = -uz * Math.cos(a) + vz * Math.sin(a);
    V.crane.visible = true; hookTo(VIZ, V.hgt + FH + 6 + (u < drop ? 3 * Math.sin(u * 2) : 0));
    const rr = u > drop ? lerp(46, 120, ease((u - drop) / 1.2)) : 46; look([V.x + cx * rr, V.hgt + 24 + (u > drop ? 30 * ease((u - drop) / 1.2) : 0), V.z + cz * rr], [V.x, V.hgt - 6 + (u > drop ? 50 * ease((u - drop) / 1.2) : 0), V.z], 56);
    if (u > drop) { RING.visible = true; RING.position.set(V.x, V.hgt + .5, V.z); const r = (u - drop) / .7; RING.scale.setScalar(10 + 60 * easeO(r)); RING.material.opacity = clamp(1 - r); if (u < drop + .3) shake(8, u);
      flash(u < drop + .25 ? (1 - (u - drop) / .25) * .6 : 0, '#fff3c4');
      const cpos = [V.x + cx * rr, V.hgt + 24 + 30 * ease((u - drop) / 1.2), V.z + cz * rr], tg = [V.x, V.hgt - 6 + 50 * ease((u - drop) / 1.2), V.z];
      let fx = tg[0] - cpos[0], fy = tg[1] - cpos[1], fz = tg[2] - cpos[2]; const fl = Math.hypot(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl; const rx = -fz, rz = fx, rl = Math.hypot(rx, rz);
      [[0, -1, 1], [.2, 1, 2], [.4, 0, 3], [.6, -1.3, 4], [.85, 1.2, 5], [1.05, -.3, 6]].forEach(([dt, sx, sd], q) => { const t2 = u - drop - dt, D0 = 150;
        burst(cpos[0] + fx * D0 + rx / rl * sx * 45, cpos[1] + fy * D0 + 38 + (q % 3) * 14, cpos[2] + fz * D0 + rz / rl * sx * 45, t2, 90, 26, sd * 13, 4.5, 8, q % 2 ? CYAN : GOLD); }); }
    grade();
    O('<span>NELLORE NI AAPALANTE…<br><b>OKKATE DHAARI</b></span>', 'big', 560, u - .1, 2.4 - u);
    if (u > 2.4) { const c = O('<span><b>FOLLOW</b> + MEE JILLA PERU<br>COMMENT 👇</span>', 'chip', SAFE + 20, u - 2.4); if (c) c.style.transform += ` scale(${1 + .05 * Math.sin(u * 8)})`; } },
  // 9 · LOOP: rise past Nellore's top into the clouds, fading to the grey flashback
  (u, D) => { const k = ease(u / D), T = TW[NEL]; clouds(true, .9 * k, 0xc8c8d0); const [cx, , cz] = front(NEL, 60, 0); look([cx, lerp(T.hgt, T.hgt + 170, k), cz], [T.x, T.hgt + lerp(10, 220, k), T.z], 50);
    cnv.style.filter = `grayscale(${.85 * ease((u - .6) / (D - .6))})`; grade();
    const c = O('<span><b>FOLLOW</b> + MEE JILLA PERU<br>COMMENT 👇</span>', 'chip', SAFE + 20, 1, D - .3 - u); },
];
window.shot = (G) => { reset(); let j = B.findIndex((b, q) => G >= b && G < B[q + 1]); if (j < 0) j = SHOTS.length - 1;
  SHOTS[j](G - B[j], B[j + 1] - B[j]); render(); };
window.shotReady = true;
