// Day 13 reel v7 "SORRY… TOWER MEGHALU DAATESINDHI"  window.shot(G) draws global reel time G (s).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const TL = await (await fetch('timeline.json')).json(); const B = TL.B;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const easeO = x => 1 - Math.pow(1 - clamp(x), 3), easeI = x => Math.pow(clamp(x), 3);
const back = x => { x = clamp(x); const c = 1.9, c3 = c + 1; return 1 + c3 * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const LV = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
const first = d => TW.findIndex(t => t.d === d && t.k === 0);
const NEL = TW.map((t, i) => [t, i]).filter(([t]) => t.d === 'Nellore').sort((a, b) => a[0].k - b[0].k).map(([, i]) => i), VIZ = TW.map((t, i) => [t, i]).filter(([t]) => t.d === 'Visakhapatnam').sort((a, b) => a[0].k - b[0].k).map(([, i]) => i);
const NTR = first('NTR'), KAD = first('Kadapa'), TPT = first('Tirupati'), KAK = first('Kakinada'), GUN = first('Guntur');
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
  for (let i = 0; i < 520; i++) { const c = spr(cloudTex, 160 + r() * 220, false); const a = r() * 6.283, rr = Math.sqrt(r()) * 2200; c.position.set(Math.cos(a) * rr, 690 + r() * 90, Math.sin(a) * rr - 150); c.material.opacity = .95; CLOUDS.push(c); } }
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
const HOUSE = new THREE.Group(); S.add(HOUSE); HOUSE.position.set(130, 0, 240);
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


// ---------- Day 13 helpers ----------
const SAFE2 = 150, CAP = 50, SEG = CAP * FH;
const NB = NEL.map(i => ({ x: TW[i].x, z: TW[i].z, ry: TW[i].grp.rotation.y }));
const NC = [NB.reduce((s, b) => s + b.x, 0) / NB.length, NB.reduce((s, b) => s + b.z, 0) / NB.length];
const NRY = NB[0].ry, MEGA_H = (NEL.length - 1) * SEG + 1.2 + TW[NEL.at(-1)].N * FH;
const nUnit = (() => { const L = Math.hypot(NC[0], NC[1]); return [NC[0] / L, NC[1] / L]; })();   // outward from the hall
// s = 0: one stacked mega tower at the cluster centre; s = 1: seven towers on their own plots
const nelState = s => NEL.forEach((i, j) => { const t = TW[i], b = NB[j], st = .07 * (NEL.length - 1 - j), sj = clamp((s - st) / (1 - .07 * (NEL.length - 1))), e = ease(sj);
  t.grp.position.set(lerp(NC[0], b.x, e), lerp(j * SEG, 0, ease(clamp(sj * 1.15))) + Math.sin(Math.PI * sj) * 26 * (j > 0), lerp(NC[1], b.z, e)); t.grp.rotation.y = lerp(NRY, b.ry, e);
  const apart = sj > .55; t.top.visible = j === NEL.length - 1 || apart; t.base.forEach(m => m.visible = j === 0 || apart); if (!apart && j < NEL.length - 1) t.crane.visible = false; });
const reset13 = () => { reset(); bank(false); S.fog.near = 900; S.fog.far = 5200; night(0); nelState(1); NEL.forEach(i => { TW[i].top.visible = true; TW[i].base.forEach(m => m.visible = true); });
  PLANE.visible = false; cnv.style.filter = 'contrast(1.06) saturate(1.14)'; if (typeof golden === 'function') golden(false); };
