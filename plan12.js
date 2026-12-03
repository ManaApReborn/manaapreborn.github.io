// Day 12 town planner. Paste into the live site tab (needs OBS/HIT/corners from t11.js first).
// P12(design) -> { stubs, ext roads, house spots, bad existing houses } in design-local metres (x east, z south)
(() => {
const _inR=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
const _sd=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);};
window.rectsClear=(A,B,g)=>{if(A.some(p=>_inR(p,B))||B.some(p=>_inR(p,A)))return false;for(const p of A)for(let i=0;i<4;i++)if(_sd(p,B[i],B[(i+1)%4])<g)return false;for(const p of B)for(let i=0;i<4;i++)if(_sd(p,A[i],A[(i+1)%4])<g)return false;return true;};
const isLeaf = c => (c.g > c.r * 1.15 && c.g > c.b * 1.15) || (c.g > c.r * 1.05 && c.g > c.b * 1.3) || (c.r >= c.g && c.g >= c.b && c.r > .3 && c.r < .66 && c.r - c.b > .12 && c.r - c.b < .4);
const TRUNK = new Set(['7a5536', '7a4a2a', '8a5a3b', '7a5a3c', '6b4a2b']);
const roadCol = (c, hx) => { if (hx === 'f4f1e4') return true; const mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b), l = (mx + mn) / 2; return l < .42 && (mx - mn) < .09; };
const WALK = c => { const mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b); return mx > .7 && (mx - mn) < .2 && !isLeaf(c); };
// 1 m grid of the loaded town scene, ignoring the meshes our own ext roads added (they are rebuilt)
window.GRID2 = (d, extOld = []) => {
  const T = __map.getLayer('houses3d').implementation.towns[d.slug]; if (!T || !T.sc) return null; const sc = T.sc; sc.updateMatrixWorld(true);
  const PAD = 260, [bx0, bx1, bz0, bz1] = d.box, x0 = Math.floor(bx0) - PAD, z0 = Math.floor(bz0) - PAD, W = Math.ceil(bx1 - bx0) + 2 * PAD, H = Math.ceil(bz1 - bz0) + 2 * PAD;
  const gt = new Uint8Array(W * H), gy = new Float32Array(W * H).fill(-9), gyL = new Float32Array(W * H).fill(-9), gc = new Uint32Array(W * H), hard = new Uint8Array(W * H), tree = new Uint8Array(W * H);
  const M = new sc.matrix.constructor(), v = [0, 0, 0].map(() => new sc.position.constructor());
  const tri = (mw, geo, cb) => { const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) { const j = ix ? ix.getX(i + k) : i + k; v[k].fromBufferAttribute(p, j).applyMatrix4(mw); } cb(v[0], v[1], v[2]); } };
  const fill = (a, b, c, f) => { const mnx = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x) - x0)), mxx = Math.min(W - 1, Math.ceil(Math.max(a.x, b.x, c.x) - x0)),
      mnz = Math.max(0, Math.floor(Math.min(a.z, b.z, c.z) - z0)), mxz = Math.min(H - 1, Math.ceil(Math.max(a.z, b.z, c.z) - z0)); const ar = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
    for (let zi = mnz; zi <= mxz; zi++) for (let xi = mnx; xi <= mxx; xi++) { const px = x0 + xi + .5, pz = z0 + zi + .5; if (Math.abs(ar) < 1e-6) { f(zi * W + xi); continue; }
      const w0 = ((b.x - px) * (c.z - pz) - (c.x - px) * (b.z - pz)) / ar, w1 = ((c.x - px) * (a.z - pz) - (a.x - px) * (c.z - pz)) / ar, w2 = 1 - w0 - w1; if (w0 >= -.05 && w1 >= -.05 && w2 >= -.05) f(zi * W + xi); } };
  const objs = [];
  sc.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || !o.material || !o.material.color || o.userData.ext12) return; o.geometry.computeBoundingBox();
    const hx = o.material.color.getHexString(), col = o.material.color, list = [];
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const e = M.elements; if (e[0] === 0 && e[5] === 0 && e[10] === 0) continue; list.push(M.clone().premultiply(o.matrixWorld)); } else list.push(o.matrixWorld);
    if (!o.isInstancedMesh && (isLeaf(col) || TRUNK.has(hx))) { const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) >= 26 && bb.max.y - bb.min.y >= .6) {
      for (const cp of COMPS(o)) { const isT2 = cp.ext < 20; for (const t of cp.tris) { const [a, b2, c] = t; fill(a, b2, c, k => { if (isT2) tree[k] = 1; else hard[k] = 1; }); } } return; } }
    for (const mw of list) { const b = o.geometry.boundingBox.clone().applyMatrix4(mw);
      if (b.max.y - b.min.y < .6 && b.max.y < 2.5) { const t = roadCol(col, hx) ? 3 : (col.b > col.r * 1.2 && col.b > col.g ? 2 : WALK(col) ? 4 : 1), y = b.max.y + (t === 3 ? 1 : 0);
        const cv = o.material.color.getHex(); tri(mw, o.geometry, (a, bb, c) => fill(a, bb, c, k => { if (y >= gy[k]) { gy[k] = y; gt[k] = t; } if (t !== 3 && b.max.y >= gyL[k]) { gyL[k] = b.max.y; gc[k] = cv; } })); continue; }
      const dx = b.max.x - b.min.x, dz = b.max.z - b.min.z, isT = ((isLeaf(col) || TRUNK.has(hx)) && Math.max(dx, dz) < 26) || (Math.max(dx, dz) <= 6 && b.max.y <= 9);
      if (!isT) objs.push([b.min.x, b.max.x, b.min.z, b.max.z, b.max.y]);
      tri(mw, o.geometry, (a, bb, c) => fill(a, bb, c, k => { if (isT) tree[k] = 1; else hard[k] = 1; })); } });
  // remove the old ext avenues from the road layer (they will be rebuilt, connected)
  for (const [x1, z1, x2, z2, w] of extOld) { const L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
    for (let s = 6; s <= L + 2; s += .5) for (let q = -(w / 2 + 2); q <= w / 2 + 2; q += .5) { const x = x1 + ux * s - uz * q, z = z1 + uz * s + ux * q, xi = Math.floor(x - x0), zi = Math.floor(z - z0);
      if (xi >= 0 && zi >= 0 && xi < W && zi < H) { const k = zi * W + xi; if (gt[k] === 3 || gt[k] === 4) gt[k] = 1; } } }
  const G = { d, x0, z0, W, H, gt, hard, tree, objs, gc, gyL }; G.at = (x, z) => { const xi = Math.floor(x - x0), zi = Math.floor(z - z0); return (xi < 0 || zi < 0 || xi >= W || zi >= H) ? -1 : zi * W + xi; };
  // distance to nearest road cell
  const dr = new Float32Array(W * H).fill(1e9), ri = new Int32Array(W * H).fill(-1), q = [];
  for (let k = 0; k < W * H; k++) if (gt[k] === 3) { dr[k] = 0; ri[k] = k; q.push(k); }
  for (let h = 0; h < q.length; h++) { const k = q[h], x = k % W, z = (k / W) | 0, rx = ri[k] % W, rz = (ri[k] / W) | 0;
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const nx = x + ax, nz = z + az; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n = nz * W + nx;
      const dd = Math.hypot(nx - rx, nz - rz); if (dd < dr[n] - .01 && dd < 60) { dr[n] = dd; ri[n] = ri[k]; q.push(n); } } }
  G.dr = dr; G.ri = ri; window.__G2 = G; return G;
};
// skeleton (Zhang-Suen) of the road mask -> dead-end endpoints on the outside of the network
window.STUBS = (G) => { const { W, H, gt, x0, z0 } = G; const S = new Uint8Array(W * H); for (let k = 0; k < W * H; k++) S[k] = gt[k] === 3 ? 1 : 0;
  // close tiny gaps (dashes, joins)
  const N8 = (k) => { const x = k % W; return [k - W, k - W + 1, k + 1, k + W + 1, k + W, k + W - 1, k - 1, k - W - 1].map((n, i) => ((x === 0 && (i >= 5)) || (x === W - 1 && (i >= 1 && i <= 3))) ? 0 : (S[n] || 0)); };
  let ch = true, it = 0;
  while (ch && it < 60) { ch = false; it++;
    for (const step of [0, 1]) { const del = [];
      for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { const k = z * W + x; if (!S[k]) continue; const p = N8(k), B = p.reduce((a, b) => a + b, 0); if (B < 2 || B > 6) continue;
        let A = 0; for (let i = 0; i < 8; i++) if (!p[i] && p[(i + 1) % 8]) A++; if (A !== 1) continue;
        if (step === 0 ? (p[0] * p[2] * p[4] || p[2] * p[4] * p[6]) : (p[0] * p[2] * p[6] || p[0] * p[4] * p[6])) continue; del.push(k); }
      for (const k of del) S[k] = 0; if (del.length) ch = true; } }
  const ends = [];
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { const k = z * W + x; if (!S[k]) continue; const p = N8(k); if (p.reduce((a, b) => a + b, 0) !== 1) continue;
    // walk back ~14 px to get the direction
    let cur = k, prev = -1, path = [k];
    for (let s = 0; s < 14; s++) { const nb = [cur - W, cur - W + 1, cur + 1, cur + W + 1, cur + W, cur + W - 1, cur - 1, cur - W - 1].filter(n => n !== prev && S[n] && !path.includes(n)); if (!nb.length) break; prev = cur; cur = nb[0]; path.push(cur); }
    if (path.length < 10) continue;
    const ex = x0 + x + .5, ez = z0 + z + .5, bx = x0 + cur % W + .5, bz = z0 + ((cur / W) | 0) + .5, L = Math.hypot(ex - bx, ez - bz); if (L < 5) continue;
    let ux = (ex - bx) / L, uz = (ez - bz) / L;
    // snap to 0/45/90 deg when close (grid cities)
    const a = Math.atan2(uz, ux), sn = Math.round(a / (Math.PI / 4)) * (Math.PI / 4); if (Math.abs(a - sn) < .12) { ux = Math.cos(sn); uz = Math.sin(sn); }
    // road width: perpendicular run of road cells at 4 m back
    let w = 0; for (let q = -12; q <= 12; q += .5) { const kk = G.at(ex - ux * 4 - uz * q, ez - uz * 4 + ux * q); if (kk >= 0 && gt[kk] === 3) w += .5; }
    // dead end on the outside: no road cell ahead within 70 m (±18 m lateral)
    let open = true; for (let s = 4; s <= 70 && open; s += 2) for (let q = -18; q <= 18; q += 3) { const kk = G.at(ex + ux * s - uz * q, ez + uz * s + ux * q); if (kk >= 0 && gt[kk] === 3) { open = false; break; } }
    if (!open) continue; ends.push({ x: +ex.toFixed(1), z: +ez.toFixed(1), ux: +ux.toFixed(3), uz: +uz.toFixed(3), w: Math.max(7, Math.min(14, w)) }); }
  // merge endpoints closer than 14 m (double-line roads)
  const out = []; for (const e of ends) { const m = out.find(o => Math.hypot(o.x - e.x, o.z - e.z) < 14); if (!m) out.push(e); }
  return out; };

