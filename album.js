// Альбом «Личное дело»: лежит на столе, поднимается к камере, листается пальцем
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/jsm/geometries/RoundedBoxGeometry.js';
import { RANKS, MEDALS } from './game.js';

const PW = 3, PH = 4.1, CW = 900, CH = 1230, INK = '#2c2118', SOFT = '#7d6a55';
const sheetCanvas = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; };
const day = (t) => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

function paper(g, title) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#efe4cd'; g.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? '#d9c9a81c' : '#fffaf01f'; g.fillRect((i * 7919) % CW, (i * 104729) % CH, 3 + (i % 9), 2); }
  const e = g.createLinearGradient(0, 0, 130, 0); e.addColorStop(0, '#5a452b70'); e.addColorStop(1, '#5a452b00'); g.fillStyle = e; g.fillRect(0, 0, 130, CH);
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 66px Golos'; g.fillText(title, CW / 2 + 10, 100);
}
function wrap(g, text, x, y, max, step, lines = 3) {
  const out = ['']; for (const w of text.split(' ')) { const t = (out.at(-1) + ' ' + w).trim(); if (g.measureText(t).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = t; }
  out.slice(0, lines).forEach((l, i) => g.fillText(l, x, y + i * step, max)); return out.length;
}
// латунный или тёмный кружок с фаской
function coin(g, x, y, r, on, tone = ['#fff0c4', '#dba953', '#83571b']) {
  g.save(); g.shadowColor = '#3a260f90'; g.shadowBlur = 16; g.shadowOffsetY = 8;
  const f = g.createLinearGradient(x - r, y - r, x + r, y + r); (on ? tone : ['#cdbfa6', '#b9a98d', '#a39275']).forEach((c, i) => f.addColorStop(i / 2, c)); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
  const q = g.createLinearGradient(x - r, y - r, x + r, y + r); (on ? [tone[2], tone[1], tone[0]] : ['#a39275', '#b9a98d', '#cdbfa6']).forEach((c, i) => q.addColorStop(i / 2, c)); g.strokeStyle = q; g.lineWidth = r * 0.1; g.beginPath(); g.arc(x, y, r * 0.84, 0, 7); g.stroke();
}
function drawRanks(c, st) {
  const g = c.getContext('2d'); paper(g, 'Звания');
  RANKS.forEach(([need, name], i) => {
    const y = 270 + i * 196, on = st.total >= need; coin(g, 175, y, 76, on);
    g.fillStyle = on ? '#4a2f0b' : '#7f7058'; const n = i + 1; for (let k = 0; k < n; k++) star(g, 175 + (k - (n - 1) / 2) * 25, y + (n > 3 && k % 2 ? 12 : 0), n > 3 ? 13 : 16);
    g.textAlign = 'left'; g.fillStyle = on ? INK : '#8d7c65'; g.font = '700 42px Golos'; const lines = wrap(g, name, 290, y - 26, 560, 48, 2);
    g.font = '500 33px Golos'; g.fillStyle = SOFT; g.fillText(on ? (st.rankAt[i] ? 'Присвоено ' + day(st.rankAt[i]) : 'Присвоено') : 'Ещё ' + (need - st.total) + ' очков', 290, y + (lines > 1 ? 70 : 28), 560);
  });
}
function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
function drawMedals(c, st, from) {
  const g = c.getContext('2d'); paper(g, 'Медали');
  MEDALS.slice(from, from + 4).forEach((m, i) => {
    const x = 255 + (i % 2) * 410, y = 315 + Math.floor(i / 2) * 510, at = st.medals[m.id], on = !!at;
    const rib = on ? m.ribbon : ['#b5a68b', '#c4b69c']; g.save(); g.translate(x, y - 112); // лента
    [-1, 1].forEach((s) => { g.fillStyle = rib[0]; g.beginPath(); g.moveTo(s * 62, -28); g.lineTo(s * 12, -28); g.lineTo(-s * 8, 62); g.lineTo(s * 26, 74); g.closePath(); g.fill(); g.fillStyle = rib[1]; g.beginPath(); g.moveTo(s * 44, -28); g.lineTo(s * 30, -28); g.lineTo(s * 5, 66); g.lineTo(s * 14, 70); g.closePath(); g.fill(); }); g.restore();
    coin(g, x, y + 22, 92, on, m.tone); g.save(); g.translate(x - 54, y + 22 - 54); g.scale(2.25, 2.25); g.strokeStyle = on ? '#3d2507' : '#83745b'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(m.icon)); g.restore();
    g.textAlign = 'center'; g.fillStyle = on ? INK : '#8d7c65'; g.font = '700 39px Golos'; const n = wrap(g, m.name, x, y + 166, 392, 44, 2);
    g.font = '500 33px Golos'; g.fillStyle = '#6b5842'; wrap(g, on ? 'Вручена ' + day(at) : m.how, x, y + 166 + n * 44 + 2, 385, 39, 3);
  });
}

