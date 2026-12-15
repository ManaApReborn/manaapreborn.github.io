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