// connected components (by shared vertex position) of a merged mesh, in world coords
window.COMPS = (o) => { const p = o.geometry.attributes.position, ix = o.geometry.index, n = p.count, V = o.position.constructor, W = [];
  for (let i = 0; i < n; i++) W.push(new V().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  const par = new Int32Array(n).map((_, i) => i), f = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, u = (a, b) => { a = f(a); b = f(b); if (a !== b) par[a] = b; };
  const key = {}; for (let i = 0; i < n; i++) { const q = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3); if (key[q] !== undefined) u(i, key[q]); else key[q] = i; }
  const m = ix ? ix.count : n, tri = [];
  for (let i = 0; i < m; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2; u(a, b); u(b, c); tri.push([a, b, c]); }
  const C = {}; for (const t of tri) { const r = f(t[0]); (C[r] = C[r] || { tris: [], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }); const c = C[r]; c.tris.push(t.map(i => W[i])); for (const i of t) { c.x0 = Math.min(c.x0, W[i].x); c.x1 = Math.max(c.x1, W[i].x); c.z0 = Math.min(c.z0, W[i].z); c.z1 = Math.max(c.z1, W[i].z); } }
  return Object.values(C).map(c => (c.ext = Math.max(c.x1 - c.x0, c.z1 - c.z0), c)); };
