// Day 11 audit + basemap obstacle helpers. Paste into the live site tab (manaapreborn.github.io) in Chrome.
// window.OBS(lat,lng) -> obstacles around a point in local metres [east, south]
// window.AUD() -> checks every non-baked house + every design box against main roads, rail, water, rivers, parks
(() => {
const MAINR = { motorway: 13, trunk: 13, primary: 13, secondary: 11, tertiary: 11, rail: 8, transit: 8 };
const GLU = new Set(['park', 'cemetery', 'pitch', 'stadium', 'playground', 'golf_course', 'grass']);
const GLC = new Set(['wood', 'forest', 'grass', 'wetland', 'scrub', 'meadow']);
const WW = { river: 10, canal: 8, stream: 4, drain: 3, ditch: 2 };
const idle = () => new Promise(r => { const m = window.__map; if (m.loaded() && m.areTilesLoaded()) setTimeout(r, 250); else m.once('idle', () => setTimeout(r, 250)); });
const inRing = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
// distance between segment ab and polygon P (0 if they touch / overlap)
const segPolyD = (a, b, P) => { if (inRing(a, P) || inRing(b, P)) return 0; let m = 1e9; for (let i = 0; i < P.length; i++) { const c = P[i], d = P[(i + 1) % P.length]; if (cross(a, b, c, d)) return 0; m = Math.min(m, segD(c, a, b), segD(d, a, b), segD(a, c, d), segD(b, c, d)); } return m; };
window.corners = (X, Z, yaw, w, d) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [X + a * w / 2 * c + b * d / 2 * s, Z - a * w / 2 * s + b * d / 2 * c]); };
window.OBS = async (lat, lng, zoom = 14) => {
  const m = window.__map; m.jumpTo({ center: [lng, lat], zoom, pitch: 0, bearing: 0 }); await idle();
  const kx = 111320 * Math.cos(lat * Math.PI / 180), ky = 110574, P = ([x, y]) => [(x - lng) * kx, -(y - lat) * ky];
  const q = l => m.querySourceFeatures('openmaptiles', { sourceLayer: l }), lines = [], polys = [];
  const addL = (f, mg, k) => { const g = f.geometry, L = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []; for (const l of L) for (let i = 1; i < l.length; i++) lines.push([P(l[i - 1]), P(l[i]), mg, k]); };
  const addP = (f, k) => { const g = f.geometry, ps = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; for (const p of ps) polys.push([p[0].map(P), k]); };
  for (const f of q('transportation')) { const c = f.properties.class; if (MAINR[c] && f.properties.brunnel !== 'tunnel') addL(f, MAINR[c], c); }
  for (const f of q('waterway')) { const c = f.properties.class; if (WW[c] && f.properties.brunnel !== 'tunnel') addL(f, WW[c], c); }
  for (const f of q('water')) addP(f, 'water');
  for (const f of q('park')) addP(f, 'park');
  for (const f of q('landuse')) if (GLU.has(f.properties.class)) addP(f, f.properties.class);
  for (const f of q('landcover')) if (GLC.has(f.properties.class) || GLC.has(f.properties.subclass)) addP(f, f.properties.class);
  return { lines, polys, kx, ky, lat, lng };
};
// what does a footprint (polygon in local metres) hit? returns [] if clean
window.HIT = (O, F, wpad = 4) => { const r = [];
  for (const [a, b, mg, k] of O.lines) { if (segPolyD(a, b, F) < mg) { r.push(k); break; } }
  for (const [P, k] of O.polys) { const pad = k === 'water' ? wpad : 1; let hit = F.some(p => inRing(p, P)) || P.some(p => inRing(p, F));
    if (!hit) for (let i = 0; i < F.length && !hit; i++) for (let j = 0; j < P.length; j++) if (segD(P[j], F[i], F[(i + 1) % F.length]) < pad) { hit = true; break; }
    if (hit) { r.push(k); break; } }
  return r; };
window.FOOT = (h, O) => { const x = (h.lng - O.lng) * O.kx, z = (O.lat - h.lat) * O.ky, y = h.y !== undefined ? h.y : (h.r % 4) * Math.PI / 2; return corners(x, z, y, h.dx ? 30 : 12.5, h.dx ? 24 : 12.5); };
window.AUD = async (D) => {
  const res = { houses: [], designs: [] }, groups = {};
  for (const h of D.houses) if (!h.z) (groups[h.t] = groups[h.t] || []).push(h);
  for (const d of D.designs) { const O = await OBS(d.lat, d.lng); const b = d.box, F = [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]];
    const hit = HIT(O, F); if (hit.length) res.designs.push([d.d, hit.join('+')]); window.__AUDp = 'D ' + d.d; }
  for (const t in groups) { const hs = groups[t], c = hs[0]; const O = await OBS(c.lat, c.lng);
    for (const h of hs) { const hit = HIT(O, FOOT(h, O)); if (hit.length) res.houses.push([h.id, t, hit.join('+')]); } window.__AUDp = 'T ' + t; }
  window.__AUD = res; return res; };
window.T11 = true;
})();
