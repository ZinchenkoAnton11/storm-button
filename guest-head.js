// Голова гостя: лепка лица, веки и губы с мимикой, щетина по волоску, волнистые волосы прядями
import * as THREE from 'three';
import { mergeGeometries } from './vendor/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), g = (d, s) => Math.exp(-(d * d) / (2 * s * s)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// все размеры сняты с портрета: единица это 270 точек снимка, ноль на переносице
const EYE = { x: 0.45, y: 0.045, r: 0.27, w: 0.192 }, MOUTH = -0.828, PART = 0.12;
const track = (pts) => (y) => { let i = 0; while (i < pts.length - 2 && y > pts[i + 1][0]) i++; const p = (k) => pts[Math.min(pts.length - 1, Math.max(0, k))], [y0, v0] = p(i), [y1, v1] = p(i + 1), t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), h = y1 - y0, m0 = i ? (v1 - p(i - 1)[1]) / (y1 - p(i - 1)[0]) : (v1 - v0) / h, m1 = i < pts.length - 2 ? (p(i + 2)[1] - v0) / (p(i + 2)[0] - y0) : (v1 - v0) / h; return (2 * t ** 3 - 3 * t * t + 1) * v0 + (t ** 3 - 2 * t * t + t) * h * m0 + (3 * t * t - 2 * t ** 3) * v1 + (t ** 3 - t * t) * h * m1; };
const wide = track([[-1.6, 0.0], [-1.57, 0.2], [-1.5, 0.38], [-1.36, 0.56], [-1.16, 0.73], [-0.9, 0.86], [-0.5, 0.935], [-0.05, 0.955], [0.35, 0.93], [0.7, 0.86], [1.0, 0.74], [1.3, 0.54], [1.5, 0.3], [1.58, 0.0]]);
const deep = track([[-1.6, 0.0], [-1.57, 0.42], [-1.5, 0.72], [-1.36, 0.95], [-1.16, 1.05], [-0.9, 1.08], [-0.5, 1.09], [-0.05, 1.1], [0.35, 1.13], [0.7, 1.08], [1.0, 0.94], [1.3, 0.68], [1.5, 0.38], [1.58, 0.0]]);
const hairline = (ax) => 1.09 - 0.02 * g(ax, 0.1) - 0.1 * smooth(0.28, 0.6, ax) - 0.62 * smooth(0.58, 0.97, ax);
const lift = (y) => y - 0.06 * smooth(-0.1, -0.42, y); // низ лица чуть выше
function relief(x, y0) { // насколько лицо выступает вперёд
  const y = lift(y0);
  const ax = Math.abs(x), k = smooth(0.3, -0.4, y), bridge = smooth(0.34, 0.06, y) * (1 - smooth(-0.44, -0.56, y));
  let z = bridge * (0.09 + 0.25 * k) * g(x, 0.082 + 0.03 * k);
  z += 0.2 * g(x, 0.135) * g(y + 0.355, 0.1) + 0.25 * g(ax - 0.212, 0.056) * g(y + 0.42, 0.075); // круглый кончик и крылья
  z -= 0.045 * g(ax - 0.31, 0.035) * g(y + 0.44, 0.09);
  z += 0.08 * g(y - 0.33, 0.1) * g(ax - 0.42, 0.28) - 0.14 * g(ax - 0.42, 0.18) * g(y - 0.06, 0.12); // надбровье и глазницы
  z += 0.055 * g(ax - 0.58, 0.2) * g(y + 0.3, 0.22) - 0.02 * smooth(0.02, 0.0, Math.abs(ax - 0.33 - 0.28 * (-0.5 - y))) * g(y + 0.66, 0.12); // щёки и складка от носа
  z += 0.075 * g(x, 0.36) * g(y + 0.86, 0.2) - 0.05 * g(x, 0.22) * g(y + 1.12, 0.05) + 0.07 * g(x, 0.3) * g(y + 1.36, 0.14);
  return z - 0.026 * g(x, 0.032) * g(y + 0.65, 0.06);
}
const beardAt = (x, y0) => { // где и как густо растёт щетина
  const y = lift(y0), ax = Math.abs(x), arc = -0.625 - 0.95 * Math.max(0, ax - 0.1) ** 1.75, tash = g(y - arc, 0.045) * smooth(0.5, 0.38, ax) * (0.5 + 0.5 * smooth(0.02, 0.12, ax));
  const corner = g(ax - 0.455, 0.05) * smooth(-0.78, -0.9, y) * smooth(-1.4, -1.1, y), chin = smooth(-1.2, -1.36, y) * smooth(0.72, 0.5, ax), tuft = g(x, 0.12) * g(y + 1.1, 0.045), side = smooth(0.6, 0.8, ax) * smooth(-0.55, -0.85, y), low = 0.14 * smooth(-1.05, -1.2, y);
  return Math.min(1, tash * 0.8 + corner * 0.6 + chin * 0.72 + tuft * 1.0 + side * 0.55 + low);
};
function surface(dx, dy, dz) { // направление на шаре: высота задаёт сечение, угол место на нём
  const y = dy > 0 ? 1.58 * dy : 1.55 * dy, r = Math.hypot(dx, dz) || 1, cx = dx / r, cz = dz / r, f = smooth(0, 0.45, cz), s = y < 0 ? y * 1.032 : y, x = wide(s) * Math.sign(cx) * Math.abs(cx) ** 0.93;
  return [x, y, (cz > 0 ? deep(s) * cz ** 0.93 : 1.2 * deep(s) * cz * (1 - 0.35 * smooth(-0.5, -1.4, y))) + f * smooth(0, 0.12, r) * relief(x, y), f];
}
const faceZ = (x, y) => { const s = y < 0 ? y * 1.032 : y, c = Math.min(0.9999, Math.abs(x) / Math.max(0.05, wide(s))) ** (1 / 0.93); return deep(s) * Math.sqrt(1 - c * c) ** 0.93 + smooth(0, 0.45, Math.sqrt(1 - c * c)) * relief(x, y); };