// is a footprint (corners, local metres) free in the town grid? trees are allowed (they get moved)
const footOK = (G, C, roadGap = 1.5) => { const xs = C.map(p => p[0]), zs = C.map(p => p[1]); const [a, b, c] = C;
  const ex = [b[0] - a[0], b[1] - a[1]], ez = [c[0] - b[0], c[1] - b[1]], Lx = Math.hypot(...ex), Lz = Math.hypot(...ez);
  for (let x = Math.floor(Math.min(...xs)) - 3; x <= Math.max(...xs) + 3; x++) for (let z = Math.floor(Math.min(...zs)) - 3; z <= Math.max(...zs) + 3; z++) {
    const px = x + .5 - a[0], pz = z + .5 - a[1], s = (px * ex[0] + pz * ex[1]) / Lx, t = (px * ez[0] + pz * ez[1]) / Lz;
    if (s < -roadGap || s > Lx + roadGap || t < -roadGap || t > Lz + roadGap) continue; const k = G.at(x + .5, z + .5); if (k < 0) return false;
    const inside = s >= 0 && s <= Lx && t >= 0 && t <= Lz; if (G.gt[k] === 3 || G.gt[k] === 2) return false; if (G.hard[k] && s >= -1.5 && s <= Lx + 1.5 && t >= -1.5 && t <= Lz + 1.5) return false; }
  return true; };
