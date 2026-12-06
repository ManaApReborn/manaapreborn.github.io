// Day 14 infill (dev only; needs boot14.js). FILL(name, n, ignoreIds): house spots INSIDE the city on open ground
// (grass / bare / plain landuse), never on roads, walks, water, buildings or landmarks; small objects (street lights,
// benches, trees: hard blobs <= 6 m) are allowed because cutObjs() hides them under a house. Each house faces its
// nearest road and must be within 16 m of it; >= 3 m from every other house; basemap-clean (HIT).
window.FILL = async (name, n, ignore = [], opt = {}) => {
  const d = __D.designs.find(x => x.d === name); await GO(name, 16.4);
  const G = GRID2(d, d.ext || []), O = await OBS(d.lat, d.lng, 15), { W, H, x0, z0 } = G;
  // the planned streets count as road (paint them), with the kerb
  for (const [x1, z1, x2, z2, w] of (d.ext || [])) { const L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
    for (let s = -w / 2; s <= L + w / 2; s += .5) for (let q = -w / 2 - 1.5; q <= w / 2 + 1.5; q += .5) { const k = G.at(x1 + ux * s - uz * q, z1 + uz * s + ux * q); if (k >= 0) G.gt[k] = 3; } }
  // road distance + nearest road cell (BFS over the grid, 1 m cells)
  const dr = new Float32Array(W * H).fill(1e9), ri = new Int32Array(W * H).fill(-1), q = [];
  for (let k = 0; k < W * H; k++) if (G.gt[k] === 3) { dr[k] = 0; ri[k] = k; q.push(k); }
  for (let h = 0; h < q.length; h++) { const k = q[h], x = k % W, z = (k / W) | 0, rx = ri[k] % W, rz = (ri[k] / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const n2 = nz * W + nx, dd = Math.hypot(nx - rx, nz - rz); if (dd < dr[n2] - .01 && dd < 30) { dr[n2] = dd; ri[n2] = ri[k]; q.push(n2); } } }
  // small hard blobs (<= 6 m) are removable
  const lab = new Int32Array(W * H).fill(-1), big = new Uint8Array(W * H); let nl = 0;
  for (let k = 0; k < W * H; k++) if (G.hard[k] && lab[k] < 0) { const st = [k], cells = []; lab[k] = nl; let a = 1e9, b = -1e9, c = 1e9, e = -1e9;
    while (st.length) { const j = st.pop(); cells.push(j); const x = j % W, z = (j / W) | 0; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); e = Math.max(e, z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const m = nz * W + nx; if (G.hard[m] && lab[m] < 0) { lab[m] = nl; st.push(m); } } }
    if (b - a > 6 || e - c > 6) for (const j of cells) big[j] = 1; nl++; }
  const ign = new Set(ignore), all = NEAR(d, 520).filter(h => !ign.has(h.id)).map(h => HF(d, h)), [b0, b1, b2, b3] = d.box;
  const xs = [b0, b1], zs = [b2, b3]; for (const e of (d.ext || [])) { xs.push(e[0], e[2]); zs.push(e[1], e[3]); }
  const fx0 = opt.frame ? Math.min(...xs) : b0, fx1 = opt.frame ? Math.max(...xs) : b1, fz0 = opt.frame ? Math.min(...zs) : b2, fz1 = opt.frame ? Math.max(...zs) : b3;
  const ok = C => { const xs = C.map(p => p[0]), zs = C.map(p => p[1]);
    for (let x = Math.floor(Math.min(...xs)) - 1; x <= Math.max(...xs) + 1; x++) for (let z = Math.floor(Math.min(...zs)) - 1; z <= Math.max(...zs) + 1; z++) {
      if (!inPoly(C, x, z, 1.2)) continue; const k = G.at(x, z); if (k < 0) return false; if (G.gt[k] === 3 || G.gt[k] === 2 || big[k]) return false; } return true; };
  const cand = [];
  for (let z = fz0 + 7; z <= fz1 - 7; z += 2) for (let x = fx0 + 7; x <= fx1 - 7; x += 2) { const k = G.at(x, z); if (k < 0 || dr[k] > 16 || dr[k] < 8.5) continue;
    const rk = ri[k], rx = x0 + (rk % W) + .5, rz = z0 + ((rk / W) | 0) + .5; cand.push([dr[k], Math.hypot(x - (fx0 + fx1) / 2, z - (fz0 + fz1) / 2), x, z, Math.atan2(rx - x, rz - z)]); }
  cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const spots = [];
  for (const [dd, dc, x, z, yaw0] of cand) { if (spots.length >= n) break;
    const yaw = Math.round(yaw0 / (Math.PI / 12)) * (Math.PI / 12), C = corners(x, z, yaw, 12.5, 12.5);
    if (!all.every(P => rectsClear(C, P, 3))) continue; if (!ok(C)) continue; if (HIT(O, C).length) continue;
    all.push(C); spots.push([x, z, yaw]); }
  const kx = 111320 * Math.cos(d.lat * Math.PI / 180);
  return { name, n: spots.length, spots: spots.map(([x, z, y]) => [+(d.lat - z / 110574).toFixed(6), +(d.lng + x / kx).toFixed(6), +y.toFixed(3), +x.toFixed(1), +z.toFixed(1)]) }; };
// point in (convex) polygon with an outward margin
window.inPoly = (C, x, z, m = 0) => { for (let i = 0; i < C.length; i++) { const [ax, az] = C[i], [bx, bz] = C[(i + 1) % C.length], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez);
  if (((x - ax) * ez - (z - az) * ex) / L > m) return false; } return true; };
'FILL ok';
