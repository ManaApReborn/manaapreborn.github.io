// Day 14 strict ground check (dev only; needs boot14.js). CELLS(d) builds a per-metre map of what a house may stand on:
// ok = green grass (top flat is green) or no ground mesh at all (plain land); never road (incl. planned streets + kerb),
// walk/plaza/sand/paving, water, or any object bigger than 6 m (buildings, monuments, baked houses), with margins.
window.GREEN = c => { const r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255; return g > r * 1.08 && g > b * 1.08; };
window.CELLS = (d) => { const G = GRID2(d, []), { W, H } = G;
  for (const [x1, z1, x2, z2, w] of (d.ext || [])) { const L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
    for (let s = -w / 2; s <= L + w / 2; s += .5) for (let q = -w / 2 - 1.5; q <= w / 2 + 1.5; q += .5) { const k = G.at(x1 + ux * s - uz * q, z1 + uz * s + ux * q); if (k >= 0) G.gt[k] = 3; } }
  // blob sizes of hard + tree cells: small blobs (lamps, benches, trees <= 6 m) may sit under a house (cutObjs hides them)
  const blk = new Uint8Array(W * H), lab = new Int32Array(W * H).fill(-1);
  for (let k = 0; k < W * H; k++) if ((G.hard[k] || G.tree[k]) && lab[k] < 0) { const st = [k], cells = []; lab[k] = 1; let a = 1e9, b = -1e9, c = 1e9, e = -1e9;
    while (st.length) { const j = st.pop(); cells.push(j); const x = j % W, z = (j / W) | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); e = Math.max(e, z);
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const m = nz * W + nx; if ((G.hard[m] || G.tree[m]) && lab[m] < 0) { lab[m] = 1; st.push(m); } } }
    if (b - a > 6 || e - c > 6) for (const j of cells) blk[j] = 1; }
  const bad = new Uint8Array(W * H);   // 1 = may not be under a house
  for (let k = 0; k < W * H; k++) { const t = G.gt[k]; if (t === 3 || t === 2 || t === 4 || blk[k]) bad[k] = 1; else if (t === 1 && !GREEN(G.gc[k])) bad[k] = 1; }
  // margins: 2 m from roads / plazas / big objects
  const out = new Uint8Array(bad); for (let k = 0; k < W * H; k++) if (bad[k]) { const x = k % W, z = (k / W) | 0; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, nz = z + dz; if (nx >= 0 && nz >= 0 && nx < W && nz < H) out[nz * W + nx] = 1; } }
  G.bad = out; G.road = G.gt; return G; };
window.FOOT_OK = (G, C) => { const xs = C.map(p => p[0]), zs = C.map(p => p[1]);
  for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) { if (!inPoly(C, x + .5, z + .5, 0)) continue; const k = G.at(x + .5, z + .5); if (k < 0 || G.bad[k]) return false; } return true; };
window.inPoly = (C, x, z, m = 0) => { for (let i = 0; i < C.length; i++) { const [ax, az] = C[i], [bx, bz] = C[(i + 1) % C.length], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez); if (((x - ax) * ez - (z - az) * ex) / L > m) return false; } return true; };
// VERIFY(name): every non-baked house of this city -> list of problems (ground / overlap)
window.VERIFY = async (name, onlyIds = null) => { const d = __D.designs.find(x => x.d === name); await GO(name, 16.4); const G = CELLS(d);
  const hs = NEAR(d, 300).filter(h => !h.z), F = hs.map(h => HF(d, h)), bz = NEAR(d, 300).filter(h => h.z).map(h => LOC(d, h)), out = [];
  hs.forEach((h, i) => { if (onlyIds && !onlyIds.includes(h.id)) return; const C = F[i], [cx, cz] = LOC(d, h), inside = G.at(cx, cz) >= 0; if (!inside) return; const p = [];
    if (!FOOT_OK(G, C)) p.push('ground'); if (F.some((P, j) => j !== i && !rectsClear(C, P, 1))) p.push('house'); if (bz.some(([x, z]) => Math.hypot(x - cx, z - cz) < 13)) p.push('baked');
    if (p.length) out.push([h.id, p.join('+')]); });
  return out; };