window.footOK = footOK;
// extend one stub: returns { ext:[x1,z1,x2,z2,w], spots:[{x,z,y}], cor:[...] }
window.EXTEND = (G, st, O, taken, opt = {}) => { const Lmax = opt.Lmax || 160, sp = 22, off = st.w / 2 + 2 + 6.25 + .75, spots = [];
  let L = 0;
  for (let s = 2; s <= Lmax; s += 2) { const x = st.x + st.ux * s, z = st.z + st.uz * s, y = Math.atan2(st.ux, st.uz); const R = corners(x, z, y, st.w + 3, 2.5);
    if (HIT(O, R).length) break; let bad = false; for (const [px, pz] of R) { const k = G.at(px, pz); if (k < 0 || G.hard[k] || G.gt[k] === 2 || (s > 10 && G.gt[k] === 3)) bad = true; } if (bad) break; L = s; }
  if (L < 20) return null;
  const all = taken.slice(); let last = 0;
  for (let s = 12; s <= L - 6; s += sp) for (const side of [-1, 1]) { const x = st.x + st.ux * s - st.uz * off * side, z = st.z + st.uz * s + st.ux * off * side, yaw = Math.atan2(st.x + st.ux * s - x, st.z + st.uz * s - z);
    const C = corners(x, z, yaw, 12.5, 12.5); if (!all.every(P => rectsClear(C, P, 8))) continue; if (!footOK(G, C)) continue; if (HIT(O, C).length) continue;
    all.push(C); spots.push({ x: +x.toFixed(1), z: +z.toFixed(1), y: +yaw.toFixed(3), s }); last = Math.max(last, s); }
  const end = Math.min(L, Math.max(last + 10, opt.minLen || 0)); if (end < 20) return null;
  const ext = [st.x - st.ux * 2, st.z - st.uz * 2, st.x + st.ux * end, st.z + st.uz * end, st.w].map(v => +(+v).toFixed(1));
  return { ext, spots, len: end }; };
})(); 'P12 ok'
// ---- view: grid + basemap obstacles + houses (non-baked yellow, baked cyan, bad red) + ext + proposals
window.HF = (d, h) => { const [x, z] = LOC(d, h), y = h.y !== undefined ? h.y : (h.r % 4) * Math.PI / 2; return corners(x, z, y, h.dx ? 30 : 12.5, h.dx ? 24 : 12.5); };
window.VIEW = async (name, extra = {}) => { const d = __D.designs.find(x => x.d === name); await GO(name, 16.4, 0, 0, 0, 0);
  const G = GRID2(d, extra.keepExt ? [] : (d.ext || [])); const O = await OBS(d.lat, d.lng, 15); window.__O = O; window.__d = d;
  const hs = NEAR(d, 200), marks = [];
  for (const [a, b, mg, k] of O.lines) marks.push({ p: [a, b], c: /river|canal|stream|drain|ditch/.test(k) ? '#39f' : k === 'rail' || k === 'transit' ? '#f0f' : '#fa0', lw: mg * 2 });
  for (const [P, k] of O.polys) marks.push({ p: P, c: k === 'water' ? '#39f' : '#0f0', lw: 2, close: 1 });
  for (const e of (d.ext || [])) marks.push({ p: [[e[0], e[1]], [e[2], e[3]]], c: '#888', lw: e[4] });
  const bad = [];
  for (const h of hs) { const F = HF(d, h); let st = h.z ? '#0ff' : '#ff0'; if (!h.z) { const ok = footOK(G, F, .5), hit = HIT(O, F); if (!ok || hit.length) { st = '#f00'; bad.push([h.id, h.t, ok ? '' : 'grid', hit.join('+')]); } } marks.push({ p: F, c: st, lw: 2, close: 1 }); }
  for (const m of (extra.marks || [])) marks.push(m);
  SHOWG(G, marks); return { bad, n: hs.length }; };
