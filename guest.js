// Гость: 3D-фигурка по пояс. Приметы: тёмные волосы до плеч, тонкие очки, бородка, чёрная рубашка
import * as THREE from 'three';
import { createHead } from './guest-head.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), g = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// трубка с меняющейся толщиной: волосы, руки, брови
function tube(points, radius, seg, sides, flat = 1) {
  const c = new THREE.CatmullRomCurve3(points), geo = new THREE.TubeGeometry(c, seg, 1, sides, false), p = geo.attributes.position, n = geo.attributes.normal, o = V();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const r = radius(i / seg); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j, a = (j / sides) * Math.PI * 2, f = 1 - (1 - flat) * Math.abs(Math.sin(a)); p.setXYZ(k, o.x + n.getX(k) * r * f, o.y + n.getY(k) * r * f, o.z + n.getZ(k) * r * f); } }
  geo.computeVertexNormals(); return geo;
}

export function createGuest() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const std = (color, roughness, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const skin = new THREE.MeshPhysicalMaterial({ color: '#d9a183', roughness: 0.55, sheen: 0.35, sheenColor: '#ff9d80', sheenRoughness: 0.5 });
  const cloth = new THREE.TextureLoader(), weave = (u, v) => { const t = cloth.load('tex/wool_n.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); return t; };
  const shirt = std('#17171a', 0.92, { normalMap: weave(26, 20) }), shirtEdge = std('#1d1d21', 0.9), sleeveM = std('#17171a', 0.92, { normalMap: weave(9, 14) });
  const add = (to, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

  const { head, mood } = createHead({ add, std, rnd }); body.add(head); head.position.set(0, 5.95, 0.12);

  /* рубашка: сечения снизу вверх, высота, полуширина, полуглубина */
  const cut = [[-3, 1.75, 1.05], [-1, 1.72, 1.02], [0.6, 1.82, 1.08], [1.9, 2.02, 1.16], [2.7, 2.16, 1.1], [3.15, 2.05, 0.98], [3.45, 1.72, 0.86], [3.68, 1.2, 0.76], [3.86, 0.78, 0.66]];
  const curve = new THREE.CatmullRomCurve3(cut.map(([y, w, d]) => V(w, y, d))), at = (t) => curve.getPoint(t), N = 60, M = 96, pos = [], idx = [], uvs = [];
  const ring = (t, a) => { const q = at(t), n = 0.72, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** n * q.x, z = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.85 * q.z, fold = 0.022 * Math.sin(a * 5 + q.y * 2.3) * Math.sin(q.y * 3.1 + a * 2) * smooth(4, 2.6, q.y); return V(x * (1 + fold), q.y, z * (1 + fold)); };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { pos.push(...ring(i / N, (j / M) * Math.PI * 2).toArray()); uvs.push(j / M, i / N); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); tg.setIndex(idx); tg.computeVertexNormals(); shirt.side = shirtEdge.side = THREE.DoubleSide; add(body, tg, shirt);
  add(body, tube([V(0, 3.4, 0.02), V(0, 4.1, 0.06), V(0, 5.0, 0.1)], (t) => 0.66 - 0.05 * Math.sin(Math.PI * t), 16, 40), skin);
  // планка с пуговицами
  const strip = []; for (let i = 0; i <= 14; i++) { const t = 0.1 + (i / 14) * 0.83; strip.push(ring(t, Math.PI / 2).add(V(0, 0, 0.012))); }
  add(body, tube(strip, () => 0.17, 40, 12, 0.14), shirtEdge); for (const i of [6, 8, 10, 12]) add(body, new THREE.CylinderGeometry(0.06, 0.06, 0.035, 24).rotateX(Math.PI / 2), std('#2c2c30', 0.3), 0, strip[i].y, strip[i].z + 0.04);
  // воротник: отворот с острыми углами спереди
  const cg = [], ci = [], CN = 60; for (let i = 0; i <= CN; i++) { const a = Math.PI / 2 + 0.3 + (i / CN) * (Math.PI * 2 - 0.6), fr = Math.min(i, CN - i) / CN, tip = smooth(0.2, 0.02, fr), cx = Math.cos(a), cz = Math.sin(a); [[0.7, 3.8], [0.74, 4.2 - 0.3 * tip], [0.83, 4.2 - 0.31 * tip], [1.0 + 0.04 * tip, 3.82 - 0.36 * tip], [1.06 + 0.1 * tip, 3.62 - 0.72 * tip]].forEach(([r, y], k) => { const sp = tip * 0.3 * (k > 2 ? k - 2 : 0) * (i < CN / 2 ? -1 : 1); cg.push(cx * r + sp * 0.75, y, cz * r * 0.98 + (k > 2 ? tip * 0.05 : 0)); }); }
  for (let i = 0; i < CN; i++) for (let k = 0; k < 4; k++) { const q = i * 5 + k; ci.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); }
  const cgeo = new THREE.BufferGeometry(); cgeo.setAttribute('position', new THREE.Float32BufferAttribute(cg, 3)); cgeo.setIndex(ci); cgeo.computeVertexNormals(); add(body, cgeo, shirtEdge);

  /* руки: левая опущена, правая грозит пальцем */
  const sleeve = (p, r0, r1) => tube(p, (t) => r0 + (r1 - r0) * t + 0.007 * Math.sin(t * 21) + 0.006 * Math.sin(t * 9 + 1), 40, 24);
  add(body, sleeve([V(1.2, 3.02, 0), V(1.82, 2.72, 0), V(2.22, 1.9, 0.02), V(2.38, 0.8, 0.15), V(2.35, -0.4, 0.45), V(2.2, -1.8, 0.9)], 0.6, 0.4), sleeveM);
  add(body, sleeve([V(-1.2, 3.02, 0), V(-1.82, 2.72, 0.03), V(-2.26, 2.0, 0.25), V(-2.62, 0.95, 0.85)], 0.6, 0.5), sleeveM);
  const arm = new THREE.Group(); arm.position.set(-2.62, 0.95, 0.85); body.add(arm); add(arm, new THREE.SphereGeometry(0.505, 32, 24), shirt);
  add(arm, sleeve([V(0, 0, 0), V(0.06, 0.6, 0.3), V(0.14, 1.25, 0.55), V(0.2, 1.75, 0.7)], 0.5, 0.36), sleeveM); add(arm, tube([V(0.185, 1.62, 0.665), V(0.215, 1.9, 0.74)], () => 0.385, 4, 32), shirtEdge);
  add(arm, tube([V(0.2, 1.8, 0.72), V(0.24, 2.2, 0.82)], () => 0.21, 6, 20), skin);
  const hand = new THREE.Group(); hand.position.set(0.25, 2.2, 0.82); hand.rotation.x = 0.1; arm.add(hand);
  const finger = (p, r) => { add(hand, tube(p, (t) => r * (1 - 0.14 * t), 18, 14), skin); add(hand, new THREE.SphereGeometry(r * 0.87, 16, 12), skin, ...p.at(-1).toArray()); };
  add(hand, new THREE.SphereGeometry(1, 32, 24).scale(0.34, 0.38, 0.19), skin, 0, 0.26, 0);
  finger([V(0.2, 0.42, 0), V(0.22, 0.72, 0.01), V(0.23, 0.98, 0), V(0.23, 1.2, -0.02)], 0.095);
  [0.06, -0.09, -0.23].forEach((x, i) => finger([V(x, 0.46 - i * 0.03, 0), V(x, 0.68 - i * 0.05, 0.12), V(x, 0.6 - i * 0.05, 0.29), V(x, 0.37 - i * 0.03, 0.29)], 0.092 - i * 0.004));
  finger([V(0.27, 0.12, 0.05), V(0.33, 0.3, 0.2), V(0.18, 0.44, 0.33), V(0.0, 0.48, 0.37)], 0.09);

  // t секунды, walk 0..1 идёт ли, talk 0..1 говорит ли, turn 1 повёрнут в сторону движения
  function pose(t, { walk, talk, turn }) {
    const st = Math.sin(t * 8.6);
    body.position.y = 0.13 * walk * Math.abs(st); body.rotation.z = 0.035 * walk * st; root.rotation.y = -1.35 * turn;
    head.rotation.set(0.05 + 0.075 * talk * Math.sin(t * 6.1) + 0.03 * Math.sin(t * 1.4), 0.07 * talk * Math.sin(t * 2.3) + 0.25 * Math.abs(turn) * Math.sign(turn), 0.045 * talk * Math.sin(t * 1.9 + 1));
    arm.rotation.set(0.95 * (1 - talk) - 0.05, 0, talk * 0.17 * Math.sin(t * 9.5)); arm.visible = true;
    const open = talk * (0.25 + 0.75 * Math.abs(Math.sin(t * 7.7) * Math.sin(t * 4.3 + 0.7))), b = t % 3.1;
    mood({ open, anger: 0.35 + 0.65 * talk, blink: b < 0.16 ? Math.sin((b / 0.16) * Math.PI) : 0 });
  }
  pose(0, { walk: 0, talk: 0, turn: 0 });
  return { root, pose };
}