// FILL2(name, n, ignore): strict infill spots (green / plain ground only), facing the nearest road, 9-15 m from it
window.FILL2 = async (name, n, ignore = []) => { const d = __D.designs.find(x => x.d === name); await GO(name, 16.4); const G = CELLS(d), { W, H, x0, z0 } = G;
  const dr = new Float32Array(W * H).fill(1e9), ri = new Int32Array(W * H).fill(-1), q = [];
  for (let k = 0; k < W * H; k++) if (G.gt[k] === 3) { dr[k] = 0; ri[k] = k; q.push(k); }
  for (let h = 0; h < q.length; h++) { const k = q[h], x = k % W, z = (k / W) | 0, rx = ri[k] % W, rz = (ri[k] / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const m = nz * W + nx, dd = Math.hypot(nx - rx, nz - rz); if (dd < dr[m] - .01 && dd < 30) { dr[m] = dd; ri[m] = ri[k]; q.push(m); } } }
  const ign = new Set(ignore), near = NEAR(d, 520), all = near.filter(h => !ign.has(h.id) && !h.z).map(h => HF(d, h)), bz = near.filter(h => h.z).map(h => LOC(d, h));
  const [b0, b1, b2, b3] = d.box, cx0 = (b0 + b1) / 2, cz0 = (b2 + b3) / 2, cand = [];
  for (let z = b2 + 7; z <= b3 - 7; z += 1.5) for (let x = b0 + 7; x <= b1 - 7; x += 1.5) { const k = G.at(x, z); if (k < 0 || dr[k] > 15 || dr[k] < 9 || G.bad[k]) continue;
    const rk = ri[k]; cand.push([dr[k], Math.hypot(x - cx0, z - cz0), x, z, Math.atan2(x0 + (rk % W) + .5 - x, z0 + ((rk / W) | 0) + .5 - z)]); }
  cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const spots = [];
  for (const [, , x, z, y0] of cand) { if (spots.length >= n) break; const yaw = Math.round(y0 / (Math.PI / 12)) * (Math.PI / 12), C = corners(x, z, yaw, 12.5, 12.5);
    if (!FOOT_OK(G, C)) continue; if (!all.every(P => rectsClear(C, P, 3))) continue; if (bz.some(([bx, bzz]) => Math.hypot(bx - x, bzz - z) < 15)) continue; all.push(C); spots.push([x, z, yaw]); }
  const kx = 111320 * Math.cos(d.lat * Math.PI / 180);
  return { name, n: spots.length, spots: spots.map(([x, z, y]) => [+(d.lat - z / 110574).toFixed(6), +(d.lng + x / kx).toFixed(6), +y.toFixed(3), +x.toFixed(1), +z.toFixed(1)]) }; };
'VERIFY ok';
// RMASK(d): what the screen actually shows. Follower houses hidden, camera straight down over the city, the frame is read
// back and every 1 m cell of the planner grid G is marked if its pixel is road-grey. Catches roads of any mesh type.
window.RMASK = async (d, G) => { const L = __map.getLayer('houses3d').implementation, hidden = [];
  for (const k in L.towns) { const t = L.towns[k]; if (k.startsWith('c:') && t && t.sc) { hidden.push(t.sc); t.sc.visible = false; } }
  document.querySelectorAll('.maplibregl-marker').forEach(m => m.style.visibility = 'hidden');
  const [b0, b1, b2, b3] = d.box, kx = 111320 * Math.cos(d.lat * Math.PI / 180), cx = (b0 + b1) / 2, cz = (b2 + b3) / 2;
  const mask = new Uint8Array(G.W * G.H), cv = __map.getCanvas(), W = cv.width, H = cv.height, R = (G.W > G.H ? G.W : G.H);
  // tiles of the grid, each shot straight down at ~0.35 m per pixel
  const step = 380; for (let tz = G.z0 + step / 2; tz < G.z0 + G.H + step / 2; tz += step) for (let tx = G.x0 + step / 2; tx < G.x0 + G.W + step / 2; tx += step) {
    __map.jumpTo({ center: [d.lng + tx / kx, d.lat - tz / 110574], zoom: 18.6, pitch: 0, bearing: 0 });
    await new Promise(r => __map.once('idle', r)); const px = await new Promise(r => { __map.once('render', () => { const gl = __map.painter.context.gl, b = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); r(b); }); __map.triggerRepaint(); });
    const sx = W / cv.clientWidth, sy = H / cv.clientHeight;
    for (let z = Math.max(0, Math.floor(tz - step / 2 - G.z0)); z < Math.min(G.H, tz + step / 2 - G.z0); z++) for (let x = Math.max(0, Math.floor(tx - step / 2 - G.x0)); x < Math.min(G.W, tx + step / 2 - G.x0); x++) {
      const p = __map.project([d.lng + (G.x0 + x + .5) / kx, d.lat - (G.z0 + z + .5) / 110574]), X = Math.round(p.x * sx), Y = H - 1 - Math.round(p.y * sy); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const i = (Y * W + X) * 4, r = px[i], g = px[i + 1], bl = px[i + 2];
      if (r < 110 && g < 112 && bl < 125 && bl >= r + 2 && Math.abs(r - g) < 10 && r > 40) mask[z * G.W + x] = 1; } }
  hidden.forEach(s => s.visible = true); document.querySelectorAll('.maplibregl-marker').forEach(m => m.style.visibility = '');
  return mask; };