// ---- coordinate overlay
window.AXES = (G) => { const c = document.getElementById('gcv'), ctx = c.getContext('2d'); ctx.font = '11px sans-serif';
  for (let x = Math.ceil(G.x0 / 50) * 50; x < G.x0 + G.W; x += 50) { ctx.fillStyle = x % 100 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.3)'; ctx.fillRect(x - G.x0, 0, 1, G.H); if (!(x % 100)) { ctx.fillStyle = '#fff'; ctx.fillText(x, x - G.x0 + 2, 12); } }
  for (let z = Math.ceil(G.z0 / 50) * 50; z < G.z0 + G.H; z += 50) { ctx.fillStyle = z % 100 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.3)'; ctx.fillRect(0, z - G.z0, G.W, 1); if (!(z % 100)) { ctx.fillStyle = '#fff'; ctx.fillText(z, 2, z - G.z0 - 2); } } };
const paint = (G, e, val, pad = 0) => { const [x1, z1, x2, z2, w] = e, L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
  for (let s = -pad; s <= L + pad; s += .5) for (let q = -(w / 2 + pad); q <= w / 2 + pad; q += .5) { const k = G.at(x1 + ux * s - uz * q, z1 + uz * s + ux * q); if (k >= 0) G.gt[k] = val; } };
const segRect = (e, pad = 0) => { const [x1, z1, x2, z2, w] = e, L = Math.hypot(x2 - x1, z2 - z1); return corners((x1 + x2) / 2, (z1 + z2) / 2, Math.atan2(x2 - x1, z2 - z1), w + 2 * pad, L + 2 * pad); };
// PLAN(name, streets[[x1,z1,x2,z2,w]], {keep:[ids kept], sp, dropExt, gap})
window.PLAN = async (name, streets, opt = {}) => { const d = __D.designs.find(x => x.d === name);
  if (!opt.noGo) await GO(name, 16.4, 0, 0, 0, 0); const G = GRID2(d, opt.dropExt === false ? [] : (d.ext || [])); const O = window.__O && __O.lat === d.lat ? __O : await OBS(d.lat, d.lng, 15); window.__O = O; window.__d = d;
  const prob = [];
  for (const [i, e] of streets.entries()) { const R = segRect(e, 1.5), h = HIT(O, R); if (h.length) prob.push(['street', i, h.join('+')]);
    const [x1, z1, x2, z2, w] = e, L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L; let hb = 0, wb = 0, startOK = false;
    for (let s = 0; s <= L; s += 1) for (let q = -w / 2 - 1; q <= w / 2 + 1; q += 1) { const k = G.at(x1 + ux * s - uz * q, z1 + uz * s + ux * q); if (k < 0) continue; if (G.hard[k]) hb++; if (G.gt[k] === 2) wb++; if (s < 3 && G.gt[k] === 3) startOK = true; }
    if (hb) prob.push(['hard', i, hb]); if (wb) prob.push(['water', i, wb]); if (!startOK && !opt.free?.includes(i)) prob.push(['start-not-on-road', i]); }
  for (const e of streets) paint(G, e, 3);
  const sd = (p, e) => { const [x1, z1, x2, z2] = e, dx = x2 - x1, dz = z2 - z1, L = dx * dx + dz * dz; let t = ((p[0] - x1) * dx + (p[1] - z1) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - x1 - t * dx, p[1] - z1 - t * dz); };
  const mine = NEAR(d, opt.near || 400).filter(h => !h.z && (!opt.town || h.t === opt.town)), keepIds = new Set(opt.keep || []), all = [], why = {};
  const nudge = {};
  if (!opt.keep) for (const h of mine) { let F = HF(d, h), [cx, cz] = LOC(d, h), k = G.at(cx, cz);
    if (!footOK(G, F, opt.kg ?? .3) && !HIT(O, F).length) { const yy = h.y !== undefined ? h.y : (h.r % 4) * Math.PI / 2; let best = null;
      for (let m = .5; m <= 3.5 && !best; m += .5) for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [.7, -.7], [-.7, .7], [-.7, -.7]]) { const C = corners(cx + ax * m, cz + az * m, yy, h.dx ? 30 : 12.5, h.dx ? 24 : 12.5);
        if (footOK(G, C, opt.kg ?? .3) && !HIT(O, C).length && all.every(P => rectsClear(C, P, 1.5))) { best = [cx + ax * m, cz + az * m, yy, C]; break; } }
      if (best) { F = best[3]; cx = best[0]; cz = best[1]; k = G.at(cx, cz); nudge[h.id] = [+cx.toFixed(1), +cz.toFixed(1), +best[2].toFixed(3)]; } }
    const ok = footOK(G, F, opt.kg ?? .3), hit = HIT(O, F), near = (k >= 0 && G.dr[k] <= 17) || streets.some(e => sd([cx, cz], e) <= e[4] / 2 + (h.dx ? 17 : 10)), ov = all.some(P => !rectsClear(F, P, 1.5)), out = (opt.drop || []).includes(h.id);
    if (ok && !hit.length && near && !ov && !out) { keepIds.add(h.id); all.push(F); } else why[h.id] = [ok ? '' : 'grid', hit.join('+'), near ? '' : 'far', ov ? 'ov' : '', out ? 'drop' : ''].filter(Boolean).join(','); }
  else for (const h of mine) if (keepIds.has(h.id)) all.push(HF(d, h));
  for (const h of NEAR(d, (opt.near || 400) + 60)) if (!h.z && !mine.includes(h)) all.push(HF(d, h));
  const spots = [], sp = opt.sp || 19, gap = opt.gap || 3;
  for (const [i, e] of streets.entries()) { const [x1, z1, x2, z2, w] = e, L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L, off = w / 2 + (opt.off ?? 1.6) + 6.25;
    for (let s = 9; s <= L - 6; s += sp) for (const side of [-1, 1]) { const cx = x1 + ux * s, cz = z1 + uz * s, x = cx - uz * off * side, z = cz + ux * off * side, yaw = Math.atan2(cx - x, cz - z);
      const C = corners(x, z, yaw, 12.5, 12.5); if (!all.every(P => rectsClear(C, P, gap))) continue; if (!footOK(G, C, 1.2)) continue; if (HIT(O, C).length) continue;
      all.push(C); spots.push({ x: +x.toFixed(1), z: +z.toFixed(1), y: +yaw.toFixed(3), st: i, s }); } }
  const c0 = opt.c || [(d.box[0] + d.box[1]) / 2, (d.box[2] + d.box[3]) / 2]; spots.sort((a, b) => Math.hypot(a.x - c0[0], a.z - c0[1]) - Math.hypot(b.x - c0[0], b.z - c0[1]));
  const dxBad = mine.filter(h => h.dx && !keepIds.has(h.id)).map(h => h.id), movers = mine.filter(h => !keepIds.has(h.id) && !h.dx).sort((a, b) => a.id < b.id ? -1 : 1), assign = movers.map((h, i) => [h.id, spots[i] || null]);
  for (const id in nudge) if (!keepIds.has(id)) delete nudge[id];
  window.__P = { d, G, streets, spots, prob, assign, dxBad, why, keep: [...keepIds], nudge };
  const marks = [];
  for (const [a, b, mg, k] of O.lines) marks.push({ p: [a, b], c: /river|canal|stream|drain|ditch/.test(k) ? '#39f' : k === 'rail' || k === 'transit' ? '#f0f' : '#fa0', lw: mg * 2 });
  for (const [P, k] of O.polys) marks.push({ p: P, c: k === 'water' ? '#39f' : '#0f0', lw: 2, close: 1 });
  for (const h of NEAR(d, 400)) marks.push({ p: HF(d, h), c: h.z ? '#0ff' : keepIds.has(h.id) ? '#ff0' : '#f80', lw: 2, close: 1 });
  spots.forEach((s, i) => marks.push({ p: corners(s.x, s.z, s.y, 12.5, 12.5), c: i < movers.length ? '#f0f' : '#a6a', lw: i < movers.length ? 3 : 1, close: 1 }));
  SHOWG(G, marks); AXES(G);
  return { prob, spots: spots.length, keep: keepIds.size, move: movers.length, dxBad, nudge: Object.keys(nudge).length, why }; };
