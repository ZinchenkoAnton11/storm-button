// Кабинет: стол, пульт, маячок. Единица длины равна 10 см
import * as THREE from 'three';
import { RGBELoader } from './vendor/jsm/loaders/RGBELoader.js';
import { RoundedBoxGeometry } from './vendor/jsm/geometries/RoundedBoxGeometry.js';

const NAMES = ['breeze', 'storm', 'evac'], WORDS = ['БРИЗ', 'ШТОРМ', 'ЭВАКУАЦИЯ'];
const SLOPE = 0.36, clamp = THREE.MathUtils.clamp, damp = THREE.MathUtils.damp;

export async function createScene(canvas, { variant, onArm, onFire, onLevel }) {
  const three = variant === 2;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0807');
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 80);

  const loader = new THREE.TextureLoader(), jobs = [];
  const tex = (file, size, srgb, turn) => {
    let t; jobs.push(new Promise((ok, no) => { t = loader.load(`./tex/${file}.jpg`, ok, undefined, () => no(new Error(file))); }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / size); t.anisotropy = 8; if (turn) t.rotation = Math.PI / 2; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const real = (name, size, tint, rough, { normal = 0, turn = false, ...extra } = {}) => {
    const m = new THREE.MeshPhysicalMaterial({ map: tex(name + '_c', size, true, turn), roughnessMap: tex(name + '_r', size, false, turn), roughness: rough, ...extra });
    if (normal) { m.normalMap = tex(name + '_n', size, false, turn); m.normalScale.setScalar(normal); }
    m.color.setRGB(...tint); return m;
  };
  const marble = real('marbleBlack', 24, [0.42, 0.42, 0.44], 0.9, { clearcoat: 0.6, clearcoatRoughness: 0.06 });
  const walnut = real('walnut', 5, [0.27, 0.14, 0.085], 0.7, { normal: 0.3, turn: true, clearcoat: 0.55, clearcoatRoughness: 0.18 });
  const wallWood = real('walnut', 7, [0.5, 0.31, 0.2], 0.62, { normal: 0.3, turn: true, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  const leather = real('leather', 5, [0.2, 0.24, 0.2], 0.7, { normal: 0.7 });
  const metal = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 1 });
  const brass = metal('#d6a65c', 0.24), brassDull = metal('#b98a48', 0.42), chrome = metal('#e8e8ea', 0.09), steel = metal('#24252a', 0.4);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#eaf4f4', transparent: true, opacity: 0.05, roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false });
  const lacquer = new THREE.MeshPhysicalMaterial({ color: '#0b0a0a', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 });
  const enamel = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 });

  const add = (parent, geo, material, x = 0, y = 0, z = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 4, r);
  const cyl = (a, b, h, n = 72) => new THREE.CylinderGeometry(a, b, h, n);
  const lathe = (pts, n = 96) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n);
  // у коробок развёртка 0..1, а текстуры в реальном размере
  const metric = (geo, w, h) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h); return geo; };

  const engraved = (text, w, h, size, spacing = 0) => {
    const c = document.createElement('canvas'), k = 256; c.width = w * k; c.height = h * k; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#191008'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${size * k}px Golos`; if ('letterSpacing' in g) g.letterSpacing = spacing * k + 'px';
    g.fillText(text, c.width / 2, c.height / 2 + size * k * 0.04, c.width * 0.9);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = brass.clone(); m.map = t; m.roughness = 0.34; return m;
  };
  const plate = (parent, text, w, h, size, x, y, z, spacing) => {
    add(parent, box(w, 0.05, h, 0.02), brass, x, y, z);
    const face = add(parent, new THREE.PlaneGeometry(w - 0.05, h - 0.05).rotateX(-Math.PI / 2), engraved(text, w, h, size, spacing), x, y + 0.027, z, false); return face;
  };

  /* ---------- кабинет ---------- */
  add(scene, metric(box(34, 0.7, 11, 0.12), 34, 11), marble, 0, -0.35, 0.6);
  add(scene, metric(box(6.6, 0.05, 4.7, 0.03), 6.6, 4.7), leather, 0, 0.025, 0.25);
  const wall = new THREE.Group(); wall.position.z = -10; scene.add(wall);
  for (let i = -3; i <= 3; i++) {
    const p = add(wall, metric(box(4.7, 26, 0.4, 0.06), 4.7, 26), wallWood, i * 4.9, 6, 0);
    p.geometry.attributes.uv.needsUpdate = true;
    add(wall, box(0.09, 26, 0.14, 0.02), brassDull, i * 4.9 + 2.45, 6, 0.12, false);
  }

  // Барометр на стене: стрелка показывает последнюю тревогу
  const baro = new THREE.Group(); baro.position.set(0, three ? 4.15 : 4.3, 0.3); baro.scale.setScalar(three ? 0.86 : 0.8); wall.add(baro);
  add(baro, lathe([[0, 0], [2.25, 0], [2.42, 0.1], [2.42, 0.3], [2.2, 0.46], [2.02, 0.42], [1.98, 0.22]]).rotateX(Math.PI / 2), brass);
  const dial = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512); g.fillStyle = g.strokeStyle = '#1d1711';
    for (let i = 0; i <= 60; i++) { const a = -2.2 + (i / 60) * 4.4, big = i % 10 === 0; g.save(); g.rotate(a); g.fillRect(big ? -4 : -1.5, -478, big ? 8 : 3, big ? 54 : 30); g.restore(); }
    g.font = '700 62px Golos'; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['БРИЗ', -1.35], ['ШТОРМ', 0], ['ЭВАКУАЦИЯ', 1.35]].forEach(([s, a]) => { g.save(); g.rotate(a); g.fillText(s, 0, -368, 360); g.restore(); });
    g.font = '600 40px Golos'; g.fillText('ШТАБ', 0, 210); g.font = '500 32px Golos'; g.fillText('наблюдения за ветром', 0, 262);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  })();
  add(baro, new THREE.CircleGeometry(2.02, 72), dial, 0, 0, 0.2, false);
  const needle = new THREE.Group(); needle.position.z = 0.3; baro.add(needle);
  add(needle, box(0.055, 1.75, 0.03, 0.01), steel, 0, 0.62, 0, false); add(needle, cyl(0.14, 0.14, 0.1, 32).rotateX(Math.PI / 2), brass, 0, 0, 0, false);
  add(baro, new THREE.CircleGeometry(2.0, 72), glass, 0, 0, 0.4, false);

  /* ---------- маячок ---------- */
  const beacon = new THREE.Group(); const LIFT = three ? 0.5 : 1.75; beacon.position.set(0, LIFT, -3.2); scene.add(beacon);
  add(scene, metric(box(2.3, LIFT, 2.3, 0.06), 2.3, 2.3), walnut, 0, LIFT / 2, -3.2); add(scene, box(2.42, 0.08, 2.42, 0.03), brassDull, 0, 0.05, -3.2);
  add(beacon, lathe([[0, 0], [1.0, 0], [1.03, 0.05], [1.03, 0.34], [0.96, 0.42], [0, 0.42]]), lacquer);
  add(beacon, lathe([[0, 0.42], [0.9, 0.42], [0.9, 0.5], [0.82, 0.56], [0.8, 0.86], [0.88, 0.92], [0.88, 1.02], [0.78, 1.06], [0, 1.06]]), brass);
  const dome = (r, h) => {
    const pts = [[r, 0]]; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; pts.push([Math.max(r * Math.cos(a), 0.001), h - r * 0.75 + Math.sin(a) * r * 0.75]); } return lathe(pts, 160);
  };
  const shell = dome(0.74, 1.75), sp = shell.attributes.position; // рёбра на стекле, как у настоящих проблесковых ламп
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i), r = Math.hypot(x, z), k = 1 + 0.022 * Math.cos(Math.atan2(z, x) * 40) * clamp(r / 0.74, 0, 1); sp.setX(i, x * k); sp.setZ(i, z * k); }
  shell.computeVertexNormals();
  const redGlass = new THREE.MeshPhysicalMaterial({ color: '#c40a08', transparent: true, opacity: 0.5, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#ff1408', emissiveIntensity: 0, envMapIntensity: 1.7, side: THREE.DoubleSide, depthWrite: false });
  const shellMesh = add(beacon, shell, redGlass, 0, 1.05, 0, false); shellMesh.renderOrder = 4;
  add(beacon, cyl(0.05, 0.05, 0.75, 20), chrome, 0, 1.4, 0, false);
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#ffd9c8', emissive: '#ff5a30', emissiveIntensity: 0, roughness: 0.3 });
  add(beacon, new THREE.SphereGeometry(0.17, 32, 24), bulbMat, 0, 1.86, 0, false);
  const spin = new THREE.Group(); spin.position.y = 1.86; beacon.add(spin);
  add(spin, new THREE.SphereGeometry(0.44, 40, 24, 0, Math.PI, 0.45, Math.PI - 0.9).rotateY(Math.PI), Object.assign(chrome.clone(), { side: THREE.DoubleSide }), 0, 0, 0, false);

  // луч: видимый в воздухе конус, яркость спадает к краям и вдаль
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { power: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying float vT; varying vec3 vN, vV; void main(){ vT = uv.y; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float power; varying float vT; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = e * pow(vT, 2.4) * smoothstep(1.0, 0.93, vT) * power; gl_FragColor = vec4(vec3(1.0, 0.07, 0.03) * a, a); }',
  });
  const beamGeo = new THREE.CylinderGeometry(0.2, 2.5, 10, 64, 1, true).translate(0, -5, 0).rotateX(-Math.PI / 2); // смотрит вдоль +z
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (let i = 0; i <= 16; i++) { const t = i / 16; q.addColorStop(t, `rgba(255,${Math.round(90 * (1 - t) ** 3)},${Math.round(50 * (1 - t) ** 3)},${(1 - t) ** 3})`); } g.fillStyle = q; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); halo.position.set(0, 1.9, 0); halo.renderOrder = 6; beacon.add(halo);
  const reds = [0, 1].map((i) => {
    const l = new THREE.SpotLight('#ff1a0a', 0, 0, 0.5, 0.75, 1.1); l.position.set(0, 1.9, 0); l.castShadow = i === 0; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = 1.2; l.shadow.bias = -0.002; l.shadow.radius = 5; beacon.add(l, l.target);
    const beam = new THREE.Mesh(beamGeo, beamMat); beam.position.y = 1.9; beam.renderOrder = 5; beam.visible = false; beacon.add(beam); return { l, beam, turn: i * Math.PI };
  });
  const redFill = new THREE.PointLight('#ff2010', 0, 0, 1.2); redFill.position.set(0, 2.6, 0.4); beacon.add(redFill);

  /* ---------- пульт ---------- */
  const W = three ? 4.7 : 3.9, D = three ? 2.9 : 3.5, H0 = 0.5, H1 = H0 + D * Math.tan(SLOPE);
  const desk = new THREE.Group(); desk.position.set(0, 0.05, 0.35); scene.add(desk);
  const side = new THREE.Shape(); side.moveTo(-D / 2, 0); side.lineTo(D / 2, 0); side.lineTo(D / 2, H1); side.lineTo(-D / 2, H0); side.closePath();
  const wedge = (w, grow, h, material, y) => { // корпус клином, профиль сбоку
    const s = new THREE.Shape(), d = D / 2 + grow; s.moveTo(-d, 0); s.lineTo(d, 0); s.lineTo(d, h ?? H1 + grow * 0.36); s.lineTo(-d, h ?? H0 - grow * 0.36); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5 }).translate(0, 0, -w / 2).rotateY(Math.PI / 2); return add(desk, g, material, 0, y, 0);
  };
  wedge(W, 0, null, walnut, 0.1); wedge(W + 0.12, 0.06, 0.09, brassDull, 0.03);
  const top = new THREE.Group(); top.position.set(0, 0.1 + (H0 + H1) / 2 + 0.05, 0); top.rotation.x = SLOPE; desk.add(top);
  const L = D / Math.cos(SLOPE);
  add(top, box(W - 0.22, 0.07, L - 0.22, 0.03), brass, 0, 0.02, 0);
  add(top, box(W - 0.36, 0.08, L - 0.36, 0.03), lacquer, 0, 0.035, 0);
  const Y = 0.075;
  for (const x of [-1, 1]) for (const z of [-1, 1]) { // винты
    const s = add(top, cyl(0.055, 0.06, 0.04, 24), brass, x * (W / 2 - 0.32), Y + 0.015, z * (L / 2 - 0.32)); add(s, new THREE.BoxGeometry(0.085, 0.012, 0.016), steel, 0, 0.018, 0, false).rotation.y = x * z + 0.6;
  }
  const front = new THREE.Group(); front.position.set(0, 0.1 + H0 / 2, D / 2 + 0.06); front.rotation.x = Math.PI / 2; desk.add(front);
  plate(front, 'ШТАБ НАБЛЮДЕНИЯ ЗА ВЕТРОМ', 3.0, 0.3, 0.145, 0, 0, 0, 0.012);

  const hits = [], hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const units = [];
  function unit(x, z, r, color, level) { // кнопка с откидным стеклянным колпаком
    const g = new THREE.Group(); g.position.set(x, Y, z); top.add(g);
    const s = r * 2.72, h = r * 1.35;
    add(g, box(s + 0.1, 0.07, s + 0.1, 0.03), brass, 0, 0.03, 0);
    add(g, box(s - 0.06, 0.03, s - 0.06, 0.012), steel, 0, 0.066, 0);
    add(g, lathe([[r * 1.02, 0.05], [r * 1.24, 0.05], [r * 1.24, 0.15], [r * 1.16, 0.2], [r * 1.05, 0.2], [r * 1.02, 0.16]]), brass);
    const cap = new THREE.Group(); g.add(cap);
    const e = 0.26 * r, topY = 0.2 + r * 0.42;
    const pts = [[r * 0.98, 0.06], [r * 0.98, topY - e]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; pts.push([r * 0.98 - e + Math.cos(a) * e, topY - e + Math.sin(a) * e]); }
    for (let i = 1; i <= 8; i++) { const q = 1 - i / 8; pts.push([(r * 0.98 - e) * q, topY + 0.07 * r * (1 - q * q)]); }
    const paint = enamel(color); add(cap, lathe(pts), paint);
    const lid = new THREE.Group(); lid.position.set(0, 0.09, -s / 2); g.add(lid);
    const t = 0.035, gl = (w, hh, d, X, YY, Z) => { const m = add(lid, box(w, hh, d, 0.012), glass, X, YY, Z, false); m.renderOrder = 3; };
    gl(s, h, t, 0, h / 2, t / 2); gl(s, h, t, 0, h / 2, s - t / 2); gl(t, h, s - t * 2, -s / 2 + t / 2, h / 2, s / 2); gl(t, h, s - t * 2, s / 2 - t / 2, h / 2, s / 2); gl(s, t, s, 0, h + t / 2, s / 2);
    const bar = 0.05; // латунная оправа
    for (const yy of [0.02, h + 0.02]) { add(lid, box(s + bar, bar, bar, 0.015), brass, 0, yy, 0); add(lid, box(s + bar, bar, bar, 0.015), brass, 0, yy, s); add(lid, box(bar, bar, s, 0.015), brass, -s / 2, yy, s / 2); add(lid, box(bar, bar, s, 0.015), brass, s / 2, yy, s / 2); }
    for (const sx of [-1, 1]) for (const zz of [0, s]) add(lid, box(bar, h, bar, 0.015), brass, (sx * s) / 2, h / 2, zz);
    add(lid, box(r * 0.7, 0.07, 0.13, 0.03), brass, 0, h * 0.55, s + 0.07);
    add(g, cyl(0.055, 0.055, s * 0.62, 24).rotateZ(Math.PI / 2), brass, 0, 0.1, -s / 2 - 0.05);
    const hit = add(g, new THREE.BoxGeometry(s + 0.14, h + 0.2, s + 0.2), hitMat, 0, h / 2, 0, false); hit.receiveShadow = false; hits.push(hit);
    const u = { lid, cap, open: 0, vel: 0, want: 0, press: 0, down: 0, level, s }; hit.userData.unit = u; units.push(u); return u;
  }

  let level = 0, lever = null;
  if (three) {
    const x = [-1.42, 0, 1.42], colors = ['#c9740a', '#b92c06', '#8f0505'];
    NAMES.forEach((_, i) => { unit(x[i], 0.02, 0.42, colors[i], i); plate(top, WORDS[i], 1.26, 0.3, 0.165, x[i], Y + 0.02, 1.03, 0.004); });
  } else {
    unit(0, -0.42, 0.66, '#9c0605', null);
    const g = new THREE.Group(); g.position.set(0, Y, 1.0); top.add(g);
    add(g, box(2.5, 0.06, 0.3, 0.028), brass, 0, 0.02, 0); add(g, box(2.34, 0.03, 0.12, 0.012), steel, 0, 0.045, 0);
    lever = new THREE.Group(); g.add(lever);
    add(lever, cyl(0.05, 0.065, 0.42, 32), chrome, 0, 0.22, 0); add(lever, lathe([[0, 0.03], [0.15, 0.03], [0.15, 0.08], [0.09, 0.12], [0, 0.12]]), brass);
    add(lever, new THREE.SphereGeometry(0.175, 48, 32), enamel('#0d0c0c'), 0, 0.5, 0); add(lever, cyl(0.1, 0.1, 0.05, 32), brass, 0, 0.35, 0);
    WORDS.forEach((w, i) => { plate(top, w, 1.12, 0.26, 0.15, (i - 1) * 1.17, Y + 0.02, 1.4, 0.004); });
    const hit = add(top, new THREE.BoxGeometry(W, 0.7, 0.95), hitMat, 0, 0.3, 1.2, false); hit.userData.lever = true; hits.push(hit);
  }

  /* ---------- свет ---------- */
  const key = new THREE.SpotLight('#ffe2bd', 270, 0, 0.5, 0.8, 1.7); key.position.set(-4.2, 11, 4.5); key.target.position.set(0, 0.6, -0.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 5; key.shadow.camera.near = 4; key.shadow.camera.far = 24;
  const wash = new THREE.SpotLight('#ffc98c', 420, 0, 0.62, 0.9, 1.7); wash.position.set(0, 15.5, -4.6); wash.target.position.set(0, 5.6, -10); // свет картинной лампы на стену
  const rim = new THREE.DirectionalLight('#8fb0e0', 0.45); rim.position.set(7, 5, -4);
  scene.add(key, key.target, wash, wash.target, rim);
  const faceLight = new THREE.SpotLight('#ffe6cc', 0, 0, 0.42, 0.8, 1.7); faceLight.position.set(-5, 10.5, 5); faceLight.target.position.set(0, 4.5, -6.6); scene.add(faceLight, faceLight.target);
  const calm = [[key, key.intensity], [wash, wash.intensity], [rim, rim.intensity]];

  const pm = new THREE.PMREMGenerator(renderer);
  jobs.push(new RGBELoader().loadAsync('./tex/light.hdr').then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pm.fromEquirectangular(t).texture; t.dispose(); }));
  await Promise.all(jobs);
  const ENV = 0.42; scene.environmentIntensity = ENV; scene.environmentRotation.y = 0.6;

  /* ---------- камера ---------- */
  const look = new THREE.Vector3(), from = new THREE.Vector3(); let dist = 14, px = 0, py = 0, sx = 0, sy = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, a = w / h; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = a;
    camera.fov = 34; const half = Math.tan(THREE.MathUtils.degToRad(17)); dist = Math.max((W * 0.5 + (three ? 0.28 : 0.55)) / (half * a) + 1.7, 12.5); camera.updateProjectionMatrix(); wake();
  }
  const sizes = new ResizeObserver(resize); sizes.observe(canvas);

  /* ---------- нажатия ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let drag = false, busy = false, idle = 0;
  const at = (e) => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ndc, camera); return ray.intersectObjects(hits, false)[0]; };
  const setLevel = (i) => { if (i !== level) { level = i; onLevel?.(NAMES[i]); } };
  const slide = (e) => { at(e); const p = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0).applyQuaternion(top.getWorldQuaternion(new THREE.Quaternion())), top.getWorldPosition(new THREE.Vector3())), v = ray.ray.intersectPlane(p, new THREE.Vector3()); if (v) setLevel(clamp(Math.round(v.x / 1.17), -1, 1) + 1); };
  function touch(u) {
    if (busy || visitor) return;
    if (!u.want) { units.forEach((x) => (x.want = x === u ? 1 : 0)); idle = performance.now(); onArm?.(NAMES[u.level ?? level]); return; }
    if (u.open < 0.55) return; // крышка ещё поднимается
    busy = true; u.down = 1; setTimeout(() => (u.down = 0), 260);
    if (u.level !== null) level = u.level;
    onFire(NAMES[level]);
  }
  canvas.addEventListener('pointerdown', (e) => { wake(); const h = at(e); if (!h) return; if (h.object.userData.lever) { if (busy || visitor) return; drag = true; canvas.setPointerCapture(e.pointerId); slide(e); } else touch(h.object.userData.unit); });
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); px = ((e.clientX - r.left) / r.width) * 2 - 1; py = ((e.clientY - r.top) / r.height) * 2 - 1; if (drag) slide(e); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = false; });

  /* ---------- тревога ---------- */
  const POWER = { breeze: [0.75, 4.5, 0.7], storm: [1.05, 6, 1], evac: [1.35, 8, 1.35] }; // обороты в секунду, длительность, яркость
  let alarm = null, glow = 0, turn = 0, speed = 0;
  function start(name) { const [rps, sec, power] = POWER[name]; alarm = { rps, power, end: performance.now() + sec * 1000 }; wake(); }
  function stop() { if (alarm) alarm.end = 0; }
  const finish = () => { alarm = null; units.forEach((u) => (u.want = 0)); busy = false; };

  /* ---------- гость ---------- */
  let guest = null, visitor = null, near = 0;
  async function ready() { // лепим заранее, пока на экране тихо, чтобы вход не дёргался
    if (guest || gone) return; const { createGuest } = await import('./guest.js'); if (guest || gone) return;
    guest = createGuest(); guest.root.scale.setScalar(0.93); guest.root.position.set(12, 0, -6.7); scene.add(guest.root); await renderer.compileAsync(scene, camera); guest.root.visible = false;
  }
  // входит справа под мигалку, гасит тревогу, высказывается и уходит
  async function visit({ onSay, onHush }) {
    if (visitor || gone) return; visitor = { t: -1, onSay, onHush }; await ready(); if (gone) return;
    return new Promise((done) => { Object.assign(visitor, { t: 0, done }); guest.root.visible = true; wake(); });
  }
  const ease = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
  function tickVisit(dt, now) {
    if (!visitor || visitor.t < 0) return; const v = visitor, t = (v.t += dt), IN = 2.5, SAY = 3.2, HUSH = 9.6, OUT = 10.2, END = 12.4;
    const x = t < SAY ? 9 * (1 - ease(0, IN + 0.2, t) ** 0.8) : 9 * ease(OUT, END, t), walk = t < SAY ? 1 - ease(IN - 0.5, IN, t) : ease(OUT - 0.1, OUT + 0.3, t);
    const turn = t < SAY ? 1 - ease(IN - 0.35, IN + 0.35, t) : -ease(HUSH + 0.1, OUT + 0.2, t);
    guest.root.position.x = x; guest.pose(now / 1000, { walk, turn, talk: ease(SAY - 0.3, SAY + 0.3, t) * (1 - ease(HUSH - 0.5, HUSH, t)) });
    if (!v.quiet && t > IN + 0.1) { v.quiet = true; stop(); } if (!v.said && t > SAY) { v.said = true; v.onSay(); } if (!v.hushed && t > HUSH) { v.hushed = true; v.onHush(); }
    v.look = ease(0.3, 2.4, t) * (1 - ease(OUT + 0.2, END, t)); if (t > END) { guest.root.visible = false; visitor = null; v.done(); }
  }

  /* ---------- кадр ---------- */
  let last = 0, awake = false, gone = false, shadows = 20, aNeedle = -1.35, vNeedle = 0, wantNeedle = -1.35;
  const v = new THREE.Vector3();
  function frame(now) {
    if (document.hidden || gone) { awake = false; return; }
    requestAnimationFrame(frame); const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (alarm && now > alarm.end) finish();
    if (!alarm && !busy && idle && now - idle > 9000) { units.forEach((u) => (u.want = 0)); idle = 0; }
    tickVisit(dt, now); near = visitor?.look ?? 0; faceLight.intensity = 190 * near * (1 - 0.75 * Math.min(glow, 1));
    let moving = !!visitor || !!alarm || glow > 0.004;
    for (const u of units) {
      u.vel += ((u.want - u.open) * 95 - u.vel * 12.5) * dt; u.open += u.vel * dt; if (u.open < 0) { u.open = 0; u.vel *= -0.25; }
      u.lid.rotation.x = -u.open * 1.95; u.press = damp(u.press, u.down, 26, dt); u.cap.position.y = -u.press * 0.13;
      if (Math.abs(u.vel) > 0.002 || Math.abs(u.press - u.down) > 0.002) moving = true;
    }
    if (lever) { const w = -(level - 1) * 0.42, x = (level - 1) * 0.98; if (Math.abs(lever.position.x - x) > 0.002) moving = true; lever.rotation.z = damp(lever.rotation.z, w, 14, dt); lever.position.x = damp(lever.position.x, x, 14, dt); }
    if (alarm) wantNeedle = [-1.35, 0, 1.35][level] + Math.sin(now * 0.021) * 0.05;
    vNeedle += ((wantNeedle - aNeedle) * 40 - vNeedle * 4.2) * dt; aNeedle += vNeedle * dt; needle.rotation.z = -aNeedle;

    glow = damp(glow, alarm ? alarm.power : 0, alarm ? 7 : 3, dt); speed = damp(speed, alarm ? alarm.rps : 0, alarm ? 3.5 : 1.4, dt); turn += speed * Math.PI * 2 * dt; spin.rotation.y = turn;
    const dim = 1 - 0.8 * Math.min(glow, 1); calm.forEach(([l, p]) => (l.intensity = p * dim)); scene.environmentIntensity = ENV * (1 - 0.72 * Math.min(glow, 1));
    let facing = 0;
    for (const r of reds) {
      const a = turn + r.turn, main = r.turn === 0 ? 1 : 0.55; r.l.intensity = 190 * glow * main; r.l.target.position.set(Math.sin(a) * 6, 0.9, Math.cos(a) * 6); r.beam.rotation.set(0.09, a, 0, 'YXZ'); r.beam.visible = glow > 0.01;
      v.set(camera.position.x - beacon.position.x, 0, camera.position.z - beacon.position.z).normalize(); facing += main * Math.max(0, Math.sin(a) * v.x + Math.cos(a) * v.z) ** 6;
    }
    beamMat.uniforms.power.value = 0.34 * glow; bulbMat.emissiveIntensity = glow * 9; redGlass.emissiveIntensity = glow * (0.55 + facing * 1.6); redFill.intensity = glow * 9; halo.material.opacity = Math.min(1, glow * (0.28 + 0.6 * facing)); halo.scale.setScalar(4.2 + 4.5 * facing);

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
    sx = damp(sx, px + Math.sin(now * 0.00033) * 0.7, 2.2, dt); sy = damp(sy, py + Math.cos(now * 0.00027) * 0.5, 2.2, dt);
    look.set(0, (three ? 2.35 : 2.5) + near * 1.9, -0.9 - near * 1.5); from.set(0, 0.47 - near * 0.14, 0.88).normalize().multiplyScalar(dist * (1 + near * 0.08)).add(look); camera.position.set(from.x + sx * 0.55 * still, from.y - sy * 0.3 * still, from.z); camera.lookAt(look);
    if (moving) shadows = 3; if (shadows > 0) { renderer.shadowMap.needsUpdate = true; shadows--; }
    renderer.render(scene, camera);
  }
  function wake() { if (awake || gone) return; awake = true; last = performance.now(); requestAnimationFrame(frame); }
  const back = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', back);
  // пульт сменили: отпускаем видеопамять, айфон держит мало сцен сразу
  function destroy() {
    gone = true; sizes.disconnect(); document.removeEventListener('visibilitychange', back);
    scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
    scene.environment?.dispose(); pm.dispose(); renderer.dispose(); renderer.forceContextLoss();
  }
  resize(); wake(); setTimeout(() => ready().catch(() => {}), 1500);

  // точка предмета на экране, нужна проверкам
  const spot = (o, y = 0) => { const p = o.getWorldPosition(new THREE.Vector3()); p.y += y; p.project(camera); return [((p.x + 1) / 2) * canvas.clientWidth, ((1 - p.y) / 2) * canvas.clientHeight]; };
  return { start, stop, destroy, visit, busy: () => busy || !!visitor, points: () => ({ units: units.map((u) => spot(u.cap, 0.2)), lever: [-1.17, 0, 1.17].map((x) => { const o = new THREE.Object3D(); o.position.set(x, 0.1, 1.2); top.add(o); o.updateWorldMatrix(true, false); const s = spot(o); top.remove(o); return s; }) }), info: () => ({ open: units.map((u) => +u.open.toFixed(2)), level: NAMES[level], alarm: !!alarm, busy }) };
}