// CELLS2: CELLS + the screen road mask (+2 m margin)
window.CELLS2 = async (d) => { await GO(d.d, 16.4); const G = CELLS(d), m = await RMASK(d, G), { W, H } = G; let n = 0;
  for (let k = 0; k < W * H; k++) if (m[k]) { n++; G.gt[k] = 3; const x = k % W, z = (k / W) | 0; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, nz = z + dz; if (nx >= 0 && nz >= 0 && nx < W && nz < H) G.bad[nz * W + nx] = 1; } }
  G.rm = m; G.rmN = n; return G; };
// ONROAD(name): houses whose footprint (shrunk 1 m) covers screen-road pixels
window.ONROAD = async (name) => { const d = __D.designs.find(x => x.d === name); const G = await CELLS2(d), out = [];
  const hs = NEAR(d, 300).filter(h => !h.z), F = hs.map(h => HF(d, h)), bz = NEAR(d, 300).filter(h => h.z);
  hs.forEach((h, i) => { const C = F[i], xs = C.map(p => p[0]), zs = C.map(p => p[1]); let n = 0, t = 0;
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) { if (!inPoly(C, x + .5, z + .5, -1)) continue; const k = G.at(x + .5, z + .5); if (k < 0) continue; t++; if (G.rm[k]) n++; }
    const ov = F.some((P, j) => j !== i && !rectsClear(C, P, 0)), [cx, cz] = LOC(d, h), ob = bz.some(b => { const [x, z] = LOC(d, b); return Math.hypot(x - cx, z - cz) < 12; });
    if (n > 4 || ov || ob) out.push([h.id, n, t, ov ? 1 : 0, ob ? 1 : 0]); });
  return { roadCells: G.rmN, bad: out }; };
// FILL3: FILL2 on CELLS2 (screen roads included)
window.FILL3 = async (name, n, ignore = []) => { const d = __D.designs.find(x => x.d === name); const G0 = await CELLS2(d); const keep = window.CELLS; window.CELLS = () => G0; try { return await FILL2(name, n, ignore); } finally { window.CELLS = keep; } };
// HOUSEPX(name): per house, camera straight down on it (follower houses hidden), count road-grey pixels inside its footprint
// (shrunk 1 m) on a 1 m lattice. Robust for any road mesh type.
window.SHOT = async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  return await new Promise(r => { __map.once('render', () => { const gl = __map.painter.context.gl, c = __map.getCanvas(), b = new Uint8Array(c.width * c.height * 4); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, b); r(b); }); __map.triggerRepaint(); }); };
window.ROADPX = (r, g, b) => r < 110 && g < 112 && b < 125 && b >= r + 2 && Math.abs(r - g) < 10 && r > 40;
window.HOUSEPX = async (name, ids = null) => { const d = __D.designs.find(x => x.d === name); await GO(name, 16.4); const L = __map.getLayer('houses3d').implementation;
  for (const k in L.towns) if (k.startsWith('c:') && L.towns[k].sc) L.towns[k].sc.visible = false;
  const kx = 111320 * Math.cos(d.lat * Math.PI / 180), c = __map.getCanvas(), W = c.width, H = c.height, out = [];
  const hs = NEAR(d, 300).filter(h => !h.z && (!ids || ids.includes(h.id)));
  for (const h of hs) { __map.jumpTo({ center: [h.lng, h.lat], zoom: 19.6, pitch: 0, bearing: 0 }); const px = await SHOT(); const C = HF(d, h), xs = C.map(p => p[0]), zs = C.map(p => p[1]); let n = 0, t = 0;
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) { if (!inPoly(C, x + .5, z + .5, -1)) continue;
      const p = __map.project([d.lng + (x + .5) / kx, d.lat - (z + .5) / 110574]), X = Math.round(p.x * W / c.clientWidth), Y = H - 1 - Math.round(p.y * H / c.clientHeight); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const i = (Y * W + X) * 4; t++; if (ROADPX(px[i], px[i + 1], px[i + 2])) n++; }
    if (n > 3) out.push([h.id, n, t]); }
  for (const k in L.towns) if (k.startsWith('c:') && L.towns[k].sc) L.towns[k].sc.visible = true;
  return out; };