// ---- AUTOFIX: every house compound (lawn #9fd27a, baked or not) must keep >= m metres off road cells
window.LAWNS = (d) => { const sc = __map.getLayer('houses3d').implementation.towns[d.slug].sc; sc.updateMatrixWorld(true); const M = new sc.matrix.constructor(), V = sc.position.constructor, L = [];
  sc.traverse(o => { if (!o.isMesh || !o.visible || !o.material || o.material.color.getHexString() !== '9fd27a') return; o.geometry.computeBoundingBox(); const gb = o.geometry.boundingBox, cnt = o.isInstancedMesh ? o.count : 1;
    for (let i = 0; i < cnt; i++) { let mw = o.matrixWorld; if (o.isInstancedMesh) { o.getMatrixAt(i, M); const e = M.elements; if (!e[0] && !e[5] && !e[10]) continue; mw = M.clone().premultiply(o.matrixWorld); }
      const P = [[gb.min.x, gb.min.z], [gb.max.x, gb.min.z], [gb.max.x, gb.max.z], [gb.min.x, gb.max.z]].map(([x, z]) => { const v = new V(x, gb.max.y, z).applyMatrix4(mw); return [v.x, v.z]; });
      const xs = P.map(p => p[0]), zs = P.map(p => p[1]); if (Math.max(...xs) - Math.min(...xs) > 40) continue; L.push({ P, cx: (Math.min(...xs) + Math.max(...xs)) / 2, cz: (Math.min(...zs) + Math.max(...zs)) / 2, bb: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] }); } });
  return L; };
const cellsIn = (G, P, m, test) => { const [a, b, c] = P, ex = [b[0] - a[0], b[1] - a[1]], ez = [c[0] - b[0], c[1] - b[1]], Lx = Math.hypot(...ex), Lz = Math.hypot(...ez), xs = P.map(p => p[0]), zs = P.map(p => p[1]); let n = 0;
  for (let x = Math.floor(Math.min(...xs) - m - 1); x <= Math.max(...xs) + m + 1; x += .5) for (let z = Math.floor(Math.min(...zs) - m - 1); z <= Math.max(...zs) + m + 1; z += .5) { const px = x - a[0], pz = z - a[1], s = (px * ex[0] + pz * ex[1]) / Lx, t = (px * ez[0] + pz * ez[1]) / Lz;
    if (s < -m || s > Lx + m || t < -m || t > Lz + m) continue; const k = G.at(x, z); if (k >= 0 && test(k)) n++; } return n; };
