// Day 14 city growth (dev only, needs t11.js + plan12.js + LOC/NEAR/GO/SHOWG helpers in the live site page).
// GROW(name, n): adds rings of new streets around the city's planned streets (46 m apart) with connector streets,
// drops any street piece that would touch a main road / rail / water / park (basemap), a baked city object, water in
// the town model, or an existing house; then PLAN() finds house spots beside the new streets (nearest the centre first).
const segRect = (e, pad = 0) => { const [x1, z1, x2, z2, w] = e, L = Math.hypot(x2 - x1, z2 - z1); return corners((x1 + x2) / 2, (z1 + z2) / 2, Math.atan2(x2 - x1, z2 - z1), w + 2 * pad, L + 2 * pad); };
window.GROW = async (name, n, opt = {}) => {
  const d = __D.designs.find(x => x.d === name); await GO(name, 16.4, 0, 0, 0, 0);
  const G = GRID2(d, d.ext || []), O = await OBS(d.lat, d.lng, 15); window.__O = O;
  const ids = __D.houses.filter(h => h.d === name || h.t === (__D.towns.find(t => t.hq && t.d === name) || {}).t).map(h => h.id);
  const houseF = NEAR(d, 520).map(h => HF(d, h));
  const W = opt.w || 7, xs = [d.box[0], d.box[1]], zs = [d.box[2], d.box[3]];
  for (const e of (d.ext || [])) { xs.push(e[0], e[2]); zs.push(e[1], e[3]); }
  const fx0 = Math.min(...xs), fx1 = Math.max(...xs), fz0 = Math.min(...zs), fz1 = Math.max(...zs);
  const clean = e => { const R = segRect(e, 1.5); if (HIT(O, R).length) return false;
    const [x1, z1, x2, z2, w] = e, L = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
    for (let s = 0; s <= L; s += 1) for (let q = -w / 2 - 1; q <= w / 2 + 1; q += 1) { const k = G.at(x1 + ux * s - uz * q, z1 + uz * s + ux * q); if (k >= 0 && (G.hard[k] || G.gt[k] === 2)) return false; }
    return houseF.every(P => rectsClear(segRect(e, 1), P, 0)); };
  const pieces = (x1, z1, x2, z2) => { const L = Math.hypot(x2 - x1, z2 - z1), k = Math.max(1, Math.round(L / 30)), out = []; let run = null;
    for (let i = 0; i < k; i++) { const a = i / k, b = (i + 1) / k, e = [x1 + (x2 - x1) * a, z1 + (z2 - z1) * a, x1 + (x2 - x1) * b, z1 + (z2 - z1) * b, W];
      if (clean(e)) { if (run) { run[2] = e[2]; run[3] = e[3]; } else run = e.slice(); } else if (run) { out.push(run); run = null; } }
    if (run) out.push(run); return out.filter(e => Math.hypot(e[2] - e[0], e[3] - e[1]) >= 25); };
  const streets = []; let P = null, ring = 0;
  for (ring = 1; ring <= (opt.maxRings || 3); ring++) { const D = 46 * ring, a = fx0 - D, b = fx1 + D, c = fz0 - D, e = fz1 + D, i0 = 46 * (ring - 1);
    const rp = [...pieces(a, c, b, c), ...pieces(b, c, b, e), ...pieces(b, e, a, e), ...pieces(a, e, a, c)], cn = [];
    // connectors from the previous ring (or the planned streets) out to this ring, every ~120 m on each side
    const sides = [[a, b, 'x', c, fz0 - i0], [a, b, 'x', e, fz1 + i0], [c, e, 'z', a, fx0 - i0], [c, e, 'z', b, fx1 + i0]];
    for (const [p0, p1, ax, outer, inner] of sides) { const k = Math.max(1, Math.round((p1 - p0) / 120));
      for (let j = 1; j < k + (k === 1 ? 1 : 0); j++) { const t = k === 1 ? (p0 + p1) / 2 : p0 + (p1 - p0) * j / k;
        const s = ax === 'x' ? [t, inner, t, outer, W] : [inner, t, outer, t, W]; if (clean(s)) cn.push(s); } }
    // keep only streets joined (end to street) to the existing network: a graph walk from the planned streets
    const sdist = (p, e) => { const [x1, z1, x2, z2] = e, dx = x2 - x1, dz = z2 - z1, L = dx * dx + dz * dz; let t = ((p[0] - x1) * dx + (p[1] - z1) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - x1 - t * dx, p[1] - z1 - t * dz); };
    const touch = (e, f) => [[e[0], e[1]], [e[2], e[3]]].some(p => sdist(p, f) <= f[4] / 2 + 2) || [[f[0], f[1]], [f[2], f[3]]].some(p => sdist(p, e) <= e[4] / 2 + 2);
    // connectors whose inner end is not on a street: slide the start inward (up to 80 m) to the first street, if the longer street is still clean
    const old = (d.ext || []).concat(streets);
    for (let i = 0; i < cn.length; i++) { const s = cn[i]; if (old.some(f => sdist([s[0], s[1]], f) <= f[4] / 2 + 2)) continue;
      const L = Math.hypot(s[2] - s[0], s[3] - s[1]), ux = (s[0] - s[2]) / L, uz = (s[1] - s[3]) / L; let ok = null;
      for (let m = 2; m <= 80; m += 2) { const p = [s[0] + ux * m, s[1] + uz * m]; if (old.some(f => sdist(p, f) <= f[4] / 2)) { ok = [p[0], p[1], s[2], s[3], W]; break; } }
      cn[i] = ok && clean(ok) ? ok : null; }
    const cand = rp.concat(cn.filter(Boolean)), keep = new Array(cand.length).fill(false); let grew = true;
    while (grew) { grew = false; for (let i = 0; i < cand.length; i++) if (!keep[i] && (old.some(f => touch(cand[i], f)) || cand.some((f, j) => keep[j] && touch(cand[i], f)))) { keep[i] = true; grew = true; } }
    const add = cand.filter((_, i) => keep[i]);
    streets.push(...add);
    await PLAN(name, streets, { keep: ids, noGo: true, c: [(fx0 + fx1) / 2, (fz0 + fz1) / 2] }); P = window.__P;
    if (P.spots.length >= n) break; }
  const kx = 111320 * Math.cos(d.lat * Math.PI / 180);
  return { name, rings: ring, streets: streets.map(e => e.map(v => +(+v).toFixed(1))), nsp: P.spots.length, prob: P.prob.length,
    spots: P.spots.slice(0, n).map(s => [+(d.lat - s.z / 110574).toFixed(6), +(d.lng + s.x / kx).toFixed(6), s.y, s.x, s.z, s.st]) }; };
'GROW ok';
