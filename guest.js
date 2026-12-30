// Гость: 3D-фигурка по пояс. Приметы: тёмные волосы до плеч, тонкие очки, бородка, чёрная рубашка
import * as THREE from 'three';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), g = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// трубка с меняющейся толщиной: волосы, руки, брови
function tube(points, radius, seg, sides, flat = 1) {
  const c = new THREE.CatmullRomCurve3(points), geo = new THREE.TubeGeometry(c, seg, 1, sides, false), p = geo.attributes.position, n = geo.attributes.normal, o = V();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const r = radius(i / seg); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j, a = (j / sides) * Math.PI * 2, f = 1 - (1 - flat) * Math.abs(Math.sin(a)); p.setXYZ(k, o.x + n.getX(k) * r * f, o.y + n.getY(k) * r * f, o.z + n.getZ(k) * r * f); } }
  geo.computeVertexNormals(); return geo;
}

const width = (y) => 1.17 * (1 - 0.2 * smooth(-0.1, -1.5, y)) * (1 + 0.1 * g(y + 0.95, 0.4));
function relief(x, y) { // насколько лицо выступает вперёд
  const ax = Math.abs(x), up = smooth(0.42, -0.36, y) * (1 - smooth(-0.4, -0.54, y));
  let z = up * (0.05 + 0.36 * smooth(0.4, -0.38, y)) * g(x, 0.1 + 0.055 * smooth(0.3, -0.4, y));
  z += 0.12 * g(ax - 0.17, 0.075) * g(y + 0.41, 0.075);
  z += 0.07 * g(y - 0.46, 0.12) * g(ax - 0.42, 0.3) - 0.17 * g(ax - 0.46, 0.19) * g(y - 0.17, 0.14);
  z += 0.05 * g(ax - 0.66, 0.22) * g(y + 0.2, 0.22) + 0.09 * g(x, 0.3) * g(y + 1.3, 0.17);
  z += 0.075 * g(x, 0.24) * g(y + 0.7, 0.045) + 0.095 * g(x, 0.2) * g(y + 0.835, 0.055) - 0.03 * g(x, 0.3) * g(y + 0.765, 0.018);
  return z;
}
const beardAt = (x, y) => { // где растёт борода
  const ax = Math.abs(x), tash = g(y + 0.585 + ax * ax * 0.45, 0.05) * smooth(0.52, 0.36, ax), corner = g(ax - 0.42, 0.06) * smooth(-0.55, -0.7, y);
  const chin = smooth(-0.98, -1.12, y), tuft = g(x, 0.13) * g(y + 0.98, 0.06), jaw = smooth(0.62, 0.86, ax) * smooth(-0.25, -0.7, y);
  return Math.min(1, tash * 1.1 + corner * 0.6 + chin * 0.85 + tuft * 0.9 + jaw * 0.75);
};
function surface(dx, dy, dz) {
  const y = 1.58 * dy, x = dx * width(y), f = smooth(0, 0.45, dz);
  return [x, y, 1.27 * dz * (1 - 0.08 * smooth(-0.6, -1.5, y)) + f * (relief(x, y) + 0.035 * beardAt(x, y)), f];
}
const faceZ = (x, y) => { const dy = y / 1.58, dx = x / width(y); return surface(dx, dy, Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy)))[2]; };

