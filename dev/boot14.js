// dev only: load the planners into the live site page (window.__map must exist)
(async () => { window.__D = await (await fetch('/data.json?x=' + Date.now())).json();
  for (const f of ['t11.js', 'plan12.js', 'grow14.js', 'fill14.js', 'verify14.js']) (0, eval)(await (await fetch('/dev/' + f + '?x=' + Date.now())).text());
  window.SHOWG = () => {}; window.AXES = () => {};
  window.LOC = (d, h) => { const kx = 111320 * Math.cos(d.lat * Math.PI / 180); return [(h.lng - d.lng) * kx, (d.lat - h.lat) * 110574]; };
  window.NEAR = (d, r) => __D.houses.filter(h => Math.hypot(...LOC(d, h)) < r + Math.max(-d.box[0], d.box[1], -d.box[2], d.box[3]));
  window.GO = async (name, z) => { const d = __D.designs.find(x => x.d === name); __map.jumpTo({ center: [d.lng, d.lat], zoom: z, pitch: 0, bearing: 0 });
    for (let i = 0; i < 400; i++) { const t = __map.getLayer('houses3d').implementation.towns[d.slug]; if (t && t.sc) break; await new Promise(r => setTimeout(r, 300)); }
    await new Promise(r => { if (__map.loaded() && __map.areTilesLoaded()) setTimeout(r, 500); else __map.once('idle', () => setTimeout(r, 500)); }); };
  window.__boot = 1; })();