window.AUTOFIX = async (d, m = 1) => { await GO(d.d, 16.4, 0, 0, 0, 0); const G = GRID2(d, []); const O = await OBS(d.lat, d.lng, 15); const L = LAWNS(d);
  const hs = NEAR(d, 450).filter(h => !h.z), hc = hs.map(h => LOC(d, h)); const res = { mv: [], moves: [], fail: [], n: L.length, bad: 0 };
  L.forEach((l, i) => { if (!cellsIn(G, l.P, m, k => G.gt[k] === 3)) return; res.bad++;
    const own = new Set(); { const [a, b, c] = l.P; cellsIn(G, l.P, 1.5, k => { own.add(k); return false; }); }
    let best = null;
    for (let st = .5; st <= 9 && !best; st += .5) for (let a = 0; a < 16; a++) { const dx = Math.cos(a * Math.PI / 8) * st, dz = Math.sin(a * Math.PI / 8) * st, P = l.P.map(([x, z]) => [x + dx, z + dz]);
      if (cellsIn(G, P, m, k => G.gt[k] === 3 || G.gt[k] === 2 || (G.hard[k] && !own.has(k)))) continue;
      if (HIT(O, P).length) continue; if (L.some((o, j) => j !== i && !rectsClear(P, o.P, 1))) continue; best = [dx, dz]; break; }
    let kk = 1;
    if (!best) { const cx = (l.bb[0] + l.bb[1]) / 2, cz = (l.bb[2] + l.bb[3]) / 2;
      for (let k = .95; k >= .6 && !best; k -= .05) for (let st = 0; st <= 3 && !best; st += .5) for (let a = 0; a < (st ? 16 : 1); a++) { const dx = Math.cos(a * Math.PI / 8) * st, dz = Math.sin(a * Math.PI / 8) * st, P = l.P.map(([x, z]) => [cx + (x - cx) * k + dx, cz + (z - cz) * k + dz]);
        if (cellsIn(G, P, m, q => G.gt[q] === 3 || G.gt[q] === 2 || (G.hard[q] && !own.has(q)))) continue; if (HIT(O, P).length) continue; if (L.some((o, j) => j !== i && !rectsClear(P, o.P, .8))) continue; best = [dx, dz]; kk = +k.toFixed(2); break; } }
    if (!best) { res.fail.push([+l.cx.toFixed(1), +l.cz.toFixed(1)]); return; }
    const j = hc.findIndex(([x, z]) => Math.hypot(x - l.cx, z - l.cz) < 3.5);
    if (j >= 0) { const h = hs[j]; res.moves.push([h.id, +(hc[j][0] + best[0]).toFixed(1), +(hc[j][1] + best[1]).toFixed(1), +(h.y !== undefined ? h.y : (h.r % 4) * Math.PI / 2).toFixed(3)]); }
    else res.mv.push([...l.bb.map((v, q) => +(v + (q % 2 ? .4 : -.4)).toFixed(1)), +best[0].toFixed(1), +best[1].toFixed(1), kk]);
    { const cx = (l.bb[0] + l.bb[1]) / 2, cz = (l.bb[2] + l.bb[3]) / 2; l.P = l.P.map(([x, z]) => [cx + (x - cx) * kk + best[0], cz + (z - cz) * kk + best[1]]); } });
  return res; };