// low-poly airliner
const PLANE = new THREE.Group(); S.add(PLANE); PLANE.visible = false;
{ // detailed airliner: nose +x, wings along z, up +y (fuselage 40 m)
  const M = (c, r = .35, m = .25) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const wm = M(0xf4f6fa, .28, .3), bm = M(0x123f8f, .35, .2), gold = M(0xf2b632, .3, .5), gm = M(0xb9c1cf, .3, .7), dk = new THREE.MeshBasicMaterial({ color: 0x0d1626 }), glass = M(0x1a2a44, .1, .6);
  const P2 = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; PLANE.add(o); return o; };
  // fuselage: lathe profile, round nose, tapering tail cone swept up
  const R0 = 2.0, pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, x = -20 + 40 * t; let r;
    if (x > 13) { const q = (x - 13) / 7; r = R0 * Math.sqrt(Math.max(0, 1 - q * q * q)); }
    else if (x < -9) { const q = (-9 - x) / 11; r = R0 * (1 - .82 * Math.pow(q, 1.3)); }
    else r = R0; pts.push(new THREE.Vector2(Math.max(r, .02), x)); }
  const fg = new THREE.LatheGeometry(pts, 32); fg.rotateZ(-Math.PI / 2);
  { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < -9) p.setY(i, p.getY(i) + Math.pow((-9 - x) / 11, 1.6) * 1.5); } fg.computeVertexNormals(); }
  P2(fg, wm);
  // belly livery + gold cheat line
  const strip = (y, h, m, x0 = -14, x1 = 12) => { for (const z of [-1, 1]) { const g = new THREE.PlaneGeometry(x1 - x0, h); const o = P2(g, m, (x0 + x1) / 2, y, z * (R0 * Math.sqrt(1 - (y / R0) ** 2) + .03)); o.rotation.y = z > 0 ? 0 : Math.PI; } };
  strip(-.95, .7, bm); strip(-.35, .18, gold);
  // cabin windows + cockpit glass
  for (let k = -12; k <= 9; k++) if (k !== -3 && k !== 4) strip(.55, .32, dk, k * .82 - .18, k * .82 + .18);
  for (const z of [-1, 1]) { const g = new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2); const o = P2(g, glass, 15.6, .9, z * .75); o.scale.set(1.3, .32, .55); }
  // swept, tapered wing (extruded planform), with winglets
  const wing = (span, root, tip, sweep, th, m) => { const s = new THREE.Shape(); s.moveTo(root / 2, 0); s.lineTo(root / 2 - sweep, span); s.lineTo(root / 2 - sweep - tip, span); s.lineTo(-root / 2, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: th * .3, bevelSize: th * .5, bevelSegments: 2 }); g.translate(0, 0, -th / 2); g.rotateX(Math.PI / 2); return g; };
  for (const z of [-1, 1]) {
    const g = wing(17, 8, 2.2, 7.5, .35, wm); if (z < 0) g.scale(1, 1, -1); const w = P2(g, wm, 1.5, -1.1, z * 1.6); w.rotation.x = z * -.06;
    const wl = new THREE.BoxGeometry(1.8, 2.4, .18); wl.translate(0, 1.1, 0); const o = P2(wl, bm, 1.5 - 3.5 - 1.1, -1.1 + 17 * .06 + .05, z * 18.55); o.rotation.z = .35; o.rotation.x = z * -.25;
    // engine: nacelle lathe + dark intake + pylon
    const np = []; for (let i = 0; i <= 12; i++) { const t = i / 12; np.push(new THREE.Vector2(1.05 * (1 - .35 * Math.pow(t, 2)) * (t < .08 ? .85 + t * 1.9 : 1), 5 * t)); }
    const ng = new THREE.LatheGeometry(np, 20); ng.rotateZ(-Math.PI / 2); ng.translate(2.5, 0, 0); P2(ng, gm, 1.2, -2.5, z * 6.2);
    const ig = new THREE.CircleGeometry(.85, 20); ig.rotateY(Math.PI / 2); P2(ig, dk, 3.72, -2.5, z * 6.2);
    P2(new THREE.CircleGeometry(.5, 16).rotateY(Math.PI / 2), gold, 3.74, -2.5, z * 6.2);
    P2(new THREE.BoxGeometry(3.2, 1.2, .3), gm, .6, -1.7, z * 6.2);
    // tailplane
    const tg = wing(6.5, 3.6, 1.2, 3.2, .2, wm); if (z < 0) tg.scale(1, 1, -1); P2(tg, wm, -16.8, 1.2, z * .4);
    // nav lights
    P2(new THREE.SphereGeometry(.28, 8, 6), new THREE.MeshBasicMaterial({ color: z > 0 ? 0x22ff66 : 0xff2a2a }), 1.5 - 3.5 - 1.1, -1.1 + 17 * .06, z * 18.75);
  }
  // swept vertical fin with blue livery + gold flash
  { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-5.6, 7.8); s.lineTo(-8.2, 7.8); s.lineTo(-8.4, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelThickness: .1, bevelSize: .15, bevelSegments: 2 }); g.translate(0, 0, -.15); P2(g, bm, -11.4, 1.5, 0);
    const s2 = new THREE.Shape(); s2.moveTo(-2.4, 2.6); s2.lineTo(-5.4, 6.8); s2.lineTo(-6.4, 6.8); s2.lineTo(-3.4, 2.6); s2.closePath();
    const g2 = new THREE.ShapeGeometry(s2), gd = gold.clone(); gd.side = THREE.DoubleSide; for (const z of [-1, 1]) P2(g2, gd, -11.4, 1.5, z * .33);
    P2(new THREE.SphereGeometry(.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), -19.9, .9, 0); } }