export function createGuest() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); body.add(head); head.position.set(0, 5.95, 0.12);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, spread = (a) => (rnd() - 0.5) * 2 * a;
  const std = (color, roughness, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const skin = new THREE.MeshPhysicalMaterial({ color: '#d9a183', roughness: 0.55, sheen: 0.35, sheenColor: '#ff9d80', sheenRoughness: 0.5 });
  const hairM = new THREE.MeshPhysicalMaterial({ color: '#21140d', roughness: 0.42, sheen: 0.5, sheenColor: '#8a5a3a', sheenRoughness: 0.4 });
  const shirt = std('#121214', 0.88), shirtEdge = std('#232327', 0.8), rimM = std('#17171a', 0.25, { metalness: 0.8 }), silver = std('#d6d2cc', 0.18, { metalness: 1 });
  const add = (to, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

  /* голова: одна лепная поверхность, цвет лежит в вершинах */
  const hg = new THREE.SphereGeometry(1, 220, 180), hp = hg.attributes.position, col = new Float32Array(hp.count * 3), c = new THREE.Color();
  const tone = { skin: new THREE.Color('#dba386'), red: new THREE.Color('#c9674f'), lip: new THREE.Color('#a9574e'), beard: new THREE.Color('#3a251a') };
  for (let i = 0; i < hp.count; i++) {
    const [x, y, z, f] = surface(hp.getX(i), hp.getY(i), hp.getZ(i)), ax = Math.abs(x); hp.setXYZ(i, x, y, z);
    c.copy(tone.skin).lerp(tone.red, f * (0.34 * g(ax - 0.62, 0.22) * g(y + 0.22, 0.2) + 0.3 * g(x, 0.17) * g(y + 0.38, 0.11)));
    c.lerp(tone.beard, f * beardAt(x, y) * (0.74 + 0.26 * rnd()));
    const mouth = smooth(0.36, 0.27, ax) * Math.max(g(y + 0.7 + ax * 0.1, 0.045), g(y + 0.825 - ax * 0.12, 0.052)); c.lerp(tone.lip, f * Math.min(1, mouth * 1.1));
    c.multiplyScalar(1 - 0.55 * f * g(y + 0.765, 0.012) * smooth(0.36, 0.28, ax)); c.toArray(col, i * 3);
  }
  hg.setAttribute('color', new THREE.BufferAttribute(col, 3)); hg.computeVertexNormals();
  const face = skin.clone(); face.color.set('#fff'); face.vertexColors = true; add(head, hg, face);
  for (const s of [-1, 1]) add(head, new THREE.SphereGeometry(0.045, 16, 12).scale(1.2, 0.7, 0.6), std('#4a1f18', 0.9), s * 0.095, -0.5, faceZ(0.09, -0.5) - 0.015);
  const mouth = add(head, new THREE.SphereGeometry(1, 24, 16), std('#2b0d0c', 0.7), 0, -0.765, faceZ(0, -0.765) - 0.02); mouth.scale.set(0.2, 0.001, 0.05);

  /* глаза, брови, очки */
  const iris = (() => { const q = document.createElement('canvas'); q.width = 512; q.height = 256; const k = q.getContext('2d'); k.fillStyle = '#f3efe9'; k.fillRect(0, 0, 512, 256); k.translate(128, 128); // в развёртке шара эта точка смотрит на +z
    k.scale(0.5, 1); k.scale(1, 0.5); const r = k.createRadialGradient(0, 0, 10, 0, 0, 74); r.addColorStop(0, '#0b0b0b'); r.addColorStop(0.42, '#0b0b0b'); r.addColorStop(0.46, '#7f8c82'); r.addColorStop(0.85, '#5b6a66'); r.addColorStop(1, '#262d2c'); k.fillStyle = r; k.beginPath(); k.arc(0, 0, 74, 0, 7); k.fill();
    const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const eyes = [], lids = [], brows = [];
  for (const s of [-1, 1]) {
    const z = faceZ(0.46, 0.17) - 0.075, e = new THREE.Group(); e.position.set(s * 0.46, 0.16, z); head.add(e);
    eyes.push(add(e, new THREE.SphereGeometry(0.205, 40, 28), new THREE.MeshPhysicalMaterial({ map: iris, roughness: 0.12, clearcoat: 1 })));
    const lid = add(e, new THREE.SphereGeometry(0.222, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), face.clone()); lid.material.vertexColors = false; lid.material.color.set('#c98f74'); lids.push(lid);
    const low = add(e, new THREE.SphereGeometry(0.219, 36, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lid.material); low.rotation.x = 0.52;
    const pts = [0.13, 0.3, 0.52, 0.76].map((x, i) => V(s * x, [0.4, 0.47, 0.53, 0.45][i], faceZ(x, [0.4, 0.47, 0.53, 0.45][i]) + 0.035)), mid = pts[1].clone(); pts.forEach((p) => p.sub(mid));
    const b = add(head, tube(pts, (t) => 0.12 * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12))) * (1 - 0.55 * smooth(0.7, 1, t)), 24, 10, 0.55), hairM, mid.x, mid.y, mid.z); b.userData.s = s; brows.push(b);
    const lens = [], Z = faceZ(0.46, 0.17) + 0.42, ex = (a) => { const q = Math.cos(a), w = Math.sin(a), k = Math.pow(Math.abs(q) ** 2.5 + Math.abs(w) ** 2.5, -0.4); return V(s * 0.53 + q * k * 0.385, 0.06 + w * k * 0.35, Z - 0.12 * Math.abs(s * 0.53 + q * k * 0.385) ** 2); };
    for (let i = 0; i < 40; i++) lens.push(ex((i / 40) * Math.PI * 2));
    add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lens, true), 96, 0.021, 10, true), rimM);
    const sh = new THREE.Shape(lens.map((p) => new THREE.Vector2(p.x, p.y))), lg = new THREE.ShapeGeometry(sh); for (let i = 0; i < lg.attributes.position.count; i++) lg.attributes.position.setZ(i, Z - 0.12 * lg.attributes.position.getX(i) ** 2);
    const gl = add(head, lg, new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: 0.07, roughness: 0.03, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); gl.castShadow = false; gl.renderOrder = 3;
    add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.92, 0.17, Z - 0.09), V(s * 1.08, 0.18, Z - 0.22), V(s * 1.2, 0.18, 0.5), V(s * 1.24, 0.12, -0.2)]), 24, 0.024, 8), silver);
    add(head, new THREE.SphereGeometry(0.035, 12, 10), silver, s * 0.15, -0.02, Z - 0.1);
  }
  const bz = faceZ(0.46, 0.17) + 0.42; add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.1, 0.13, bz), V(-0.05, 0.19, bz + 0.03), V(0.05, 0.19, bz + 0.03), V(0.1, 0.13, bz)]), 16, 0.021, 8), silver);

  /* волосы: шапка под низом и пряди от пробора до плеч */
  const on = (d, off) => V(d.x * (1.17 + off), d.y * (1.58 + off), d.z * (1.27 + off));
  const cap = new THREE.SphereGeometry(1, 260, 200), cp = cap.attributes.position, keep = [];
  for (let i = 0; i < cp.count; i++) { const d = V(cp.getX(i), cp.getY(i), cp.getZ(i)), az = Math.abs(Math.atan2(d.x, d.z)); keep.push(d.y * 1.58 > (az < 0.9 ? 1.2 - 0.1 * az : az < 1.45 ? 1.11 - (az - 0.9) * 3.4 : -1.1)); const p = on(d, 0.07); cp.setXYZ(i, p.x, p.y, p.z); }
  cap.setIndex([...cap.index.array].reduce((out, _, i, a) => (i % 3 === 0 && keep[a[i]] && keep[a[i + 1]] && keep[a[i + 2]] ? out.push(a[i], a[i + 1], a[i + 2]) : 0, out), [])); cap.computeVertexNormals(); add(head, cap, hairM);
  const locks = [], rad = Math.PI / 180;
  for (const s of [-1, 1]) for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 62; i++) {
    const u = (i + rnd() * 0.8) / 62, m = (41 + u * 112) * rad, A = (80 + u * 98) * rad, a0 = V(s * 0.02, Math.sin(m), Math.cos(m)), a1 = V(s * Math.sin(A), 0.02, Math.cos(A)), pts = [], vol = 0.1 + layer * 0.075 + rnd() * 0.06, end = -1.12 - 0.36 * smooth(0, 0.5, u) + spread(0.2), ph = rnd() * 6.3;
    for (let k = 0; k <= 5; k++) { const t = k / 5, d = a0.clone().lerp(a1, t); d.y += 0.34 * Math.sin(Math.PI * t) * (1 - 0.3 * u); d.normalize(); pts.push(on(d, vol * smooth(-0.25, 0.3, t) + 0.17 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + spread(0.03))); }
    const e = pts[5], out = V(e.x, 0, e.z).normalize();
    for (let k = 1; k <= 4; k++) { const t = k / 4, w = 0.05 * Math.sin(ph + t * 4.4) - 0.13 * t + (k === 4 ? 0.13 + rnd() * 0.14 : 0); pts.push(V(e.x + out.x * w + spread(0.03), e.y + (end - e.y) * t, e.z + out.z * w + spread(0.03) + 0.02 * Math.sin(ph + t * 3))); }
    const r = 0.085 + rnd() * 0.045; locks.push(tube(pts, (t) => r * smooth(0, 0.07, t + 0.02) * (1 - 0.88 * smooth(0.72, 1, t)), 26, 6, 0.6));
  }
  for (const [x0, bend, y1] of [[-0.1, -0.24, 0.52], [-0.05, -0.15, 0.68], [0.12, 0.26, 0.78]]) { const p = [V(x0, 1.16, faceZ(0, 1.05) + 0.12), V(x0 + bend * 0.35, 1.0, faceZ(0.1, 0.95) + 0.17), V(x0 + bend * 0.8, 0.8, faceZ(0.2, 0.8) + 0.1), V(x0 + bend, y1, faceZ(0.25, y1) + 0.06)]; locks.push(tube(p, (t) => 0.022 * (1 - 0.8 * t), 18, 5)); }
  add(head, mergeGeometries(locks), hairM); locks.forEach((l) => l.dispose());

  /* рубашка: сечения снизу вверх, высота, полуширина, полуглубина */
  const cut = [[-3, 1.75, 1.05], [-1, 1.72, 1.02], [0.6, 1.82, 1.08], [1.9, 2.02, 1.16], [2.7, 2.16, 1.1], [3.15, 2.05, 0.98], [3.45, 1.72, 0.86], [3.68, 1.2, 0.76], [3.86, 0.78, 0.66]];
  const curve = new THREE.CatmullRomCurve3(cut.map(([y, w, d]) => V(w, y, d))), at = (t) => curve.getPoint(t), N = 60, M = 96, pos = [], idx = [];
  const ring = (t, a) => { const q = at(t), n = 0.72, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** n * q.x, z = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.85 * q.z, fold = 0.022 * Math.sin(a * 5 + q.y * 2.3) * Math.sin(q.y * 3.1 + a * 2) * smooth(4, 2.6, q.y); return V(x * (1 + fold), q.y, z * (1 + fold)); };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) pos.push(...ring(i / N, (j / M) * Math.PI * 2).toArray());
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(idx); tg.computeVertexNormals(); shirt.side = shirtEdge.side = THREE.DoubleSide; add(body, tg, shirt);
  add(body, tube([V(0, 3.4, 0.02), V(0, 4.1, 0.06), V(0, 5.0, 0.1)], (t) => 0.66 - 0.05 * Math.sin(Math.PI * t), 16, 40), skin);
  // планка с пуговицами
  const strip = []; for (let i = 0; i <= 14; i++) { const t = 0.1 + (i / 14) * 0.83; strip.push(ring(t, Math.PI / 2).add(V(0, 0, 0.012))); }
  add(body, tube(strip, () => 0.17, 40, 12, 0.14), shirtEdge); for (const i of [6, 8, 10, 12]) add(body, new THREE.CylinderGeometry(0.06, 0.06, 0.035, 24).rotateX(Math.PI / 2), std('#2c2c30', 0.3), 0, strip[i].y, strip[i].z + 0.04);
  // воротник: отворот с острыми углами спереди
  const cg = [], ci = [], CN = 60; for (let i = 0; i <= CN; i++) { const a = Math.PI / 2 + 0.3 + (i / CN) * (Math.PI * 2 - 0.6), fr = Math.min(i, CN - i) / CN, tip = smooth(0.2, 0.02, fr), cx = Math.cos(a), cz = Math.sin(a); [[0.7, 3.8], [0.74, 4.2 - 0.3 * tip], [0.83, 4.2 - 0.31 * tip], [1.0 + 0.04 * tip, 3.82 - 0.36 * tip], [1.06 + 0.1 * tip, 3.62 - 0.72 * tip]].forEach(([r, y], k) => { const sp = tip * 0.3 * (k > 2 ? k - 2 : 0) * (i < CN / 2 ? -1 : 1); cg.push(cx * r + sp * 0.75, y, cz * r * 0.98 + (k > 2 ? tip * 0.05 : 0)); }); }
  for (let i = 0; i < CN; i++) for (let k = 0; k < 4; k++) { const q = i * 5 + k; ci.push(q, q + 1, q + 5, q + 1, q + 6, q + 5); }
  const cgeo = new THREE.BufferGeometry(); cgeo.setAttribute('position', new THREE.Float32BufferAttribute(cg, 3)); cgeo.setIndex(ci); cgeo.computeVertexNormals(); add(body, cgeo, shirtEdge);

  /* руки: левая опущена, правая грозит пальцем */
  const sleeve = (p, r0, r1) => tube(p, (t) => r0 + (r1 - r0) * t + 0.018 * Math.sin(t * 26), 40, 24);
  add(body, sleeve([V(1.2, 3.02, 0), V(1.82, 2.72, 0), V(2.22, 1.9, 0.02), V(2.38, 0.8, 0.15), V(2.35, -0.4, 0.45), V(2.2, -1.8, 0.9)], 0.6, 0.4), shirt);
  add(body, sleeve([V(-1.2, 3.02, 0), V(-1.82, 2.72, 0.03), V(-2.26, 2.0, 0.25), V(-2.62, 0.95, 0.85)], 0.6, 0.5), shirt);
  const arm = new THREE.Group(); arm.position.set(-2.62, 0.95, 0.85); body.add(arm); add(arm, new THREE.SphereGeometry(0.505, 32, 24), shirt);
  add(arm, sleeve([V(0, 0, 0), V(0.06, 0.6, 0.3), V(0.14, 1.25, 0.55), V(0.2, 1.75, 0.7)], 0.5, 0.36), shirt); add(arm, tube([V(0.185, 1.62, 0.665), V(0.215, 1.9, 0.74)], () => 0.385, 4, 32), shirtEdge);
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
    const open = talk * (0.35 + 0.65 * Math.abs(Math.sin(t * 7.7) * Math.sin(t * 4.3 + 0.7))); mouth.scale.y = 0.001 + 0.085 * open;
    const blink = t % 3.1 < 0.13 ? 1 : 0; lids.forEach((l) => (l.rotation.x = blink ? 0.5 : -0.4 + 0.1 * talk));
    brows.forEach((b) => { b.rotation.z = b.userData.s * 0.2 * (0.5 + 0.5 * talk); });
  }
  pose(0, { walk: 0, talk: 0, turn: 0 });
  return { root, pose };
}
