// Голова гостя: лепка лица, веки и губы с мимикой, щетина по волоску, волнистые волосы прядями
import * as THREE from 'three';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), g = (d, s) => Math.exp(-(d * d) / (2 * s * s)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const EYE = { x: 0.445, y: 0.08, r: 0.27, w: 0.215 }, MOUTH = -0.86, PART = 0.09;

const hairline = (ax) => 1.13 - 0.06 * g(ax, 0.16) - 0.62 * smooth(0.45, 0.98, ax) ** 1.5; // где кончается лоб
const width = (y) => 1.09 * (1 - 0.17 * smooth(-0.25, -1.5, y)) * (1 + 0.09 * g(y + 1.0, 0.36));
function relief(x, y) { // насколько лицо выступает вперёд
  const ax = Math.abs(x), k = smooth(0.34, -0.42, y), nose = smooth(0.36, 0.0, y) * (1 - smooth(-0.46, -0.58, y));
  let z = nose * (0.06 + 0.33 * k) * g(x, 0.085 + 0.045 * k);
  z += 0.05 * g(x, 0.12) * g(y + 0.38, 0.1) + 0.15 * g(ax - 0.17, 0.05) * g(y + 0.44, 0.068) + 0.035 * g(x, 0.085) * g(y + 0.41, 0.07) - 0.03 * g(ax - 0.25, 0.035) * g(y + 0.42, 0.08); // кончик и крылья
  z += 0.075 * g(y - 0.37, 0.1) * g(ax - 0.42, 0.28) - 0.15 * g(ax - 0.42, 0.19) * g(y - 0.1, 0.13); // надбровье и глазницы
  z += 0.05 * g(ax - 0.62, 0.2) * g(y + 0.22, 0.2) - 0.03 * g(ax - 0.66, 0.16) * g(y + 0.78, 0.2); // скулы
  z += 0.07 * g(x, 0.34) * g(y + 0.84, 0.2) - 0.045 * g(x, 0.24) * g(y + 1.07, 0.055) + 0.1 * g(x, 0.3) * g(y + 1.33, 0.16);
  z -= 0.022 * g(x, 0.03) * g(y + 0.66, 0.06);
  return z;
}
const beardAt = (x, y) => { // где и как густо растёт щетина
  const ax = Math.abs(x), tash = g(y + 0.665 + ax * ax * 0.55, 0.05) * smooth(0.5, 0.34, ax) * (0.7 + 0.3 * smooth(0, 0.08, ax));
  const corner = g(ax - 0.445, 0.05) * smooth(-0.72, -0.84, y), chin = smooth(-1.13, -1.27, y), tuft = g(x, 0.12) * g(y + 1.07, 0.05), jaw = smooth(0.6, 0.84, ax) * smooth(-0.35, -0.82, y);
  return Math.min(1, tash + corner * 0.75 + chin * 0.9 + tuft * 0.95 + jaw * 0.7);
};
function surface(dx, dy, dz) {
  const y = 1.58 * dy, f = smooth(0, 0.45, dz);
  return [dx * width(y), y, 1.24 * dz * (1 - 0.07 * smooth(-0.6, -1.5, y)) + f * relief(dx * width(y), y), f];
}
const faceZ = (x, y) => { const dy = y / 1.58, dx = x / width(y); return surface(dx, dy, Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy)))[2]; };