const WHITE = glowTex('rgba(255,255,255,1)', 'rgba(235,242,255,.45)');
// golden-hour look for the hook + plane: own sky dome around the camera, low sun behind the tower, warm clouds, teal-orange grade
const SUND = (() => { const [ox, oz] = nUnit, v = new THREE.Vector3(ox - .24 * oz, .36, oz + .24 * ox); return v.normalize(); })();
const GSKY = (() => { const g = new THREE.SphereGeometry(2400, 64, 40), p = g.attributes.position, col = [], c = new THREE.Color(), v = new THREE.Vector3();
  const st = [[-1, '#f4b48a'], [-.02, '#ffb070'], [.03, '#ff9858'], [.1, '#f59a78'], [.22, '#e3a08e'], [.42, '#7593cc'], [1, '#18275a']].map(([y, hx]) => [y, new THREE.Color(hx)]);
  const glow = new THREE.Color('#ffd08a'), wide = new THREE.Color('#ff8a48');
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const y = v.y; let k = 0; while (k < st.length - 2 && y > st[k + 1][0]) k++; const [y0, c0] = st[k], [y1, c1] = st[k + 1];
    c.copy(c0).lerp(c1, clamp((y - y0) / (y1 - y0))); const d = Math.max(0, v.dot(SUND)); c.lerp(wide, .45 * Math.pow(d, 3)); c.lerp(glow, .85 * Math.pow(d, 24)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })); m.renderOrder = -10; m.visible = false; S.add(m); return m; })();
