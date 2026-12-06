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