const TONE = Object.fromEntries(Object.entries({ skin: '#dca688', red: '#cc6a55', shade: '#b87d66', lip: '#b8655c', seam: '#6b2f2b', beard: '#6e4c39', scalp: '#2a1a12', mouth: '#1c0606' }).map(([k, v]) => [k, new THREE.Color(v)]));
function colorAt(c, x, y, f = 1) {
  const ax = Math.abs(x); c.copy(TONE.skin);
  c.lerp(TONE.red, f * (0.36 * g(ax - 0.6, 0.2) * g(y + 0.27, 0.19) + 0.34 * g(x, 0.16) * g(y + 0.42, 0.1) + 0.1 * g(x, 0.3) * g(y - 0.7, 0.2)));
  c.lerp(TONE.shade, f * (0.5 * g(ax - EYE.x, 0.2) * g(y - 0.07, 0.13) + 0.4 * g(x, 0.2) * g(y + 0.57, 0.03) + 0.45 * g(ax - 0.235, 0.03) * g(y + 0.45, 0.07) + 0.2 * g(ax - 0.15, 0.04) * g(y + 0.1, 0.2)));
  c.lerp(TONE.beard, f * 0.62 * beardAt(x, y)); return c.lerp(TONE.scalp, 0.92 * smooth(-0.02, 0.1, y - hairline(ax)) * smooth(0, 0.1, y - 0.2));
}

// лента пряди: ширина поперёк головы, лёгкий желобок, мягкие нормали общего объёма
function ribbon(points, w, seg, column, tint) {
  const c = new THREE.CatmullRomCurve3(points), pos = [], nor = [], uv = [], col = [], idx = [], P = V(), T = V(), N = V(), S = V(), A = 4;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg; c.getPoint(t, P); c.getTangent(t, T); N.set(P.x, P.y - Math.max(-0.9, Math.min(0.35, P.y)) * 0.92, P.z).normalize(); S.crossVectors(T, N).normalize(); N.crossVectors(S, T).normalize();
    const half = w(t) / 2, k = tint * (0.62 + 0.38 * smooth(0, 0.3, t)) * (1 + 0.28 * smooth(0.55, 1, t));
    for (let j = 0; j <= A; j++) { const q = (j / A) * 2 - 1, up = (1 - q * q) * half * 0.42; pos.push(P.x + S.x * q * half + N.x * up, P.y + S.y * q * half + N.y * up, P.z + S.z * q * half + N.z * up); nor.push(N.x + S.x * q * 0.55, N.y + S.y * q * 0.55, N.z + S.z * q * 0.55); uv.push((column + 0.02 + (j / A) * 0.96) / 4, t); col.push(k, k * 0.97, k * 0.94); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < A; j++) { const q = i * (A + 1) + j; idx.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); }
  const geo = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); geo.setIndex(idx); return geo;
}