const SUNDISK = spr(GOLD, 300);
const WISP = []; for (let j = 0; j < 9; j++) { const c = spr(cloudTex, 60, false); c.material.color.set(0xffd9c0); WISP.push(c); }
const G0 = { sc: __sun.color.clone(), si: __sun.intensity, sp: __sun.position.clone(), hc: __HEMI.color.clone(), hg: __HEMI.groundColor.clone(), hi: __HEMI.intensity, ex: __R.toneMappingExposure, fog: S.fog.color.clone() };
const golden = on => { GSKY.visible = on; SKY.visible = !on; SUNDISK.visible = on;
  if (on) { const c = __cam.position; GSKY.position.copy(c); SUNDISK.position.set(c.x + SUND.x * 2000, c.y + SUND.y * 2000, c.z + SUND.z * 2000); SUNDISK.material.opacity = .95;
    __sun.color.set(0xff9a52); __sun.intensity = 3.4; __sun.position.copy(__sun.target.position).addScaledVector(SUND, 1500);
    __HEMI.color.set(0xffc49a); __HEMI.groundColor.set(0x5a4668); __HEMI.intensity = .95; __R.toneMappingExposure = G0.ex * 1.04; S.fog.color.set(0xf2b892);
    BANK.forEach(b => b.material.color.set(0xffe2cc));
    cnv.style.filter = 'contrast(1.18) saturate(1.22) brightness(1.03)';
    const [x, y] = toScreen(SUNDISK.position.x, SUNDISK.position.y, SUNDISK.position.z), d = OV('', 'flash', 0);
    d.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(255,214,150,.42), rgba(255,150,80,.12) 26%, rgba(0,0,0,0) 62%)`; d.style.opacity = 1; d.style.mixBlendMode = 'screen';
    const t = OV('', 'flash', 0); t.style.background = 'linear-gradient(180deg,rgba(20,40,90,.22),rgba(0,0,0,0) 38%,rgba(255,140,60,.08) 75%,rgba(30,25,50,.22))'; t.style.opacity = 1; t.style.mixBlendMode = 'multiply'; }
  else { WISP.forEach(w => w.visible = false); __sun.color.copy(G0.sc); __sun.intensity = G0.si; __sun.position.copy(G0.sp); __HEMI.color.copy(G0.hc); __HEMI.groundColor.copy(G0.hg); __HEMI.intensity = G0.hi; __R.toneMappingExposure = G0.ex; BANK.forEach(b => b.material.color.set(0xffffff)); } };
const megaTop = () => [NC[0], MEGA_H, NC[1]];
// a cloud bank that the mega tower pierces (hook + plane shots)
const BANK = []; { const r = rnd(77); for (let i = 0; i < 260; i++) { const a = r() * 6.283, rr = 30 + Math.pow(r(), .6) * 1100; const c = spr(cloudTex, 70 + r() * 90, false); c.position.set(NC[0] + Math.cos(a) * rr, 1040 + r() * 50, NC[1] + Math.sin(a) * rr); c.material.opacity = .96; BANK.push(c); } }
const bank = on => BANK.forEach(c => c.visible = on);
const B13 = TL.B;
const sweat = (x, y, a) => AT('<span style="font-size:34px">💦</span>', '', x, y, a);

const SHOTS = [
  // 0 · HOOK (0–3.2): above a sea of clouds, one super-tall tower pierces them; "308 FLOORS?!" from frame 0
  (u, D) => { nelState(0); bank(true); S.fog.near = 2500; S.fog.far = 9000; const k = ease(u / D);
    const [ox, oz] = nUnit, cp = [NC[0] - ox * lerp(95, 78, k) + oz * lerp(38, 30, k), lerp(1100, 1112, k), NC[1] - oz * lerp(95, 78, k) - ox * lerp(38, 30, k)];
    look(cp, [NC[0], lerp(1215, 1232, k), NC[1]], lerp(64, 61, k), lerp(.03, .012, k));
    golden(true);
    FLARE.visible = true; FLARE.position.copy(SUNDISK.position).lerp(new THREE.Vector3(...cp), .35); FLARE.scale.setScalar(160); FLARE.material.opacity = .35;
    { const fx = NC[0] - cp[0], fz = NC[1] - cp[2], fl = Math.hypot(fx, fz), ux = fx / fl, uz = fz / fl, vx = -uz, vz = ux;
      WISP.forEach((w, j) => { const r = rnd(j + 41), f = 130 + r() * 110, sd = (j % 2 ? 1 : -1) * (55 + r() * 70) + (u * (14 + r() * 10)) * (j % 2 ? 1 : -1), yy = cp[1] - 22 + r() * 12;
        w.visible = true; w.position.set(cp[0] + ux * f + vx * sd, yy, cp[2] + uz * f + vz * sd); w.scale.setScalar(35 + r() * 35); w.material.opacity = .18 + r() * .12; }); }
    grade(.7);
    O('<span style="font-size:36px"><b>308 FLOORS?!</b> 😱</span>', 'big', 470, u + .3);
    if (u > 1.2) O('<span>SORRY 🙏<br>TOO MANY COMMENTS</span>', 'mid', 560, u - 1.2); },
  // 1 · PLANE (3.2–6.57): camera tracks a detailed airliner heading for the tower; it rolls knife-edge at the last moment and slips past
  (u, D) => { nelState(0); bank(true); S.fog.far = 9000; PLANE.visible = true; golden(true);
    const [ox, oz] = nUnit, sx = -oz, sz = ox;
    const path = t => { const al = lerp(300, -230, t), sw = Math.exp(-Math.pow(al / 70, 2)), off = 38 * Math.exp(-Math.pow(Math.max(0, al) / 90, 2)) * (al < 0 ? Math.exp(-Math.pow(al / 140, 2)) : 1);
      return [NC[0] + sx * al - ox * off, 1196 + 6 * Math.sin(t * 4) - 10 * sw, NC[1] + sz * al - oz * off, sw]; };
    const tt = clamp(u / D * 1.02), [px, py, pz, sw] = path(tt), [qx, , qz] = path(clamp(tt + .004));
    const hx = qx - px, hz = qz - pz, hl = Math.hypot(hx, hz) || 1, nx = -hz / hl, nz = hx / hl;
    const roll = -1.45 * Math.exp(-Math.pow((tt - .565) / .11, 2)) + .12 * Math.sin(tt * 6);
    PLANE.position.set(px, py, pz); PLANE.rotation.set(0, Math.atan2(-hz, hx), 0); PLANE.rotateX(roll); PLANE.rotateZ(-.04); PLANE.scale.setScalar(1.5);
    // camera: low 3/4 front, tracking the jet and easing onto the tower as it slips by
    const k = ease(tt), cx = NC[0] - ox * 150 + sx * lerp(150, -40, k), cz = NC[1] - oz * 150 + sz * lerp(150, -40, k);
    const tw = clamp((tt - .3) / .5), tx = lerp(px, NC[0], .35 * tw), tz = lerp(pz, NC[1], .35 * tw);
    look([cx, 1186 + 10 * k, cz], [tx, py + 4, tz], 50); clearOV(); golden(true);
    // wingtip vortices + engine contrails
    for (const e of [-1, 1]) for (const [zt, n, op] of [[27.5, 46, .5], [9.3, 30, .32]]) {
      const wy = -zt * e * Math.sin(roll), wz = zt * e * Math.cos(roll);
      for (let q = 1; q < n; q++) { const r = rnd(q * 13 + e * 5 + zt), back = 14 + q * 2.6; const [bx, by, bz] = path(clamp(tt - back / 530));
        P(bx + nx * wz + (r() - .5) * q * .05, by + wy - 2 + (r() - .5) * q * .05, bz + nz * wz + (r() - .5) * q * .05, 1.1 + q * .09, op * (1 - q / n), WHITE); } }
    if (sw > .3) { const [x, y] = toScreen(px, py + 16, pz); sweat(x + 60, y - 50, (sw - .3) * 3); }
    grade(.4);
    O('<span>VIMANALAKI<br><b>DHAARI LEDHU</b> ✈️😂</span>', 'big', SAFE2 + 10, u - .1); },
  // 2 · MEME (6.57–9.40): filled at assembly with the user's clip at its original speed
  (u, D) => { cnv.style.visibility = 'hidden'; document.documentElement.style.background = document.body.style.background = '#000'; },
  // 3 · AMARAVATI (9.40–11.40): drop through the clouds into a wide golden view of the capital
  (u, D) => { nelState(0); const k = ease(u / D); clouds(true, .95 * (1 - k * .6), 0xfff2e0); S.fog.far = 7000;
    look([lerp(-80, -40, k), lerp(820, 330, k), lerp(760, 470, k)], [0, lerp(420, 70, k), lerp(-120, -110, k)], lerp(60, 52, k));
    grade(.7);
    O('<span>🏛️ DAY 13 · MANA CAPITAL AMARAVATI</span>', 'lab', SAFE2 - 6, u - .1);
    O('<span>JOKE KAADU…</span>', 'big', SAFE2 + 40, u - .3, 1.3 - u);
    O('<span>IDHI MANA<br><b>AMARAVATI</b> 💪</span>', 'big', SAFE2 + 40, u - 1.35); },
  // 4 · NELLORE (11.40–15.95): the counter shows 308, on "andhuke" the mega tower splits into 7 towers
  (u, D) => { const sp = 2.7, sd = 1.15, s = clamp((u - sp) / sd); nelState(easeO(s));
    const [ox, oz] = nUnit, k1 = ease(u / sp), k2 = ease((u - sp) / (D - sp));
    const far = [NC[0] - ox * 170 + oz * 30, lerp(15, 260, k1), NC[1] - oz * 170 - ox * 30], hero = [NC[0] - ox * 470 + oz * 40, 70, NC[1] - oz * 470 - ox * 40], kt = ease(clamp((u - sp) / .75));
    look(u < sp ? far : LV(far, hero, k2), u < sp ? [NC[0], lerp(380, 900, k1), NC[1]] : LV([NC[0], 900, NC[1]], [NC[0], 150, NC[1]], kt), u < sp ? 64 : lerp(64, 58, k2));
    if (s > 0 && s < 1) NEL.forEach((i, j) => { const t = TW[i]; P(t.grp.position.x, t.grp.position.y + 2, t.grp.position.z, 14 * (1 - s), .5 * (1 - s)); });
    if (s >= 1) NEL.forEach((i, j) => { const t = TW[i], r = u - sp - sd - j * .05; if (r > 0 && r < .7) { RING.visible = true; burst(t.x, 2, t.z, r, 18, 14, 5 + j, 1.6, 3); } });
    grade(.6);
    if (u < sp) { const n = Math.round(lerp(96, 308, easeO(clamp(u / 1.8)))); O(`<span>NELLORE<br><b style="font-size:36px">${n} FLOORS 😱</b></span>`, 'big', SAFE2 + 6, u - .05); }
    else { O('<span>ANDHUKE…</span>', 'mid', SAFE2 + 6, u - sp, sp + .9 - u);
      if (u > sp + .9) { O('<span>NELLORE 🥇 <b>308F</b><br><b style="font-size:34px">7 TOWERS 🏙️</b></span>', 'big', SAFE2 + 6, u - sp - .9); } } },
  // 5 · REAL NAMES: wide over the arc with the top-3 chips, then an elevator ride up Vijayawada's tower past real name plates, stopping on one
  (u, D) => { const e0 = 2.45;
    if (u < e0) { const k = ease(u / e0); look([lerp(-70, -30, k), lerp(150, 210, k), lerp(340, 300, k)], [0, 130, -250], 58); grade(.4);
      O('<span style="font-size:24px">NELLORE 🥇 <b>308F</b> · 7 TOWERS</span>', 'mid', SAFE2 + 6, u - .15)
      O('<span style="font-size:24px">VIZAG 🥈 <b>151F</b> · 4 TOWERS</span>', 'mid', SAFE2 + 52, u - .85);
      O('<span style="font-size:24px">VIJAYAWADA <b>52F</b> · 2 TOWERS</span>', 'mid', SAFE2 + 98, u - 1.55); }
    else { const i = NTR, T = TW[i], kf = Math.max(3, Math.floor(T.N * .72)), pl = floorPlate(i, kf), wp = new THREE.Vector3(); if (pl) pl.getWorldPosition(wp); else wp.set(T.x, T.hgt * .7, T.z);
      const r = u - e0, s = clamp(r / 3.2), y = lerp(6, wp.y, 1 - Math.pow(1 - s, 3)), [cx, , cz] = front(i, 62, 0), [dx, dz] = dir(i), sx = -dz, sz = dx;
      look([cx + sx * 14, y + 2, cz + sz * 14], [T.x, y, T.z], 40);
      const sp = 1 - s; if (sp > .35) cnv.style.filter += ` blur(${(sp - .35) * 3}px)`;
      grade(.3);
      if (s >= 1 && pl) { const q = r - 3.2; const [x, yy] = toScreen(wp.x, wp.y, wp.z); for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283 + q * 2; P(wp.x + Math.cos(a) * 2 * sx * 4, wp.y + Math.sin(a) * 1.2, wp.z + Math.cos(a) * 2 * sz * 4, 1.4, .7 * clamp(q / .3)); } }
      if (pl) pl.scale.setScalar(s >= 1 ? 1 + .14 * back(clamp((r - 3.2) / .35)) : 1);
      if (r < 1.75) O('<span>BOMMA TOWERS<br><b>KAADU</b> ❌</span>', 'big', SAFE2 + 10, r - .05, 1.75 - r);
      else O('<span style="font-size:28px">PRATHI FLOOR =<br><b>OKA FOLLOWER PERU</b> ❤️</span>', 'big', SAFE2 + 10, r - 1.8); } },
  // 6 · RULE (21.60–26.20): comment -> house rises ("mee illu") -> particle -> floor on Nellore's newest tower ("mee floor")
  (u, D) => { night(.1); const H = HOUSE.position, ti = NEL.at(-1), T = TW[ti], hb = 2.85, fl = 3.0, land = 3.72; const n = T.N + (u > land ? 1 : 0); setFloors(ti, n, u > land ? clamp((u - land) / .3) : 1);
    if (u > land) { const pl = floorPlate(ti, n - 1); if (pl) pl.material.map = (pl.userData.goldMap ||= (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#0e1b3d'; g.font = '800 64px Poppins'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@mee_id', 512, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })()); }
    HB.scale.set(1, u < hb ? 0.001 : back(clamp((u - hb) / .4)), 1);
    if (u < fl) { const k = ease(u / fl); look([H.x + 40 - 10 * k, lerp(60, 26, k), H.z + 50 - 10 * k], [H.x, 4, H.z], 46);
      if (u < 2.0) { const typed = 'Nellore 🔥'.slice(0, Math.floor(clamp((u - .1) / 1.0) * 10)); O(`<span>💬 <b>@mee_id</b>&nbsp; ${typed}<i style="opacity:${Math.sin(u * 12) > 0 ? 1 : 0}">|</i></span>`, 'cmt', 560, u - .1); }
      if (u > 1.9 && u < hb + .2) { const s = clamp((u - 1.9) / (hb - 1.9)); for (let q = 0; q < 12; q++) { const w = clamp(s - q * .025); P(H.x, lerp(160, 6, easeI(w)), H.z, 7 - q * .45, 1 - q / 12); } }
      if (u > hb) { burst(H.x, 3, H.z, u - hb, 30, 14, 3, 1.5, 4); const [x, y] = toScreen(H.x, 22, H.z); AT('<span>🏠 @mee_id</span>', 'pill', x, y - 40, u - hb); O('<span><b>🏠 MEE ILLU</b></span>', 'big', SAFE2 + 10, u - hb); }
      else O('<span><b>FOLLOW</b> + OORU PERU<br>COMMENT 💬</span>', 'big', SAFE2 + 10, u - .1); }
    else { const s = clamp((u - fl) / (land - fl)), e = easeI(s), top = T.hgt; const px = lerp(H.x, T.x, e), py = lerp(12, top - 2, e) + Math.sin(Math.PI * s) * 90, pz = lerp(H.z, T.z, e);
      for (let q = 0; q < 18; q++) { const w = clamp(s - q * .02), ew = easeI(w); P(lerp(H.x, T.x, ew), lerp(12, top - 2, ew) + Math.sin(Math.PI * w) * 90, lerp(H.z, T.z, ew), 9 - q * .4, (1 - q / 18) * (u < land ? 1 : 0)); }
      const [cx, , cz] = front(ti, 70, 0); const k = ease((u - fl) / .7);
      if (u < land) look(LV([H.x + 30, 60, H.z + 40], [px - 50, py + 20, pz + 60], k), [px, py, pz], 54);
      else { const r = u - land; look([cx, top + 6, cz], [T.x, top - 2, T.z], 40 - 4 * ease(r / 1.2)); burst(T.x, top, T.z, r, 40, 18, 11, 1.6, 6);
        const pl = floorPlate(ti, n - 1); if (pl) { const wp = new THREE.Vector3(); pl.getWorldPosition(wp); const [x, y] = toScreen(wp.x, wp.y, wp.z); AT('<span>🏢 @mee_id</span>', 'pill', x - 150, y - 18, r); } }
      O('<span><b>🏢 MEE FLOOR</b></span>', 'big', SAFE2 + 10, u - land + .1); }
    grade(.5); },
  // 7 · PAUSE-NAME (26.20–30.70): a gold light runs round the Peru Ring, the drone dives and slows over one slice
  (u, D) => { night(0); const R0 = RP.Rout, b = RP.B.find(x => x.d === 'Nellore'), ac = b.ac, ux = Math.cos(ac), uz = Math.sin(ac);
    const k1 = ease(u / 2.0), k2 = ease((u - 1.6) / 1.5), k3 = clamp((u - 3.0) / 1.5);
    const top = [ux * 40, 330, uz * 40 + 60], mid = [ux * (R0 + 45), 70, uz * (R0 + 45)], slow = [ux * lerp(R0 - 2, R0 - 10, k3), lerp(24, 22, k3), uz * lerp(R0 - 2, R0 - 10, k3)];
    const tgt0 = [0, 0, 0], tgt1 = [ux * (R0 - 40), 0, uz * (R0 - 40)], tgt2 = [ux * lerp(R0 - 30, R0 - 38, k3), 0, uz * lerp(R0 - 30, R0 - 38, k3)];
    if (u < 1.6) look(LV([0, 380, 120], top, k1), tgt0, 52);
    else if (u < 3.0) look(LV(top, mid, k2), LV(tgt0, tgt1, k2), lerp(52, 46, k2));
    else look(LV(mid, slow, ease(clamp((u - 3.0) / .6))), LV(tgt1, tgt2, ease(clamp((u - 3.0) / .6))), 46);
    const wave = (u * 1.3) % 1; for (let q = 0; q < 40; q++) { const a = (wave - q * .004) * 6.283, rr = 88 + (q % 4) * 20; P(Math.cos(a) * rr, 1.5, Math.sin(a) * rr, 6 - q * .1, (1 - q / 40) * (u < 3 ? .9 : 0)); }
    grade(.3);
    O('<span>AMARAVATI LO<br><b>2,000+ PERLU</b></span>', 'big', SAFE2 + 6, u - .1, 3.0 - u);
    if (u > 2.55) O('<span>MEE PERU UNDHA? 👀</span>', 'big', SAFE2 + 6, u - 2.55);
    if (u > 3.4) { const c = Math.max(1, 3 - Math.floor((u - 3.4) / .4)); O(`<span>⏸️ PAUSE CHESI VETHAKANDI · ${c}</span>`, 'chip', 680, u - 3.4); } },
  // 8 · CTA + LOOP (30.70–34.15): ghost floor "@MEE PERU?" on Nellore's newest tower, then rise into the clouds
  (u, D) => { const ti = NEL.at(-1), T = TW[ti]; T.gh.visible = true; ghostOp(.45 + .3 * Math.abs(Math.sin(u * 5))); T.crane.visible = true; hookTo(ti, T.hgt + FH + 6 + 2 * Math.sin(u * 2));
    const [ox, oz] = nUnit, a = lerp(-.5, .4, ease(u / D)), cx = -ox * Math.cos(a) - oz * Math.sin(a), cz = -oz * Math.cos(a) + ox * Math.sin(a), k = ease((u - 1.9) / (D - 1.9));
    look([T.x + cx * lerp(55, 120, k), T.hgt + 20 + 700 * easeI(clamp((u - 1.9) / (D - 1.9))), T.z + cz * lerp(55, 120, k)], [T.x, T.hgt + 800 * easeI(clamp((u - 2.0) / (D - 2.0))), T.z], lerp(56, 60, k));
    if (u > 1.9) { clouds(true, .95, 0xffffff); bank(true); }
    grade(.4);
    const c = O('<span><b>FOLLOW</b> + MEE OORU PERU<br>COMMENT 👇</span>', 'chip', SAFE2 + 20, u - .1); if (c) c.style.transform += ` scale(${1 + .05 * Math.sin(u * 8)})`;
    if (u < 2.2) { const [x, y] = toScreen(T.x, T.hgt + FH + 1, T.z); AT('<span>@MEE PERU?</span>', 'tag', x, y - 70, u - .2); } },
];
window.shot = (G) => { reset13(); let j = B13.findIndex((b, q) => G >= b && G < B13[q + 1]); if (j < 0) j = SHOTS.length - 1;
  SHOTS[j](G - B13[j], B13[j + 1] - B13[j]); render(); };
window.shotReady = true;
