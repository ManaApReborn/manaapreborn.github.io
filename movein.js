window.moveIn=function(root, mv) { root.updateMatrixWorld(true); const M = new THREE.Matrix4(), c = new THREE.Vector3(), v = new THREE.Vector3(), ms = [];
  const at = (x, z) => mv.find(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]);
  // [x0,x1,z0,z1,dx,dz,k]: slide by (dx,dz) and scale by k about the compound centre (ground stays at y=0)
  const TM = r => { if (!r.T) { const cx = (r[0] + r[1]) / 2, cz = (r[2] + r[3]) / 2, k = r[6] || 1; r.T = new THREE.Matrix4().makeTranslation(cx + r[4], 0, cz + r[5]).multiply(new THREE.Matrix4().makeScale(k, k, k)).multiply(new THREE.Matrix4().makeTranslation(-cx, 0, -cz)); } return r.T; };
  root.traverse(m => { if (m.isMesh && m.geometry && !(m.material && m.material.color && ['f4f1e4', '4b4e57', '474a52'].includes(m.material.color.getHexString()))) ms.push(m); });
  for (const m of ms) { m.geometry.computeBoundingBox(); const gb = m.geometry.boundingBox;
    if (m.isInstancedMesh) { const W = m.matrixWorld, Wi = W.clone().invert(); let ch = false;
      for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const wm = W.clone().multiply(M), b = gb.clone().applyMatrix4(wm); if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > 24) continue; b.getCenter(c);
        const r = at(c.x, c.z); if (!r) continue; m.setMatrixAt(i, Wi.clone().multiply(TM(r)).multiply(wm)); ch = true; }
      if (ch) { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; } continue; }
    const b = gb.clone().applyMatrix4(m.matrixWorld);
    if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) <= 24) { b.getCenter(c); const r = at(c.x, c.z); if (!r) continue; const nw = TM(r).clone().multiply(m.matrixWorld); (m.parent ? m.parent.matrixWorld.clone().invert().multiply(nw) : nw).decompose(m.position, m.quaternion, m.scale); m.updateMatrixWorld(true); continue; }
    if (!mv.some(r => b.max.x > r[0] && b.min.x < r[1] && b.max.z > r[2] && b.min.z < r[3])) continue;
    // merged mesh: move whole connected parts (one wall box, one roof) whose centre is in a moved compound, never stretch a part
    const p = m.geometry.attributes.position, ix = m.geometry.index, n = p.count, par = new Int32Array(n).map((_, i) => i), f = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const key = new Map(); for (let i = 0; i < n; i++) { const q = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3); if (key.has(q)) par[f(i)] = f(key.get(q)); else key.set(q, i); }
    const cnt = ix ? ix.count : n; for (let i = 0; i < cnt; i += 3) { const a0 = f(ix ? ix.getX(i) : i); for (const j of [1, 2]) { const o = f(ix ? ix.getX(i + j) : i + j); if (o !== a0) par[o] = a0; } }
    const C = new Map(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); const r0 = f(i); let g = C.get(r0); if (!g) C.set(r0, g = { v: [], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }); g.v.push(i); g.x0 = Math.min(g.x0, v.x); g.x1 = Math.max(g.x1, v.x); g.z0 = Math.min(g.z0, v.z); g.z1 = Math.max(g.z1, v.z); }
    const Wi = m.matrixWorld.clone().invert(); let ch = false;
    for (const g of C.values()) { if (Math.max(g.x1 - g.x0, g.z1 - g.z0) > 24) continue; const r = at((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2); if (!r) continue;
      for (const i of g.v) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(TM(r)).applyMatrix4(Wi); p.setXYZ(i, v.x, v.y, v.z); } ch = true; }
    if (ch) { p.needsUpdate = true; m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); m.frustumCulled = false; } }
  root.updateMatrixWorld(true); }