export function createHead({ add, std, rnd }) {
  const head = new THREE.Group(), spread = (a) => (rnd() - 0.5) * 2 * a, c = new THREE.Color();

  /* кожа */
  const pc = document.createElement('canvas'); pc.width = pc.height = 256; const pg = pc.getContext('2d'); pg.fillStyle = '#808080'; pg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { pg.fillStyle = rnd() > 0.5 ? '#ffffff22' : '#00000030'; pg.beginPath(); pg.arc(rnd() * 256, rnd() * 256, 0.6 + rnd() * 1.3, 0, 7); pg.fill(); }
  const pores = new THREE.CanvasTexture(pc); pores.wrapS = pores.wrapT = THREE.RepeatWrapping; pores.repeat.set(14, 9);
  const flesh = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, sheen: 0.4, sheenColor: '#ff9a7a', sheenRoughness: 0.5, clearcoat: 0.08, clearcoatRoughness: 0.45 }), skinM = flesh.clone(); skinM.bumpMap = pores; skinM.bumpScale = 0.5;
  const hg = new THREE.SphereGeometry(1, 280, 210), hp = hg.attributes.position, col = new Float32Array(hp.count * 3), at = V();
  for (let i = 0; i < hp.count; i++) {
    const [x, y, z, f] = surface(hp.getX(i), hp.getY(i), hp.getZ(i)), ax = Math.abs(x);
    const eye = Math.hypot((ax - EYE.x) / 0.27, (y - EYE.y) / 0.17), lips = Math.hypot(x / 0.4, (y - MOUTH) / 0.2), sink = f > 0.5 ? 0.3 * Math.max(smooth(1, 0.8, eye), smooth(1, 0.8, lips)) : 0; // под веками и губами ямка
    hp.setXYZ(i, x, y, z - sink); colorAt(c, x, y, f); c.multiplyScalar(1 + spread(0.012)); if (y > -1.05) c.lerp(TONE.scalp, 0.92 * smooth(0.3, 0.02, z)); if (f > 0.5) c.lerp(TONE.mouth, smooth(0.86, 0.72, lips)); c.toArray(col, i * 3);
  }
  hg.setAttribute('color', new THREE.BufferAttribute(col, 3)); hg.computeVertexNormals(); add(head, hg, skinM);
  for (const s of [-1, 1]) { const n = add(head, new THREE.SphereGeometry(0.05, 20, 14).scale(1.25, 0.6, 0.7), std('#3d1813', 0.9), s * 0.092, -0.535, faceZ(0.09, -0.52) - 0.035); n.rotation.z = s * 0.35; }

  /* лепесток вокруг глаза или рта: ряды от края отверстия наружу, у каждого состояния своя форма */
  function patch(U, W, shape, paint, states) {
    const n = (U + 1) * (W + 1), idx = [], cols = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    const build = (state) => { const a = new Float32Array(n * 3); for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) shape(i / U, j / W, state, at).toArray(a, (i * (W + 1) + j) * 3); return a; };
    const norm = (a) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(a, 3)); q.setIndex(idx); q.computeVertexNormals(); const m = q.attributes.normal; for (let j = 0; j <= W; j++) { const e = U * (W + 1) + j; const x = m.getX(j) + m.getX(e), y = m.getY(j) + m.getY(e), z = m.getZ(j) + m.getZ(e), l = Math.hypot(x, y, z) || 1; m.setXYZ(j, x / l, y / l, z / l); m.setXYZ(e, x / l, y / l, z / l); } return m.array; };
    for (let i = 0; i < U; i++) for (let j = 0; j < W; j++) { const q = i * (W + 1) + j; idx.push(q, q + 1, q + W + 1, q + 1, q + W + 2, q + W + 1); }
    const base = build(states[0]), bn = norm(base); for (let k = 0; k < n; k++) { paint(c, base[k * 3], base[k * 3 + 1], (k % (W + 1)) / W, Math.floor(k / (W + 1)) / U); c.toArray(cols, k * 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(base, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(bn, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.setIndex(idx); geo.morphTargetsRelative = true;
    const diff = (a, b) => new THREE.BufferAttribute(a.map((v, i) => v - b[i]), 3), later = states.slice(1).map(build);
    geo.morphAttributes.position = later.map((a) => diff(a, base)); geo.morphAttributes.normal = later.map((a) => diff(norm(a), bn)); const o = add(head, geo, flesh); o.material.side = THREE.DoubleSide; return o;
  }

  /* глаза */
  const q = document.createElement('canvas'); q.width = 1024; q.height = 512; const k = q.getContext('2d'); k.fillStyle = '#efe9e2'; k.fillRect(0, 0, 1024, 512); k.translate(256, 256);
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.3; k.strokeStyle = '#c4685a26'; k.lineWidth = 1.4; k.beginPath(); k.moveTo(Math.cos(a) * 140, Math.sin(a) * 140); k.quadraticCurveTo(Math.cos(a + 0.15) * 110, Math.sin(a + 0.15) * 110, Math.cos(a) * 82, Math.sin(a) * 82); k.stroke(); }
  const R = 62, ir = k.createRadialGradient(0, 0, 20, 0, 0, R); [[0, '#6e6549'], [0.35, '#59645a'], [0.8, '#435053'], [1, '#161d20']].forEach(([a, b]) => ir.addColorStop(a, b)); k.fillStyle = ir; k.beginPath(); k.arc(0, 0, R, 0, 7); k.fill();
  for (let i = 0; i < 150; i++) { const a = rnd() * 6.3, r0 = 24 + rnd() * 8, r1 = 42 + rnd() * 16; k.strokeStyle = rnd() > 0.5 ? '#c3cdb23a' : '#1c26283a'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); k.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); k.stroke(); }
  k.fillStyle = '#060606'; k.beginPath(); k.arc(0, 0, 25, 0, 7); k.fill(); const iris = new THREE.CanvasTexture(q); iris.colorSpace = THREE.SRGBColorSpace; iris.anisotropy = 4;
  const eyes = [], lids = [], brows = [], hairs = { pos: [], nor: [], col: [] };
  // волосок: тонкий треугольник от корня к кончику
  const bristle = (out, p, d, len, w, tone) => { const s = V(d.y, -d.x, 0).normalize().multiplyScalar(w), e = p.clone().addScaledVector(d, len); out.pos.push(p.x - s.x, p.y - s.y, p.z, p.x + s.x, p.y + s.y, p.z, e.x, e.y, e.z); for (let i = 0; i < 3; i++) { out.nor.push(p.x * 0.5, 0.25, 1); out.col.push(tone, tone * 0.72, tone * 0.52); } };
  const fur = (to, h, x = 0, y = 0, z = 0) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(h.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(h.nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(h.col, 3)); geo.normalizeNormals(); const o = add(to, geo, furM, x, y, z); o.castShadow = false; return o; };
  const furM = new THREE.MeshPhysicalMaterial({ roughness: 0.9, specularIntensity: 0.12, vertexColors: true, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const ez = faceZ(EYE.x, EYE.y) - 0.185, ex = s * EYE.x; const ball = add(head, new THREE.SphereGeometry(EYE.r, 48, 32), new THREE.MeshPhysicalMaterial({ map: iris, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }), ex, EYE.y, ez); ball.rotation.y = -s * 0.03; eyes.push(ball);
    const dome = (x, y) => ez + Math.sqrt(Math.max(0.0004, (EYE.r + 0.016) ** 2 - (x - ex) ** 2 - (y - EYE.y) ** 2));
    // state: [верх, низ] насколько раскрыт глаз
    const shape = (u, t, [hi, lo], o) => { const a = u * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), tilt = -0.02 * ca * s * s, ix = ex + EYE.w * ca, bow = Math.sqrt(Math.max(0, 1 - Math.abs(ca) ** 2.3)), iy = EYE.y + tilt + (sa > 0 ? hi : -lo) * bow, m = t ** 1.15, x = mix(ix, ex + 0.29 * ca, m), y = mix(iy, EYE.y + 0.19 * sa, m); const b = smooth(0.15, 1, t), crease = sa > 0 ? 0.02 * g(t - 0.48, 0.09) * bow : 0.008 * g(t - 0.5, 0.12) * bow; return o.set(x, y, Math.max(mix(dome(x, y), faceZ(x, y) + 0.004, b), dome(x, y) - 0.4 * smooth(0.75, 1, t)) - crease - (t === 0 ? 0.022 : 0)); };
    const paint = (c, x, y, t, u) => { colorAt(c, x, y); const up = Math.sin(u * Math.PI * 2) > 0; c.lerp(TONE.red, 0.3 * smooth(0.3, 0, t)); if (up) { c.lerp(TONE.seam, 0.55 * g(t - 0.48, 0.05)); c.multiplyScalar(1 - 0.72 * smooth(0.09, 0.0, t)); } else c.multiplyScalar(1 - 0.25 * smooth(0.06, 0, t)); };
    lids.push(patch(72, 22, shape, paint, [[0.1, 0.085], [-0.07, 0.078], [0.062, 0.06]]));
    // брови: густые, гуще к переносице, волоски ложатся к виску
    const h = { pos: [], nor: [], col: [] }, line = (t) => [mix(0.15, 0.78, t), 0.345 + 0.12 * Math.sin(Math.PI * (0.12 + 0.68 * t)) - 0.035 * t], [mx, my] = line(0.3), mz = faceZ(mx, my);
    for (let i = 0; i < 620; i++) { const t = rnd() ** 1.08, [bx, by] = line(t), half = 0.068 * (1 - 0.62 * smooth(0.55, 1, t)) * smooth(-0.12, 0.12, t), v = spread(1), x = bx, y = by + v * half, d = V(s * mix(0.25, 1, smooth(0, 0.3, t)), mix(0.95, -0.12, smooth(0, 0.45, t)) - v * 0.28, 0.12 - 0.35 * t).normalize(); bristle(h, V(s * (x - mx), y - my, faceZ(x, y) - mz + 0.008 + rnd() * 0.018), d, 0.1 + rnd() * 0.06, 0.0052, 0.016 + rnd() * 0.03); }
    const b = fur(head, h, s * mx, my, mz); b.userData.s = s; brows.push(b);
  }
  for (let i = 0, n = 0; i < 60000 && n < 6200; i++) { const x = spread(1.02), y = mix(-1.56, -0.3, rnd()), d = beardAt(x, y); if (rnd() > d ** 1.5 || Math.hypot(x / 0.3, (y - MOUTH) / 0.1) < 1) continue; const z = faceZ(x, y); if (z < 0.1) continue; n++; const low = smooth(-0.95, -1.4, y); bristle(hairs, V(x, y, z + 0.002), V(x * 0.55 + spread(0.3), -1, 0.3 + 0.35 * low).normalize(), 0.04 + rnd() * 0.045 + 0.02 * low, 0.0036, 0.035 + rnd() * 0.09); }
  fur(head, hairs);

  /* губы и рот */
  const lipShape = (u, t, [open, wide], o) => {
    const a = u * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), up = sa > 0, W = 0.31 * wide, bow = Math.max(0, 1 - Math.abs(ca) ** 2.2), ix = W * 0.97 * ca, iy = MOUTH - 0.012 * ca * ca + 0.012 * g(ca, 0.25) + (up ? open * 0.2 : -open * 0.8) * bow;
    const lx = W * 1.03 * ca, ly = MOUTH + (up ? 0.084 * bow * (1 - 0.14 * g(ca, 0.13)) + open * 0.2 * bow : -0.112 * bow ** 0.8 - open * 0.85 * bow), ox = 0.42 * ca, oy = MOUTH + 0.215 * sa - (up ? 0 : open * 0.3 * bow), L = 0.5; let x, y, z;
    if (t < L) { const m = t / L; x = mix(ix, lx, m); y = mix(iy, ly, m); z = 0.01 + (up ? 0.045 : 0.062) * Math.sin(Math.PI * (0.18 + 0.72 * m)) * bow ** 0.6 - 0.05 * (1 - smooth(0, 0.25, m)); } else { const m = (t - L) / (1 - L); x = mix(lx, ox, m); y = mix(ly, oy, m); z = 0.006 + 0.012 * (1 - m) * bow; }
    return o.set(x, y, faceZ(x, y) + z);
  };
  const lips = patch(88, 24, lipShape, (c, x, y, t, u) => { const l = 1 - smooth(0.42, 0.58, t); colorAt(c, x, y); c.lerp(TONE.lip, 0.9 * l * (Math.sin(u * Math.PI * 2) > 0 ? 1 : 0.86)); c.lerp(TONE.seam, 0.8 * smooth(0.13, 0, t)); }, [[0, 1], [0.17, 0.93], [0.02, 0.8]]);
  const teeth = add(head, new THREE.CylinderGeometry(0.27, 0.26, 0.09, 40, 1, true, -0.85, 1.7), std('#e9e2d6', 0.3, { side: THREE.DoubleSide }), 0, MOUTH + 0.015, faceZ(0, MOUTH) - 0.36); teeth.castShadow = false;

  /* очки: тонкая оправа, скруглённая книзу */
  const rimM = std('#1b1a1c', 0.25, { metalness: 0.85 }), silver = std('#cfcac3', 0.2, { metalness: 1 }), Z = faceZ(EYE.x, EYE.y) + 0.4, bent = (x) => Z - 0.13 * x * x;
  for (const s of [-1, 1]) {
    const lens = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), m = (Math.abs(ca) ** 2.35 + Math.abs(sa) ** 2.35) ** (-1 / 2.35), x = s * (0.485 + ca * m * 0.365 * (1 + 0.035 * sa)); lens.push(V(x, 0.0 + sa * m * 0.335, bent(x))); }
    add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lens, true), 120, 0.0115, 10, true), rimM);
    const lg = new THREE.ShapeGeometry(new THREE.Shape(lens.map((p) => new THREE.Vector2(p.x, p.y)))); for (let i = 0; i < lg.attributes.position.count; i++) lg.attributes.position.setZ(i, bent(lg.attributes.position.getX(i)));
    const gl = add(head, lg, new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: 0.05, roughness: 0.02, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); gl.castShadow = false; gl.renderOrder = 3;
    add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.845, 0.14, bent(0.845)), V(s * 0.96, 0.15, bent(0.845) - 0.05), V(s * 1.07, 0.15, 0.75), V(s * 1.13, 0.12, 0)]), 28, 0.017, 8), silver);
    add(head, new THREE.SphereGeometry(0.028, 14, 10).scale(0.7, 1.2, 0.7), silver, s * 0.155, -0.045, bent(0) - 0.07); add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.14, 0.04, bent(0)), V(s * 0.165, 0, bent(0) - 0.05), V(s * 0.155, -0.04, bent(0) - 0.07)]), 10, 0.007, 6), silver);
  }
  add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.135, 0.08, bent(0.13)), V(-0.07, 0.135, Z + 0.015), V(0.07, 0.135, Z + 0.015), V(0.135, 0.08, bent(0.13))]), 20, 0.0115, 8), silver);

  /* волосы */
  const hc = document.createElement('canvas'); hc.width = hc.height = 1024; const hx = hc.getContext('2d'); hx.lineCap = 'round';
  for (let v = 0; v < 4; v++) { const tips = [0.3, 0.52, 0.72].map((x) => x + spread(0.08)); hx.save(); hx.beginPath(); hx.rect(v * 256, 0, 256, 1024); hx.clip();
    for (let i = 0; i < 190; i++) { const a = 0.05 + 0.9 * rnd(), tip = tips[Math.min(2, Math.floor(a * 3))] + spread(0.09), e = 1 - 0.04 - 0.3 * rnd() ** 2, L = 70 + rnd() * 185, X = (x) => (v + x) * 256; hx.strokeStyle = `rgb(${L},${L * 0.97},${L * 0.94})`; hx.lineWidth = 1.6 + rnd() * 2.6; hx.beginPath(); hx.moveTo(X(a), 1034 - 150 * rnd() ** 1.6); hx.bezierCurveTo(X(a + spread(0.05)), 700, X(mix(a, tip, 0.35) + spread(0.06)), 360, X(mix(a, tip, 0.86)), 1024 * (1 - e)); hx.stroke(); } hx.restore(); }
  const strands = new THREE.CanvasTexture(hc); strands.colorSpace = THREE.SRGBColorSpace; strands.anisotropy = 8;
  const hairM = new THREE.MeshPhysicalMaterial({ map: strands, bumpMap: strands, bumpScale: 1.2, vertexColors: true, color: '#523c2f', roughness: 0.42, specularIntensity: 0.85, specularColor: '#c4a48a', anisotropy: 0.75, anisotropyRotation: Math.PI / 2, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide });
  const on = (d, off) => V(d.x * (1.09 + off), d.y * (1.58 + off), d.z * (1.24 + off));
  const cap = new THREE.SphereGeometry(1, 200, 160), cp = cap.attributes.position, keep = [];
  for (let i = 0; i < cp.count; i++) { const d = V(cp.getX(i), cp.getY(i), cp.getZ(i)), az = Math.abs(Math.atan2(d.x, d.z)); keep.push(d.y * 1.58 > (az < 2.05 ? hairline(Math.abs(d.x * 1.09)) + 0.13 : -0.6)); const p = on(d, 0.05); cp.setXYZ(i, p.x, p.y, p.z); }
  cap.setIndex([...cap.index.array].reduce((out, _, i, a) => (i % 3 === 0 && keep[a[i]] && keep[a[i + 1]] && keep[a[i + 2]] ? out.push(a[i], a[i + 1], a[i + 2]) : 0, out), [])); cap.computeVertexNormals(); add(head, cap, std('#1a100b', 0.8));
  const UP = V(0, 1, 0), locks = [], rad = Math.PI / 180, LAYERS = [[40, 0.07, 0.3, 0.45], [46, 0.13, 0.27, 0.72], [50, 0.2, 0.23, 1]];
  for (const s of [-1, 1]) LAYERS.forEach(([n, lift, w0, shade], layer) => { for (let i = 0; i < n; i++) {
    const u = (i + rnd() * 0.7) / n, m = (47 + u * 108) * rad, A = (71 + u * 108) * rad, a0 = V(PART + s * 0.015, Math.sin(m), Math.cos(m)), a1 = V(s * Math.sin(A), 0.05, Math.cos(A)), vol = lift + rnd() * 0.05, pts = [];
    const phase = u * 7 + layer * 1.1 + (s > 0 ? 0.9 : 0) + spread(0.32), end = -1.02 - 0.3 * smooth(0, 0.45, u) + 0.16 * (2 - layer) * -0.5 + spread(0.16), flip = 0.1 + rnd() * 0.2;
    for (let k = 0; k <= 7; k++) { const t = k / 7, d = a0.clone().lerp(a1, t); d.y += mix(0.2, 0.24, smooth(0, 0.2, u)) * Math.sin(Math.PI * t) * (1 - 0.35 * u); d.normalize(); d.applyAxisAngle(UP, 0.085 * Math.sin(phase + t * 6.5) * smooth(0.1, 0.6, t)).normalize(); const p = on(d, 0.09 * (1 - smooth(0, 0.5, t)) * smooth(0, 0.35, u) + vol * smooth(-0.35, 0.2, t) + 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.1)) * (1 - 0.3 * u) + 0.065 * Math.sin(phase + 1 + t * 7) * smooth(0.1, 0.7, t)); p.z += 0.05 * Math.sin(phase * 1.3 + t * 5.5) * t; pts.push(p); }
    const e = pts[7], out = V(e.x, 0, e.z).normalize(), side = V(-out.z, 0, out.x);
    for (let k = 1; k <= 7; k++) { const t = k / 7, ow = 0.115 * (Math.sin(phase + 8 + t * 6.4) - Math.sin(phase + 8)) - 0.1 * smooth(0, 0.8, t) + flip * smooth(0.72, 1, t), sw = 0.14 * (Math.sin(phase * 1.3 + 5.5 + t * 6.8) - Math.sin(phase * 1.3 + 5.5)) * (0.5 + 0.5 * t) + spread(0.012); pts.push(V(e.x + out.x * ow + side.x * sw, e.y + (end - e.y) * t, e.z + out.z * ow + side.z * sw)); }
    const w = w0 * (0.8 + rnd() * 0.45); locks.push(ribbon(pts, (t) => w * (0.55 + 0.45 * smooth(0, 0.25, t)) * (1 - 0.55 * smooth(0.75, 1, t)), 34, Math.floor(rnd() * 4), shade * (0.62 + rnd() * 0.62)));
  } });
  // пряди от линии роста: поднимаются со лба и уходят в объём, закрывают край
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) {
    const u = (i + rnd()) / 46, x = s * mix(0.0, 1.0, u) + PART * (1 - u), y = hairline(Math.abs(x)) + spread(0.03) - 0.02, z = faceZ(x, y), n = V(x / 1.19, y / 2.5, z / 1.54).normalize(), h = mix(0.2, 0.12, u) + rnd() * 0.08, ph = u * 6 + spread(0.4), sw = s * mix(0.3, 0.12, u), pts = [V(x, y, z).addScaledVector(n, 0.004)];
    for (let k = 1; k <= 6; k++) { const t = k / 6, d = V(x + sw * t * 1.4 + 0.04 * Math.sin(ph + t * 6), y + 0.5 * t * mix(1, 0.35, u) - 0.75 * t * t * mix(0.1, 1.1, u), z - mix(0.75, 0.62, u) * t); d.set(d.x / 1.09, d.y / 1.58, d.z / 1.24).normalize(); pts.push(on(d, 0.03 + h * Math.sin(Math.PI * Math.min(0.62, t * 0.8)))); }
    const w = 0.15 + rnd() * 0.09; locks.push(ribbon(pts, (t) => w * (0.6 + 0.4 * t), 18, Math.floor(rnd() * 4), 0.6 + rnd() * 0.45));
  }
  const mane = add(head, mergeGeometries(locks), hairM); locks.forEach((l) => l.dispose());
  // отдельные волоски вокруг объёма и прядка на лбу
  const wisps = [], wisp = (p, w = 0.007) => wisps.push(ribbon(p, (t) => w * (1 - 0.8 * t), 22, 0, 0.55));
  for (let i = 0; i < 90; i++) { const s = rnd() > 0.5 ? 1 : -1, m = (50 + rnd() * 100) * rad, A = (84 + rnd() * 90) * rad, a0 = V(PART, Math.sin(m), Math.cos(m)), a1 = V(s * Math.sin(A), 0.05, Math.cos(A)), pts = [], h = 0.26 + rnd() * 0.16, stop = 0.45 + rnd() * 0.75, ph = rnd() * 6; for (let k = 0; k <= 6; k++) { const t = (k / 6) * stop, d = a0.clone().lerp(a1, Math.min(1, t)); d.y += 0.36 * Math.sin(Math.PI * Math.min(1, t)); d.normalize(); const p = on(d, h * smooth(-0.1, 0.4, t) + 0.17 * Math.sin(Math.PI * Math.min(1, t)) + 0.03 * Math.sin(ph + t * 6)); if (t > 1) p.y -= (t - 1) * 3; pts.push(p); } wisp(pts); }
  for (let i = 0; i < 9; i++) { const o = spread(0.03), y1 = 0.5 + rnd() * 0.2; wisp([V(-0.03 + o, 1.2, faceZ(0, 1.1) + 0.16), V(-0.13 + o, 1.02, faceZ(0.1, 1.0) + 0.17), V(-0.2 + o, 0.8, faceZ(0.2, 0.8) + 0.09), V(-0.27 + o * 2, y1, faceZ(0.25, y1) + 0.05)], 0.011); }
  add(head, mergeGeometries(wisps), std('#3b2519', 0.5, { side: THREE.DoubleSide })).castShadow = false; wisps.forEach((l) => l.dispose()); mane.receiveShadow = true;

  // blink, anger и open от 0 до 1
  function mood({ blink, anger, open, look = 0 }) {
    lids.forEach((l) => { l.morphTargetInfluences[0] = blink; l.morphTargetInfluences[1] = anger * (1 - blink); });
    lips.morphTargetInfluences[0] = open; lips.morphTargetInfluences[1] = anger * 0.35 * (1 - open);
    brows.forEach((b) => { b.rotation.z = b.userData.s * 0.2 * anger; b.position.y = b.userData.y0 - 0.035 * anger; }); eyes.forEach((e) => (e.rotation.y = look));
  }
  brows.forEach((b) => (b.userData.y0 = b.position.y));
  return { head, mood };
}