// SPOTPX(name, spots[[lat,lng,yaw]]) -> road-pixel count per spot footprint (camera straight down, follower houses hidden)
window.SPOTPX = async (name, spots) => { const d = __D.designs.find(x => x.d === name); const L = __map.getLayer('houses3d').implementation;
  for (const k in L.towns) if (k.startsWith('c:') && L.towns[k].sc) L.towns[k].sc.visible = false;
  const kx = 111320 * Math.cos(d.lat * Math.PI / 180), c = __map.getCanvas(), W = c.width, H = c.height, res = [];
  for (const [lat, lng, yaw] of spots) { __map.jumpTo({ center: [lng, lat], zoom: 19.6, pitch: 0, bearing: 0 }); const px = await SHOT();
    const C = corners((lng - d.lng) * kx, (d.lat - lat) * 110574, yaw, 12.5 + 3, 12.5 + 3), xs = C.map(p => p[0]), zs = C.map(p => p[1]); let n = 0;   // footprint + 1.5 m margin
    for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) { if (!inPoly(C, x + .5, z + .5, 0)) continue;
      const p = __map.project([d.lng + (x + .5) / kx, d.lat - (z + .5) / 110574]), X = Math.round(p.x * W / c.clientWidth), Y = H - 1 - Math.round(p.y * H / c.clientHeight); if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const i = (Y * W + X) * 4; if (ROADPX(px[i], px[i + 1], px[i + 2])) n++; }
    res.push(n); }
  for (const k in L.towns) if (k.startsWith('c:') && L.towns[k].sc) L.towns[k].sc.visible = true; return res; };
// FILLPX(name, n, ignore): FILL2 candidates, kept only if the screen shows no road under them (with margin)
window.FILLPX = async (name, n, ignore = []) => { const r = await FILL2(name, n * 10, ignore); const px = await SPOTPX(name, r.spots.map(s => [s[0], s[1], s[2]]));
  const ok = r.spots.filter((s, i) => px[i] === 0); return { name, cand: r.spots.length, n: Math.min(n, ok.length), spots: ok.slice(0, n) }; };
// CZONE(name): the civic centre (monument / central park) = area around the design centre enclosed by the first road
// ring, measured on screen (road-grey pixels) along 32 rays. Returns a polygon in design metres.
window.CZONE = async (name) => { const d = __D.designs.find(x => x.d === name); await GO(name, 16.4); const L = __map.getLayer('houses3d').implementation;
  for (const k in L.towns) if (k.startsWith('c:') && L.towns[k].sc) L.towns[k].sc.visible = false;
  const kx = 111320 * Math.cos(d.lat * Math.PI / 180), cx = (d.box[0] + d.box[1]) / 2, cz = (d.box[2] + d.box[3]) / 2;
  __map.jumpTo({ center: [d.lng + cx / kx, d.lat - cz / 110574], zoom: 18.2, pitch: 0, bearing: 0 }); const px = await SHOT(); const c = __map.getCanvas(), W = c.width, H = c.height;
  const road = (x, z) => { const p = __map.project([d.lng + x / kx, d.lat - z / 110574]), X = Math.round(p.x * W / c.clientWidth), Y = H - 1 - Math.round(p.y * H / c.clientHeight); if (X < 0 || Y < 0 || X >= W || Y >= H) return null; const i = (Y * W + X) * 4; return ROADPX(px[i], px[i + 1], px[i + 2]); };
  const poly = []; for (let a = 0; a < 32; a++) { const t = a / 32 * Math.PI * 2, ux = Math.cos(t), uz = Math.sin(t); let r = 0, hit = false;
    for (r = 4; r < 160; r += 1) { const q = road(cx + ux * r, cz + uz * r); if (q === null) break; if (q) { hit = true; break; } } poly.push([cx + ux * (hit ? r : 0), cz + uz * (hit ? r : 0)]); }
  for (const k in L.towns) if (k.startsWith('c:') && L.towns[k].sc) L.towns[k].sc.visible = true;
  const rs = poly.map(([x, z]) => Math.hypot(x - cx, z - cz)).sort((a, b) => a - b), med = rs[16];
  return { name, c: [cx, cz], poly, rmed: med }; };
window.inAny = (P, x, z) => { let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, zi] = P[i], [xj, zj] = P[j]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) ins = !ins; } return ins; };