export function createAlbum({ leatherMap, plushMap, brass }) {
  const root = new THREE.Group(), aniso = 8;
  const mk = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const hide = new THREE.MeshPhysicalMaterial({ color: '#0d3324', roughness: 0.55, normalMap: leatherMap, clearcoat: 0.25, clearcoatRoughness: 0.4 }); hide.normalScale.setScalar(0.8);
  const SKINS = { green: { color: '#0d3324' }, wine: { color: '#4d0b16' }, plush: { color: '#e0709c', roughness: 1, clearcoat: 0, sheen: 1, plush: true }, gold: { color: '#dc9e3e', roughness: 0.42, metalness: 1, bump: 0.22 } };
  function skin(id) { const k = { roughness: 0.55, metalness: 0, clearcoat: 0.25, sheen: 0, ...SKINS[id] }; hide.color.set(k.color); hide.roughness = k.roughness; hide.metalness = k.metalness; hide.clearcoat = k.clearcoat; hide.sheen = k.sheen; hide.sheenColor.set('#ffc4dc'); hide.normalMap = k.plush ? plushMap : leatherMap; hide.normalScale.setScalar(k.plush ? 2.2 : k.bump ?? 0.8); hide.needsUpdate = true; tint(id === 'gold' ? '#2a1602' : id === 'plush' ? '#fff3f8' : '#e8bb6a'); }
  const cream = new THREE.MeshStandardMaterial({ color: '#dccfb4', roughness: 0.95 }), blank = new THREE.MeshStandardMaterial({ color: '#e6dabf', roughness: 0.95, side: THREE.BackSide });
  const add = (to, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const board = () => new RoundedBoxGeometry(PW + 0.16, PH + 0.2, 0.09, 4, 0.04);
  add(root, board(), hide, PW / 2 + 0.04, 0, -0.22); add(root, new THREE.CylinderGeometry(0.235, 0.235, PH + 0.2, 32, 1, false, Math.PI, Math.PI), hide, 0, 0, 0);
  add(root, new THREE.BoxGeometry(PW - 0.04, PH, 0.32), cream, PW / 2, 0, -0.02);
  // закладка: светится, если внутри новое
  const mark = new THREE.MeshStandardMaterial({ color: '#b3130f', roughness: 0.6, emissive: '#ff3020', emissiveIntensity: 0 }); add(root, new THREE.BoxGeometry(0.62, 0.32, 0.02), mark, PW + 0.2, 1.25, 0.05);

  /* обложка */
  const cover = new THREE.Group(); cover.position.z = 0.2; root.add(cover); add(cover, board(), hide, PW / 2 + 0.04, 0, 0);
  for (const x of [0.2, PW - 0.06]) for (const y of [-1, 1]) { const c = add(cover, new RoundedBoxGeometry(0.46, 0.46, 0.115, 3, 0.03), brass, x === 0.2 ? 0.2 : PW - 0.09, y * (PH / 2 - 0.13), 0); c.scale.set(0.95, 0.95, 1); }
  const tc = document.createElement('canvas'); tc.width = 1024; tc.height = 200; const tg = tc.getContext('2d'); tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.font = '700 118px Golos'; tg.letterSpacing = '6px'; const ttex = mk(tc), tint = (c) => { tg.clearRect(0, 0, 1024, 200); tg.fillStyle = c; tg.fillText('ЛИЧНОЕ ДЕЛО', 512, 105, 980); ttex.needsUpdate = true; }; tint('#e8bb6a');
  const title = add(cover, new THREE.PlaneGeometry(2.35, 0.46), new THREE.MeshStandardMaterial({ map: ttex, transparent: true, metalness: 0.6, roughness: 0.35, depthWrite: false }), PW / 2 + 0.05, 1.5, 0.048); title.castShadow = false;
  const pola = new THREE.Group(); pola.position.set(PW / 2 + 0.05, -0.3, 0.062); pola.rotation.z = -0.055; cover.add(pola); add(pola, new RoundedBoxGeometry(2.12, 2.56, 0.03, 2, 0.012), new THREE.MeshStandardMaterial({ color: '#f3efe6', roughness: 0.6 }));
  const pc = document.createElement('canvas'); pc.width = 848; pc.height = 1024; const ptex = mk(pc), pic = add(pola, new THREE.PlaneGeometry(2.12, 2.56), new THREE.MeshStandardMaterial({ map: ptex, roughness: 0.42 }), 0, 0, 0.0165); pic.castShadow = false;
  const clip = add(cover, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.07, -0.3], [-0.07, 0.2], [0, 0.28], [0.07, 0.2], [0.07, -0.38], [0, -0.46], [-0.12, -0.38], [-0.12, 0.12]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 60, 0.014, 8), brass, PW / 2 + 0.55, 1.02, 0.1); clip.rotation.z = -0.1;
  function photo(img) { // снимок встаёт в рамку как есть, только обрезан до квадрата
    const g = pc.getContext('2d'); g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, 848, 1024);
    if (img) g.drawImage(img, 56, 56, 736, 736);
    else { const f = g.createLinearGradient(0, 56, 0, 792); f.addColorStop(0, '#3a4648'); f.addColorStop(1, '#1f2526'); g.fillStyle = f; g.fillRect(56, 56, 736, 736); g.fillStyle = '#5d6b6c'; g.beginPath(); g.arc(424, 350, 118, 0, 7); g.fill(); g.beginPath(); g.ellipse(424, 720, 232, 200, 0, Math.PI, 0); g.fill(); g.fillStyle = '#c9d2d0'; g.textAlign = 'center'; g.font = '600 46px Golos'; g.fillText('Место для фото', 424, 150); }
    g.strokeStyle = '#0002'; g.lineWidth = 3; g.strokeRect(56, 56, 736, 736); g.fillStyle = '#23222b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 128px Caveat'; g.save(); g.translate(424, 902); g.rotate(-0.025); g.fillText('Пердунья года', 0, 0, 740); g.restore(); ptex.needsUpdate = true;
  }

  /* листы */
  const count = 1 + Math.ceil(MEDALS.length / 4), SEG = 22, sheets = [];
  for (let i = 0; i < count; i++) {
    const c = sheetCanvas(), t = mk(c), geo = new THREE.PlaneGeometry(PW - 0.06, PH - 0.06, SEG, 1), z = 0.144 + (count - i) * 0.004;
    const front = add(root, geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }), 0, 0, z), back = add(root, geo, blank, 0, 0, z); front.castShadow = back.castShadow = false; sheets.push({ c, t, geo, f: 0, want: 0, last: -1 });
  }
  function bend(s) { // лист заворачивается от края, корешок на месте
    if (Math.abs(s.f - s.last) < 0.0004) return; s.last = s.f; const p = s.geo.attributes.position, step = (PW - 0.06) / SEG; let x = 0.02, z = 0;
    for (let i = 0; i <= SEG; i++) { p.setX(i, x); p.setX(i + SEG + 1, x); p.setZ(i, z); p.setZ(i + SEG + 1, z); const u = i / SEG, k = Math.min(1, Math.max(0, s.f * 1.55 - (1 - u) * 0.55)), a = 3.02 * k * k * (3 - 2 * k); x += Math.cos(a) * step; z += Math.sin(a) * step; }
    p.needsUpdate = true; s.geo.computeVertexNormals(); s.geo.computeBoundingSphere();
  }
  const hit = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.7, PH + 0.5, 0.9), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(PW / 2, 0, 0.1); root.add(hit);

  let page = -1, open = 0, fresh = false, held = 0, wantHeld = 0, shop = false, small = 0;
  const restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.2)), restP = new THREE.Vector3(), REST = 0.43, dir = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3(), to = new THREE.Vector3();
  const api = {
    root, hit, pages: count, get page() { return page; }, get held() { return held; }, get up() { return wantHeld === 1 && !shop; },
    photo, skin,
    preview(on) { shop = on; wantHeld = on ? 1 : 0; page = -1; }, // показ в магазине, над полкой
    glow(on) { fresh = on; },
    fill(st) { drawRanks(sheets[0].c, st); for (let i = 1; i < count; i++) drawMedals(sheets[i].c, st, (i - 1) * 4); sheets.forEach((s) => (s.t.needsUpdate = true)); },
    lift(on) { shop = false; wantHeld = on ? 1 : 0; if (!on) page = -1; },
    turn(step) { page = Math.min(count - 1, Math.max(-1, page + step)); return page; },
    rest(x, z) { restP.set(x, 0.2, z); },
    // возвращает true, пока что-то движется
    tick(dt, now, camera) {
      const damp = THREE.MathUtils.damp; held = damp(held, wantHeld, 5.5, dt); if (Math.abs(held - wantHeld) < 0.0005) held = wantHeld;
      open = damp(open, page >= 0 ? 1 : 0, 5, dt); cover.rotation.y = -open * 2.95;
      let moving = held > 0 || open > 0.001; sheets.forEach((s, i) => { s.f = damp(s.f, i < page ? 1 : 0, 5, dt); bend(s); });
      small = damp(small, shop ? 1 : 0, 7, dt);
      const k = held * held * (3 - 2 * held), a = camera.aspect, far = 7.6, wide = 2 * far * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), size = Math.min((wide * a * 0.9) / (PW + 0.3), (wide * 0.66) / PH) * (1 - 0.36 * small);
      camera.getWorldDirection(dir); up.set(0, 1, 0).applyQuaternion(camera.quaternion); side.set(1, 0, 0).applyQuaternion(camera.quaternion);
      to.copy(camera.position).addScaledVector(dir, far).addScaledVector(up, wide * (0.07 - 0.09 * small)).addScaledVector(side, (-PW / 2 - 0.04) * size);
      root.position.lerpVectors(restP, to, k); root.position.y += Math.sin(Math.PI * k) * 0.8; root.quaternion.slerpQuaternions(restQ, camera.quaternion, k); root.scale.setScalar(REST + (size - REST) * k);
      mark.emissiveIntensity = fresh ? 1.1 + Math.sin(now * 0.005) * 0.9 : 0; return moving;
    },
  };
  photo(null); return api;
}