// ---- GRASS: green ground under house blocks that sit on white/bare ground
window.GRASS = async (d, opt = {}) => { await GO(d.d, 16.4, 0, 0, 0, 0); const G = GRID2(d, []); const { W, H, gt, gc, gyL, dr, x0, z0 } = G;
  const isG = c => { const r = (c >> 16) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255; return g > r * 1.08 && g > b * 1.08; };
  const L = LAWNS(d); const hs = NEAR(d, 450).filter(h => !h.z).map(h => LOC(d, h));
  const pts = L.map(l => [l.cx, l.cz]).concat(hs);
  const free = k => gt[k] !== 3 && gt[k] !== 4 && gt[k] !== 2 && dr[k] >= 1.6;
  // regions of free cells (4-connected)
  const reg = new Int32Array(W * H).fill(-1), info = []; let id = 0;
  for (let k0 = 0; k0 < W * H; k0++) { if (reg[k0] >= 0 || !free(k0)) continue; const q = [k0]; reg[k0] = id; let n = 0, green = 0, edge = false;
    for (let h = 0; h < q.length; h++) { const k = q[h], x = k % W, z = (k / W) | 0; n++; if (gc[k] && isG(gc[k])) green++; if (x === 0 || z === 0 || x === W - 1 || z === H - 1) edge = true;
      for (const nk of [k - 1, k + 1, k - W, k + W]) { if (nk < 0 || nk >= W * H || reg[nk] >= 0 || !free(nk)) continue; if ((nk % W === 0 && k % W === W - 1) || (k % W === 0 && nk % W === W - 1)) continue; reg[nk] = id; q.push(nk); } }
    info.push({ n, green, edge, houses: 0 }); id++; }
  for (const [x, z] of pts) { const k = G.at(x, z); if (k >= 0 && reg[k] >= 0) info[reg[k]].houses++; }
  // cells to paint: in an enclosed block with houses -> the whole block; else -> within 11 m of a house
  const near = new Uint8Array(W * H); for (const [x, z] of pts) for (let a = -11; a <= 11; a++) for (let b = -11; b <= 11; b++) { if (a * a + b * b > 121) continue; const k = G.at(x + a, z + b); if (k >= 0) near[k] = 1; }
  const paint = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) { const r = reg[k]; if (r < 0) continue; const I = info[r]; if (!I.houses) continue; if (gc[k] && isG(gc[k])) continue; // already green
    const enclosed = !I.edge && I.n < 40000; if (enclosed || near[k]) paint[k] = 1; }
  // rectangles: row runs merged downwards
  const rects = [], open = new Map();
  for (let z = 0; z < H; z++) { const runs = []; let st = -1; for (let x = 0; x <= W; x++) { const on = x < W && paint[z * W + x]; if (on && st < 0) st = x; if (!on && st >= 0) { runs.push([st, x]); st = -1; } }
    const nextOpen = new Map(); for (const [a, b] of runs) { const key = a + ',' + b; if (open.has(key)) { const r = open.get(key); r[3] = z + 1; nextOpen.set(key, r); open.delete(key); } else { const r = [a, b, z, z + 1]; nextOpen.set(key, r); } }
    for (const r of open.values()) rects.push(r); open.clear(); for (const [k, v] of nextOpen) open.set(k, v); }
  for (const r of open.values()) rects.push(r);
  let wy = 0; for (let k = 0; k < W * H; k++) if (paint[k] && gc[k] && gyL[k] < .22) wy = Math.max(wy, gyL[k]);
  const out = rects.filter(r => (r[1] - r[0]) * (r[3] - r[2]) >= 4).map(([a, b, c, e]) => [x0 + a, x0 + b, z0 + c, z0 + e]);
  const y = +(Math.max(.03, wy + .006)).toFixed(3); window.__GR = { G, paint, out, y }; return { y, rects: out }; };
// ---- VPLACE: n new house spots in a village around (lat,lng) / its existing houses; spiral, >=21 m apart, basemap-clean
window.VPLACE = async (town, n, lat0, lng0) => { const hs = __D.houses.filter(h => h.t === town); let lat = lat0, lng = lng0;
  if (hs.length) { lat = hs.reduce((a, h) => a + h.lat, 0) / hs.length; lng = hs.reduce((a, h) => a + h.lng, 0) / hs.length; }
  const O = await OBS(lat, lng, 15), kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110574; const P = h => [(h.lng - lng) * kx, (lat - h.lat) * ky];
  const near = __D.houses.filter(h => Math.abs(h.lat - lat) < .01 && Math.abs(h.lng - lng) < .01).map(h => corners(...P(h), h.y !== undefined ? h.y : (h.r % 4) * Math.PI / 2, h.dx ? 30 : 12.5, h.dx ? 24 : 12.5));
  const boxes = __D.designs.map(d => { const x = (d.lng - lng) * kx, z = (lat - d.lat) * ky; return [x + d.box[0] - 40, x + d.box[1] + 40, z + d.box[2] - 40, z + d.box[3] + 40]; });
  const out = [];
  for (let r = 0; r <= 420 && out.length < n; r += 7) { const steps = Math.max(1, Math.round(2 * Math.PI * r / 21));
    for (let s = 0; s < steps && out.length < n; s++) { const a = s / steps * 2 * Math.PI + r * .37, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (boxes.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3])) continue;
      const yaw = [0, Math.PI / 2, Math.PI, -Math.PI / 2][(Math.round(a / (Math.PI / 2)) % 4 + 4) % 4];
      const C = corners(x, z, yaw, 12.5, 12.5); if (!near.every(Q => rectsClear(C, Q, 8))) continue; if (HIT(O, C).length) continue;
      near.push(C); out.push([+(lat - z / ky).toFixed(6), +(lng + x / kx).toFixed(6), +yaw.toFixed(3)]); } }
  return out; };