const TONE = Object.fromEntries(Object.entries({ skin: '#cf9d88', red: '#cb6a5b', shade: '#b27a68', lip: '#a25450', seam: '#6b2f2b', beard: '#77543f', scalp: '#2a1a12', mouth: '#1c0606' }).map(([k, v]) => [k, new THREE.Color(v)]));
function colorAt(c, x, y1, f = 1) {
  const y = lift(y1);
  const ax = Math.abs(x); c.copy(TONE.skin);
  c.lerp(TONE.red, f * (0.5 * g(ax - 0.56, 0.2) * g(y + 0.36, 0.2) + 0.42 * g(x, 0.2) * g(y + 0.4, 0.12) + 0.1 * g(x, 0.3) * g(y - 0.7, 0.2)));
  c.lerp(TONE.shade, f * (0.5 * g(ax - EYE.x, 0.2) * g(y - 0.07, 0.13) + 0.5 * g(x, 0.2) * g(y + 0.555, 0.03) + 0.5 * g(ax - 0.3, 0.025) * g(y + 0.45, 0.07) + 0.45 * g(ax - 0.17, 0.05) * g(y + 0.1, 0.2)));
  c.lerp(TONE.beard, f * 0.5 * beardAt(x, y1)); return c.lerp(TONE.scalp, 0.92 * smooth(-0.02, 0.1, y - hairline(ax)) * smooth(0, 0.1, y - 0.2));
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
    const eye = Math.hypot((ax - EYE.x) / 0.25, (y - EYE.y) / 0.16), lips = Math.hypot(x / 0.44, (y - MOUTH) / 0.24), sink = f > 0.5 ? 0.3 * Math.max(smooth(1, 0.8, eye), smooth(1, 0.8, lips)) : 0; // под веками и губами ямка
    hp.setXYZ(i, x, y, z - sink); colorAt(c, x, y, f); c.multiplyScalar(1 + spread(0.012)); if (y > -1.05) c.lerp(TONE.scalp, 0.92 * smooth(0.3, 0.02, z)); if (f > 0.5) c.lerp(TONE.mouth, smooth(0.86, 0.72, lips)); c.toArray(col, i * 3);
  }
  hg.setAttribute('color', new THREE.BufferAttribute(col, 3)); hg.computeVertexNormals(); add(head, hg, skinM);
  for (const s of [-1, 1]) { const n = add(head, new THREE.SphereGeometry(0.046, 20, 14).scale(1.2, 0.72, 0.7), std('#3d1813', 0.9), s * 0.118, -0.428, faceZ(0.118, -0.428) - 0.012); n.rotation.z = s * 0.35; }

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
  const q = document.createElement('canvas'); q.width = 1024; q.height = 512; const k = q.getContext('2d'); const wh = k.createLinearGradient(0, 200, 0, 300); wh.addColorStop(0, '#6e5f58'); wh.addColorStop(0.45, '#c9bfb7'); wh.addColorStop(1, '#ddd4cc'); k.fillStyle = wh; k.fillRect(0, 0, 1024, 512); k.translate(256, 256);
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.3; k.strokeStyle = '#c4685a26'; k.lineWidth = 1.4; k.beginPath(); k.moveTo(Math.cos(a) * 140, Math.sin(a) * 140); k.quadraticCurveTo(Math.cos(a + 0.15) * 110, Math.sin(a + 0.15) * 110, Math.cos(a) * 82, Math.sin(a) * 82); k.stroke(); }
  const R = 52, ir = k.createRadialGradient(0, 0, 17, 0, 0, R); [[0, '#57503f'], [0.35, '#4a524d'], [0.8, '#394346'], [1, '#101517']].forEach(([a, b]) => ir.addColorStop(a, b)); k.fillStyle = ir; k.beginPath(); k.arc(0, 0, R, 0, 7); k.fill();
  for (let i = 0; i < 150; i++) { const a = rnd() * 6.3, r0 = 20 + rnd() * 7, r1 = 35 + rnd() * 13; k.strokeStyle = rnd() > 0.5 ? '#c3cdb23a' : '#1c26283a'; k.lineWidth = 1.5; k.beginPath(); k.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); k.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); k.stroke(); }
  k.fillStyle = '#060606'; k.beginPath(); k.arc(0, 0, 20, 0, 7); k.fill(); const iris = new THREE.CanvasTexture(q); iris.colorSpace = THREE.SRGBColorSpace; iris.anisotropy = 4;
  const eyes = [], lids = [], brows = [], hairs = { pos: [], nor: [], col: [] };
  // волосок: тонкий треугольник от корня к кончику
  const bristle = (out, p, d, len, w, tone) => { const s = V(d.y, -d.x, 0).normalize().multiplyScalar(w), e = p.clone().addScaledVector(d, len); out.pos.push(p.x - s.x, p.y - s.y, p.z, p.x + s.x, p.y + s.y, p.z, e.x, e.y, e.z); for (let i = 0; i < 3; i++) { out.nor.push(p.x * 0.5, 0.25, 1); out.col.push(tone, tone * 0.72, tone * 0.52); } };
  const fur = (to, h, x = 0, y = 0, z = 0) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(h.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(h.nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(h.col, 3)); geo.normalizeNormals(); const o = add(to, geo, furM, x, y, z); o.castShadow = false; return o; };
  const furM = new THREE.MeshPhysicalMaterial({ roughness: 0.9, specularIntensity: 0.12, vertexColors: true, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const ez = faceZ(EYE.x, EYE.y) - 0.185, ex = s * EYE.x; const ball = add(head, new THREE.SphereGeometry(EYE.r, 48, 32), new THREE.MeshPhysicalMaterial({ map: iris, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }), ex, EYE.y, ez); ball.rotation.y = -s * 0.03; eyes.push(ball);
    const dome = (x, y) => ez + Math.sqrt(Math.max(0.0004, (EYE.r + 0.016) ** 2 - (x - ex) ** 2 - (y - EYE.y) ** 2));
    // state: [верх, низ] насколько раскрыт глаз
    const shape = (u, t, [hi, lo], o) => { const a = u * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), tilt = -0.02 * ca * s * s, ix = ex + EYE.w * ca, bow = Math.sqrt(Math.max(0, 1 - Math.abs(ca) ** 2.3)), iy = EYE.y + tilt + (sa > 0 ? hi : -lo) * bow, m = t ** 1.15, x = mix(ix, ex + 0.27 * ca, m), y = mix(iy, EYE.y + 0.18 * sa, m); const b = smooth(0.15, 1, t), crease = sa > 0 ? 0.02 * g(t - 0.48, 0.09) * bow : 0.008 * g(t - 0.5, 0.12) * bow; return o.set(x, y, Math.max(mix(dome(x, y), faceZ(x, y) + 0.004, b), dome(x, y) - 0.4 * smooth(0.75, 1, t)) - crease - (t === 0 ? 0.022 : 0)); };
    const paint = (c, x, y, t, u) => { colorAt(c, x, y); const up = Math.sin(u * Math.PI * 2) > 0; c.lerp(TONE.red, 0.3 * smooth(0.3, 0, t)); if (up) { c.lerp(TONE.seam, 0.55 * g(t - 0.48, 0.05)); c.multiplyScalar(1 - 0.72 * smooth(0.09, 0.0, t)); } else c.multiplyScalar(1 - 0.25 * smooth(0.06, 0, t)); };
    lids.push(patch(72, 22, shape, paint, [[0.064, 0.054], [-0.047, 0.051], [0.044, 0.044]]));
    // брови: густые, гуще к переносице, волоски ложатся к виску
    const h = { pos: [], nor: [], col: [] }, line = (t) => [mix(0.13, 0.86, t), 0.27 + 0.4 * t - 0.43 * t * t], [mx, my] = line(0.3), mz = faceZ(mx, my);
    for (let i = 0; i < 1300; i++) { const t = rnd() ** 1.08, [bx, by] = line(t), half = 0.07 * (1 - 0.7 * smooth(0.55, 1, t)) * smooth(-0.15, 0.15, t), v = spread(1), x = bx, y = by + v * half, d = V(s * mix(0.25, 1, smooth(0, 0.3, t)), mix(0.95, -0.12, smooth(0, 0.45, t)) - v * 0.28, 0.12 - 0.35 * t).normalize(); bristle(h, V(s * (x - mx), y - my, faceZ(x, y) - mz + 0.008 + rnd() * 0.018), d, 0.09 + rnd() * 0.05, 0.0032, 0.014 + rnd() * 0.035); }
    const b = fur(head, h, s * mx, my, mz); b.userData.s = s; brows.push(b);
  }
  for (let i = 0, n = 0; i < 90000 && n < 10500; i++) { const x = spread(1.02), y = mix(-1.52, -0.3, rnd()), d = beardAt(x, y); if (rnd() > d ** 1.35 || Math.hypot(x / 0.375, (y - MOUTH) / 0.15) < 1) continue; const z = faceZ(x, y); if (z < 0.1) continue; n++; const low = smooth(-0.95, -1.4, y); bristle(hairs, V(x, y, z + 0.002), V(x * 0.55 + spread(0.3), -1, 0.3 + 0.35 * low).normalize(), 0.028 + rnd() * 0.04 + 0.012 * low, 0.0018, 0.03 + rnd() * 0.085); }
  fur(head, hairs);

  /* губы и рот */
  const lipShape = (u, t, [open, wide], o) => {
    const a = u * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), up = sa > 0, W = 0.355 * wide, bow = Math.max(0, 1 - Math.abs(ca) ** 2.2), ix = W * 0.97 * ca, iy = MOUTH - 0.012 * ca * ca + 0.012 * g(ca, 0.25) + (up ? open * 0.2 : -open * 0.8) * bow;
    const lx = W * 1.03 * ca, ly = MOUTH + (up ? 0.118 * bow ** 1.25 * (1 - 0.13 * g(ca, 0.1)) + open * 0.2 * bow : -0.128 * bow ** 0.85 - open * 0.85 * bow), ox = 0.47 * ca, oy = MOUTH + 0.265 * sa - (up ? 0 : open * 0.3 * bow), L = 0.5; let x, y, z;
    if (t < L) { const m = t / L; x = mix(ix, lx, m); y = mix(iy, ly, m); z = 0.01 + (up ? 0.034 : 0.05) * Math.sin(Math.PI * (0.18 + 0.72 * m)) * bow ** 0.6 - 0.05 * (1 - smooth(0, 0.25, m)); } else { const m = (t - L) / (1 - L); x = mix(lx, ox, m); y = mix(ly, oy, m); z = 0.006 + 0.012 * (1 - m) * bow; }
    return o.set(x, y, faceZ(x, y) + z);
  };
  const lips = patch(88, 24, lipShape, (c, x, y, t, u) => { const l = 1 - smooth(0.3, 0.62, t); colorAt(c, x, y); c.lerp(TONE.lip, 0.8 * l * (Math.sin(u * Math.PI * 2) > 0 ? 1 : 0.86)); c.lerp(TONE.seam, 0.8 * smooth(0.13, 0, t)); }, [[0, 1], [0.17, 0.93], [0.02, 0.8]]);
  const teeth = add(head, new THREE.CylinderGeometry(0.27, 0.26, 0.09, 40, 1, true, -0.85, 1.7), std('#e9e2d6', 0.3, { side: THREE.DoubleSide }), 0, MOUTH + 0.015, faceZ(0, MOUTH) - 0.36); teeth.castShadow = false;

  /* очки: тонкая оправа, скруглённая книзу */
  const rimM = std('#1b1a1c', 0.25, { metalness: 0.85 }), silver = std('#cfcac3', 0.2, { metalness: 1 }), Z = faceZ(EYE.x, EYE.y) + 0.5, bent = (x) => Z - 0.13 * x * x;
  for (const s of [-1, 1]) {
    const lens = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), m = (Math.abs(ca) ** 2.35 + Math.abs(sa) ** 2.35) ** (-1 / 2.35), x = s * (0.51 + ca * m * 0.383 * (1 + 0.03 * sa)); lens.push(V(x, -0.07 + sa * m * 0.337, bent(x))); }
    add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lens, true), 120, 0.0115, 10, true), rimM);
    const lg = new THREE.ShapeGeometry(new THREE.Shape(lens.map((p) => new THREE.Vector2(p.x, p.y)))); for (let i = 0; i < lg.attributes.position.count; i++) lg.attributes.position.setZ(i, bent(lg.attributes.position.getX(i)));
    const gl = add(head, lg, new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: 0.05, roughness: 0.02, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide })); gl.castShadow = false; gl.renderOrder = 3;
    add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.885, 0.07, bent(0.885)), V(s * 0.97, 0.075, bent(0.885) - 0.04), V(s * 1.0, 0.075, 0.7), V(s * 1.0, 0.05, 0)]), 28, 0.017, 8), silver);
    add(head, new THREE.SphereGeometry(0.028, 14, 10).scale(0.7, 1.2, 0.7), silver, s * 0.165, -0.05, bent(0) - 0.07); add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.14, 0.04, bent(0)), V(s * 0.165, 0, bent(0) - 0.05), V(s * 0.155, -0.04, bent(0) - 0.07)]), 10, 0.007, 6), silver);
  }
  add(head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.15, 0.09, bent(0.15)), V(-0.08, 0.145, Z + 0.015), V(0.08, 0.145, Z + 0.015), V(0.15, 0.09, bent(0.15))]), 20, 0.0115, 8), silver);

  /* волосы */
  const hc = document.createElement('canvas'); hc.width = hc.height = 1024; const hx = hc.getContext('2d'); hx.lineCap = 'round';
  for (let v = 0; v < 4; v++) { const tips = [0.3, 0.52, 0.72].map((x) => x + spread(0.08)); hx.save(); hx.beginPath(); hx.rect(v * 256, 0, 256, 1024); hx.clip();
    for (let i = 0; i < 190; i++) { const a = 0.05 + 0.9 * rnd(), tip = tips[Math.min(2, Math.floor(a * 3))] + spread(0.09), e = 1 - 0.04 - 0.3 * rnd() ** 2, L = 70 + rnd() * 185, X = (x) => (v + x) * 256; hx.strokeStyle = `rgb(${L},${L * 0.97},${L * 0.94})`; hx.lineWidth = 1.6 + rnd() * 2.6; hx.beginPath(); hx.moveTo(X(a), 1034 - 150 * rnd() ** 1.6); hx.bezierCurveTo(X(a + spread(0.05)), 700, X(mix(a, tip, 0.35) + spread(0.06)), 360, X(mix(a, tip, 0.86)), 1024 * (1 - e)); hx.stroke(); } hx.restore(); }
  const strands = new THREE.CanvasTexture(hc); strands.colorSpace = THREE.SRGBColorSpace; strands.anisotropy = 8;
  const hairM = new THREE.MeshPhysicalMaterial({ map: strands, bumpMap: strands, bumpScale: 1.2, vertexColors: true, color: '#4c392d', roughness: 0.42, specularIntensity: 0.85, specularColor: '#c4a48a', anisotropy: 0.75, anisotropyRotation: Math.PI / 2, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide });
  const on = (d, off) => V(d.x * (0.97 + off), d.y * (1.58 + off), d.z * (1.16 + off));
  const cap = new THREE.SphereGeometry(1, 200, 160), cp = cap.attributes.position, keep = [];
  for (let i = 0; i < cp.count; i++) { const d = V(cp.getX(i), cp.getY(i), cp.getZ(i)), az = Math.abs(Math.atan2(d.x, d.z)); keep.push(d.y * 1.58 > (az < 2.05 ? hairline(Math.abs(d.x * 0.97)) + 0.13 : -0.6)); const p = on(d, 0.05); cp.setXYZ(i, p.x, p.y, p.z); }
  cap.setIndex([...cap.index.array].reduce((out, _, i, a) => (i % 3 === 0 && keep[a[i]] && keep[a[i + 1]] && keep[a[i + 2]] ? out.push(a[i], a[i + 1], a[i + 2]) : 0, out), [])); cap.computeVertexNormals(); add(head, cap, std('#1a100b', 0.8));
  const UP = V(0, 1, 0), locks = [], rad = Math.PI / 180, LAYERS = [[26, 0.06, 0.3, 0.42, 1], [22, 0.13, 0.19, 0.7, 3], [25, 0.21, 0.15, 1, 3]];
  for (const s of [-1, 1]) LAYERS.forEach(([n, lift, w0, shade, strandsIn], layer) => { for (let i = 0; i < n; i++) {
    // пучок: общая волна и длина, внутри несколько лент, которые сходятся к концу
    const u0 = (i + rnd() * 0.8) / n, phase = u0 * 9 + layer * 1.7 + (s > 0 ? 1.3 : 0) + spread(0.9), vol = lift + rnd() * 0.13, end = -1.0 - 0.22 * smooth(0, 0.4, u0) - 0.05 * layer + spread(0.22), flick = rnd() < 0.4 ? 0.22 + rnd() * 0.26 : -0.06, amp = 0.7 + rnd() * 0.6, tone = shade * (0.6 + rnd() * 0.6);
    for (let c = 0; c < strandsIn; c++) {
      const off = strandsIn > 1 ? (c - 1) * 0.022 : 0, u = Math.min(1, Math.max(0, u0 + off)), m = (47 + u * 108) * rad, A = (70 + (u0 + off * 0.6) * 110) * rad, a0 = V(PART + s * 0.015, Math.sin(m), Math.cos(m)), a1 = V(s * Math.sin(A), 0.05, Math.cos(A)), pts = [];
      for (let k = 0; k <= 7; k++) { const t = k / 7, d = a0.clone().lerp(a1, t); d.y += mix(0.22, 0.26, smooth(0, 0.2, u)) * Math.sin(Math.PI * t) * (1 - 0.35 * u); d.normalize(); pts.push(on(d, 0.07 * (1 - smooth(0, 0.5, t)) + vol * smooth(-0.25, 0.2, t) + 0.13 * Math.sin(Math.PI * Math.min(1, t * 0.85)))); }
      const e = pts[7]; for (let k = 1; k <= 8; k++) { const t = k / 8, o = V(e.x, 0, e.z).normalize(), w = 0.03 * Math.sin(Math.PI * t) - 0.2 * smooth(0.25, 1, t) + flick * smooth(0.65, 1, t); pts.push(V(e.x + o.x * w, e.y + (end - e.y) * t, e.z + o.z * w)); }
      pts.forEach((q, k) => { const T = k / 15, o = V(q.x, Math.max(0, q.y) * 0.8, q.z).normalize(), side = V(-o.z, 0, o.x), A = amp * smooth(0.08, 0.5, T); q.addScaledVector(o, 0.1 * A * Math.sin(phase + T * 13)).addScaledVector(side, 0.13 * A * Math.sin(phase * 1.3 + 1 + T * 11) - (c - 1) * (strandsIn > 1 ? 0.06 : 0) * smooth(0.5, 1, T)); });
      const w = w0 * (0.8 + rnd() * 0.5); locks.push(ribbon(pts, (t) => w * (0.6 + 0.4 * smooth(0, 0.25, t)) * (1 - 0.65 * smooth(0.7, 1, t)), 34, Math.floor(rnd() * 4), tone * (0.85 + rnd() * 0.3)));
    }
  } });
  // пряди от линии роста: поднимаются со лба и уходят в объём, закрывают край
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) {
    const u = (i + rnd()) / 46, x = s * mix(0.0, 0.9, u) + PART * (1 - u), y = hairline(Math.abs(x)) + spread(0.03) - 0.02, z = faceZ(x, y), n = V(x / 0.95, y / 2.5, z / 1.35).normalize(), h = mix(0.2, 0.12, u) + rnd() * 0.08, ph = u * 6 + spread(0.4), sw = s * mix(0.3, 0.12, u), pts = [V(x, y, z).addScaledVector(n, 0.004)];
    for (let k = 1; k <= 6; k++) { const t = k / 6, d = V(x + sw * t * 1.4 + 0.04 * Math.sin(ph + t * 6), y + 0.5 * t * mix(1, 0.35, u) - 0.75 * t * t * mix(0.1, 1.1, u), z - mix(0.75, 0.62, u) * t); d.set(d.x / 0.97, d.y / 1.58, d.z / 1.16).normalize(); pts.push(on(d, 0.03 + h * Math.sin(Math.PI * Math.min(0.62, t * 0.8)))); }
    const w = 0.15 + rnd() * 0.09; locks.push(ribbon(pts, (t) => w * (0.6 + 0.4 * t), 18, Math.floor(rnd() * 4), 0.6 + rnd() * 0.45));
  }
  const mane = add(head, mergeGeometries(locks), hairM); locks.forEach((l) => l.dispose());
  // отдельные волоски вокруг объёма и прядка на лбу
  const wisps = [], wisp = (p, w = 0.007) => wisps.push(ribbon(p, (t) => w * (1 - 0.8 * t), 22, 0, 0.55));
  for (let i = 0; i < 90; i++) { const s = rnd() > 0.5 ? 1 : -1, m = (50 + rnd() * 100) * rad, A = (84 + rnd() * 90) * rad, a0 = V(PART, Math.sin(m), Math.cos(m)), a1 = V(s * Math.sin(A), 0.05, Math.cos(A)), pts = [], h = 0.2 + rnd() * 0.12, stop = 0.45 + rnd() * 0.75, ph = rnd() * 6; for (let k = 0; k <= 6; k++) { const t = (k / 6) * stop, d = a0.clone().lerp(a1, Math.min(1, t)); d.y += 0.36 * Math.sin(Math.PI * Math.min(1, t)); d.normalize(); const p = on(d, h * smooth(-0.1, 0.4, t) + 0.17 * Math.sin(Math.PI * Math.min(1, t)) + 0.03 * Math.sin(ph + t * 6)); if (t > 1) p.y -= (t - 1) * 3; pts.push(p); } wisp(pts); }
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
