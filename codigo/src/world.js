/* =====================================================================
   BLOQUE 13 — el edificio: suelos, paredes, escalera, pisos abiertos,
   luces, puertas, objetos interactivos y grafo de rutas de la portera.
   ===================================================================== */

/* ---------- suelos analíticos (rampas = escaleras) ---------- */
const FLOOR = [];
function floorRect(x0, x1, z0, z1, y, surf = 'stone') { FLOOR.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: y, y1: y, ax: null, surf }); }
function floorRamp(x0, x1, z0, z1, ax, a0, y0, a1, y1, surf = 'stairs') { FLOOR.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), ax, a0, a1, y0, y1, surf }); }
function regionY(r, x, z) { if (!r.ax) return r.y0; const c = r.ax === 'z' ? z : x; const t = clamp((c - r.a0) / (r.a1 - r.a0), 0, 1); return lerp(r.y0, r.y1, t); }
function groundAt(x, z, feet) {
  let best = -1e9, surf = 'stone';
  for (const r of FLOOR) {
    if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue;
    const y = regionY(r, x, z);
    if (y <= feet + 0.55 && y > best) { best = y; surf = r.surf; }
  }
  return { y: best, surf };
}

/* ---------- luces ---------- */
const LIGHTS = [];
function addLight(x, y, z, col, range, o = {}) {
  const L = { pos: new V3(x, y, z), col: new THREE.Color(col), range, i: o.i !== undefined ? o.i : 1, band: o.band || [-1e4, 1e4],
    group: o.group || 'misc', on: o.on !== undefined ? o.on : true, flick: o.flick || 0, cur: 0, phase: Math.random() * 100, floor: o.floor };
  LIGHTS.push(L); return L;
}
const WORLD = { power: 'pre', stairTimer: 45, tvTex: null, tvLight: null, candles: [], candleLight: null, lamp6B: null, mirrorFace: null, mirrorDone: false, frontDoor: null };
function stairLightsOn() { return WORLD.power === 'on' || (WORLD.power === 'pre' && WORLD.stairTimer > 0); }

/* ---------- interactivos ---------- */
const INTER = [];      // {p, r, text():string|null, use()}
function interact(p, r, text, use, o = {}) { const it = Object.assign({ p, r, text, use, ignore: null }, o); INTER.push(it); return it; }
const HIDES = [];      // armarios
const DOORS = [];
const NOTES = {};

/* ---------- materiales del edificio ---------- */
let WM = {};
function buildWorldMaterials() {
  M.stairLamp = ps1Mat(T.lamp, { emissive: 0xffffff });
  M.emerg = ps1Mat(T.white, { color: 0x7fdc8f, emissive: 0x3c8a4a });
  M.glass = ps1Mat(T.grille, { side: THREE.DoubleSide, tile: 1 });
  M.tv = ps1Mat(T.tvs, { emissive: 0xffffff });
  M.wardrobe = ps1Mat(T.armario);
  M.door = ps1Mat(T.wood);
  M.elev = ps1Mat(T.elevator);
  M.metalDoor = ps1Mat(T.metaldoor || T.metal, { color: 0xa3aca4 });
  M.meters = ps1Mat(T.meters || T.panel);
  M.cardboard = ps1Mat(T.cardboard || T.wood);
  M.nightView = ps1Mat(T.nightview || T.night, { emissive: T.nightview ? 0x5c5c5c : 0x999999 });
  M.keyBoard = fitMat(keysTex(), { emissive: 0x0a0a0a });
  M.blind = ps1Mat(blindTex(), { color: 0xc9bea4 });
  M.nightViewB = ps1Mat(T.nightview || T.night, { emissive: T.nightview ? 0x4a5060 : 0x999999, color: 0xc8d0e8 });
  M.buzon2 = fitMat(T.buzones2 || T.buzones);
  M.bronze = ps1Mat(T.metal, { tile: 0.6, color: 0xb08850 });
  M.portalDoor = ps1Mat(T.portaldoor || T.grille);
  M.transom = fitMat(T.transom || T.grille);
  M.intercom = fitMat(T.intercom || T.metal, { emissive: 0x101010 });
  M.plaque = fitMat(T.plaque || T.white, { emissive: 0x151515 });
  M.sampler = fitMat(T.sampler || T.photo);
  M.palm = ps1Mat(T.white, { color: 0xd6c07c, side: THREE.DoubleSide });
  M.aparador = fitMat(T.aparador || T.woodPlain);
  M.battCard = fitMat(T.battcard || T.white);
  M.battery = ps1Mat(T.battery || T.metal);
  M.walnut = ps1Mat(T.walnut || T.woodPlain, { tile: 0.7 });
  M.headboard = fitMat(T.headboard || T.woodPlain);
  M.colcha = ps1Mat(T.colcha || T.sheet, { tile: 0.75 });
  M.pillowW = ps1Mat(T.sheet, { tile: 0.5, color: 0xf0ece2 });
  M.leaf = ps1Mat(T.leaf || T.white, { color: T.leaf ? 0xffffff : 0x3a6a3a, side: THREE.DoubleSide });
  M.leafDry = ps1Mat(T.leaf || T.white, { color: 0xb09050, side: THREE.DoubleSide });
  M.pot = ps1Mat(T.pot || T.white, { color: T.pot ? 0xffffff : 0x4a6a50 });
  M.flyerW = ps1Mat(T.white, { color: 0xe8e2d0 }); M.flyerY = ps1Mat(T.white, { color: 0xe8d070 }); M.flyerR = ps1Mat(T.white, { color: 0xc84a3a });
  M.winFrame = ps1Mat(T.woodPlain, { tile: 0.8, color: 0x8a6a4c });
  M.marble = ps1Mat(T.terrazo, { tile: 0.6, color: 0xe6e0d6 });
  M.curtain = ps1Mat(T.sheet, { tile: 0.4, color: 0xd9ccaa, side: THREE.DoubleSide });
  M.painting = ps1Mat(T.painting || T.photo);
  M.shade6B = ps1Mat(shadeTex(), { emissive: 0xffd9a0, side: THREE.DoubleSide });
  M.plate = ps1Mat(T.white, { color: 0xe8e4da });
  M.sofaFab = ps1Mat(T.sofa || T.fabric, { tile: 1.0, color: 0xd4bc9c });
  M.crt = ps1Mat(T.crt || T.dark);
  M.woodDark = ps1Mat(T.woodPlain, { tile: 0.8, color: 0x6a4a34 });
  M.doily = ps1Mat(doilyTex(), { tile: 1, color: 0xe8e0cc });
  M.pillowM = ps1Mat(T.sheet, { tile: 0.5, color: 0x8a3b2e });
  M.signHV = fitMat(signTex(), { emissive: 0x111111 });
  M.buzon = ps1Mat(T.buzones);
  M.panelM = ps1Mat(T.panel);
  M.fuseM = ps1Mat(T.fuse);
  M.noteM = ps1Mat(T.note, { emissive: 0x222222 });
  M.pizzaM = ps1Mat(T.pizza);
  M.bannerM = ps1Mat(T.banner, { side: THREE.DoubleSide });
  M.calM = ps1Mat(T.calendar);
  M.photoM = ps1Mat(T.photo);
  M.recordM = ps1Mat(T.record);
  M.sign13 = ps1Mat(T.sign13, { emissive: 0x333333 });
  M.faceMirror = T.mirrorface ? ps1Mat(T.mirrorface, { emissive: 0x2a2a2a }) : ps1Mat(T.faceOpen, { emissive: 0x444444 });
  WM.stair = { split: 1.05, lo: M.zocalo, hi: M.gotele };
}

/* ---------- paredes con huecos ---------- */
// run 'x': pared a lo largo de X en z=c ; run 'z': a lo largo de Z en x=c
// holes: [{a, b, top, sill}] en coordenadas del recorrido, alturas relativas a yb
function wall(run, c, s0, s1, yb, holes = [], m = WM.stair, o = {}) {
  const t = o.t !== undefined ? o.t : 0.15, h = o.h !== undefined ? o.h : H, c0 = c - t / 2, c1 = c + t / 2;
  const faces = o.faces;
  const P = (a, b, ya, yz, mat) => {
    if (b - a < 1e-3 || yz - ya < 1e-3) return;
    if (run === 'x') box(mat, a, b, ya, yz, c0, c1, { faces }); else box(mat, c0, c1, ya, yz, a, b, { faces });
    if (o.col !== false) { if (run === 'x') collider(a, b, ya, yz, c0, c1); else collider(c0, c1, ya, yz, a, b); }
  };
  const piece = (a, b, ya, yz) => {
    if (m.split) { const s = yb + m.split; if (ya < s) P(a, b, ya, Math.min(s, yz), m.lo); if (yz > s) P(a, b, Math.max(s, ya), yz, m.hi); }
    else P(a, b, ya, yz, m);
  };
  const hs = holes.slice().sort((p, q) => p.a - q.a);
  let cur = s0;
  for (const ho of hs) {
    if (ho.a > cur) piece(cur, ho.a, yb, yb + h);
    piece(ho.a, ho.b, yb + (ho.top || 2.1), yb + h);
    if (ho.sill) piece(ho.a, ho.b, yb, yb + ho.sill);
    cur = ho.b;
  }
  if (cur < s1) piece(cur, s1, yb, yb + h);
}
function slab(x0, x1, z0, z1, y, top = M.terrazo, bot = M.ceiling) {
  box(top, x0, x1, y - 0.22, y, z0, z1, { faces: '+y' });
  box(bot, x0, x1, y - 0.22, y, z0, z1, { faces: '-y' });
  collider(x0, x1, y - 0.22, y, z0, z1, { move: false });     // solo bloquea la vista
}
// ventana con vista nocturna dentro de un hueco (run, c = centro de la pared, a..b, y0..y1, dir = hacia dónde mira el interior)
// ventana de los 90: vista nocturna de la calle, persiana medio bajada, marco de dos hojas,
// manilla, alféizar de mármol y (en las casas) visillos con su barra
// trozo de la vista nocturna que se ve desde una ventana: cuanto más alta la planta, más cielo;
// cada ventana encuadra una parte distinta (y las del otro lado del edificio, en espejo)
function viewRect(floor, aspect, seed, mirror) {
  const dv = 0.58, du = Math.min(0.98, dv * aspect / 0.878);
  const v0 = clamp((floor - 1) / 5, 0, 1) * (1 - dv);
  const fr = (Math.sin(seed * 12.9898 + floor * 78.233) * 43758.5453) % 1;
  const u0 = Math.abs(fr) * (1 - du);
  return mirror ? [u0 + du, v0, u0, v0 + dv] : [u0, v0, u0 + du, v0 + dv];
}
function windowPane(run, c, a, b, y0, y1, dir, o = {}) {
  // n: distancia hacia dentro de la casa desde el eje de la pared
  const B = (mat, u0, u1, v0, v1, n0, n1, opts) => {
    const c0 = c + dir * n0, c1 = c + dir * n1;
    if (run === 'x') box(mat, u0, u1, v0, v1, Math.min(c0, c1), Math.max(c0, c1), opts); else box(mat, Math.min(c0, c1), Math.max(c0, c1), v0, v1, u0, u1, opts);
  };
  const inF = run === 'x' ? (dir > 0 ? '+z' : '-z') : (dir > 0 ? '+x' : '-x');
  const fit = (u0, v0, u1, v1) => [u0, v0, u1, v1];
  // ya no hay foto pegada: por el hueco se ve la calle de verdad (buildExterior)
  const bl = o.blind !== undefined ? o.blind : 0.32;                 // persiana
  if (bl > 0) { const yb = y1 - (y1 - y0) * bl; B(M.blind, a, b, yb, y1, -0.066, -0.062, { faces: inF, fit: fit(0, 0, 1, bl * 4) }); B(M.blind, a, b, yb - 0.035, yb, -0.068, -0.05); }
  const fm = M.winFrame, k = 0.05, m = (a + b) / 2;
  B(fm, a, b, y0 - 0.01, y0 + k, -0.06, 0.0); B(fm, a, b, y1 - k, y1 + 0.01, -0.06, 0.0);
  B(fm, a - 0.01, a + k, y0, y1, -0.06, 0.0); B(fm, b - k, b + 0.01, y0, y1, -0.06, 0.0);
  B(fm, m - 0.025, m + 0.025, y0, y1, -0.06, 0.005);
  B(fm, a + k, m - 0.025, (y0 + y1) / 2 + 0.25, (y0 + y1) / 2 + 0.28, -0.05, -0.03);     // junquillo
  B(fm, m + 0.025, b - k, (y0 + y1) / 2 + 0.25, (y0 + y1) / 2 + 0.28, -0.05, -0.03);
  B(M.metal, m + 0.03, m + 0.045, (y0 + y1) / 2 - 0.08, (y0 + y1) / 2 + 0.02, 0.0, 0.03);  // manilla
  B(M.marble, a - 0.06, b + 0.06, y0 - 0.04, y0, -0.02, 0.13);                              // alféizar
  if (o.curtains) {
    const yt = y1 + 0.18, yb2 = y0 - 0.35, w = 0.42;
    B(M.metal, a - 0.35, b + 0.35, yt - 0.015, yt + 0.015, 0.14, 0.17);
    for (const [s0, sgn] of [[a - 0.3, 1], [b + 0.3, -1]]) for (let i = 0; i < 6; i++) {
      const u0 = s0 + sgn * i * w / 6, u1 = s0 + sgn * (i + 1) * w / 6, nn = 0.1 + (i % 2) * 0.03;
      B(M.curtain, Math.min(u0, u1), Math.max(u0, u1), yb2, yt - 0.02, nn, nn + 0.012);
    }
  }
}

/* ---------- puertas ---------- */
// run 'x' (pared en z=c), centro "center"; openDir: +1 abre hacia +z/+x, -1 hacia -z/-x
function makeDoor(run, c, center, yb, o = {}) {
  const w = o.w || 0.92, hgt = 2.05;
  const geo = boxGeo(o.mat || M.door, 0, w, 0, hgt, -0.035, 0.035, { fitFaces: { '+z': [0, 0, 1, 1], '-z': [1, 0, 0, 1] }, fit: [0, 0, 0.1, 1] });
  const mesh = new THREE.Mesh(geo, o.mat || M.door);
  const g = new THREE.Group(); g.add(mesh);
  const base = run === 'x' ? 0 : -Math.PI / 2;
  if (run === 'x') g.position.set(center - w / 2, yb, c); else g.position.set(c, yb, center - w / 2);
  g.rotation.y = base; scene.add(g);
  const col = run === 'x' ? collider(center - w / 2, center + w / 2, yb, yb + hgt, c - 0.06, c + 0.06, { tag: 'door' }) : collider(c - 0.06, c + 0.06, yb, yb + hgt, center - w / 2, center + w / 2, { tag: 'door' });
  // marco (jambas y dintel): tapa la rendija entre la hoja y el hueco, para que no se vea lo de detrás
  if (w < 1.0 && !o.noFrame) {
    if (!M.doorFrame) { M.doorFrame = ps1Mat(T.woodPlain, { tile: 0.5, color: 0x6a4a32 }); M.doorFrameMetal = ps1Mat(T.metal, { tile: 0.5, color: 0x8a8a84 }); }
    const fm = (o.mat === M.metalDoor) ? M.doorFrameMetal : M.doorFrame, a0 = center - w / 2, a1 = center + w / 2, t = 0.095;
    if (run === 'x') { box(fm, a0 - 0.055, a0 + 0.014, yb, yb + 2.13, c - t, c + t); box(fm, a1 - 0.014, a1 + 0.055, yb, yb + 2.13, c - t, c + t); box(fm, a0 - 0.055, a1 + 0.055, yb + 2.04, yb + 2.13, c - t, c + t); }
    else { box(fm, c - t, c + t, yb, yb + 2.13, a0 - 0.055, a0 + 0.014); box(fm, c - t, c + t, yb, yb + 2.13, a1 - 0.014, a1 + 0.055); box(fm, c - t, c + t, yb + 2.04, yb + 2.13, a0 - 0.055, a1 + 0.055); }
  }
  // umbral transitable
  if (run === 'x') floorRect(center - w / 2, center + w / 2, c - 0.12, c + 0.12, yb, 'stone'); else floorRect(c - 0.12, c + 0.12, center - w / 2, center + w / 2, yb, 'stone');
  const pos = run === 'x' ? new V3(center, yb + 1.1, c) : new V3(c, yb + 1.1, center);
  // ángulo de apertura: rotación positiva lleva +x local hacia -z
  const openSign = run === 'x' ? -(o.openDir || -1) : (o.openDir || 1);
  const d = { g, col, run, base, open: false, angle: 0, target: 0, locked: o.locked !== undefined ? o.locked : true, label: o.label || '', pos, openSign, floor: Math.round(yb / H),
    lockedText: o.lockedText || 'Cerrada con llave.', onTry: o.onTry || null, onOpen: o.onOpen || null, maxA: 1.45 };
  d.setOpen = (v, silent) => {
    d.open = v; d.target = v ? d.maxA : 0; d.col.on = !v;
    if (!silent) playRec(v ? 'doorOpen' : 'doorClose', d.pos.clone(), 0.8);
  };
  d.ajar = () => { d.open = true; d.target = 0.42; d.col.on = false; };
  DOORS.push(d);
  if (o.plate) {
    const pt = plateTex(o.plate), pm = fitMat(pt, { emissive: 0x111111 });
    const fdir = o.plateSide || 1;      // lado del pasillo
    if (run === 'x') box(pm, center - 0.13, center + 0.13, yb + 2.2, yb + 2.33, c + fdir * 0.08 - 0.01, c + fdir * 0.08 + 0.01, { faces: fdir > 0 ? '+z' : '-z', fit: [0, 0, 1, 1] });
  }
  if (!o.noInteract) interact(pos, 1.7, () => d.open ? (d.target > 1 ? 'Cerrar' : 'Abrir') : (d.verbFn ? d.verbFn() : (o.verb || 'Abrir')), () => {
    if (d.onTry && d.onTry(d)) return;
    if (d.locked) { SFX.click(d.pos.clone(), 0.5); sub(d.lockedText); makeNoise(d.pos, 3.0); return; }
    if (d.open && d.target < 1) { d.target = d.maxA; playRec('doorOpen', d.pos.clone(), 0.7, 0.9); makeNoise(d.pos, 5); return; }
    d.setOpen(!d.open); makeNoise(d.pos, 6);
    if (d.open && d.onOpen) d.onOpen(d);
  }, { ignore: col, door: d });
  return d;
}
function updateDoors(dt) {
  for (const d of DOORS) {
    if (Math.abs(d.angle - d.target) > 0.001) { d.angle += (d.target - d.angle) * Math.min(1, dt * 4.2); d.g.rotation.y = d.base + d.openSign * d.angle; }
  }
}

/* ---------- mobiliario ---------- */
function table(x, z, y, w, d, mat = M.woodPlain, hgt = 0.76) {
  if (MODELS.table && placeModel('table', x - w / 2, x + w / 2, y, y + hgt, z - d / 2, z + d / 2, '+z', { alignLong: true })) {
    collider(x - w / 2, x + w / 2, y, y + hgt, z - d / 2, z + d / 2); return y + hgt;
  }
  box(mat, x - w / 2, x + w / 2, y + hgt - 0.05, y + hgt, z - d / 2, z + d / 2);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(mat, x + sx * (w / 2 - 0.06) - 0.03, x + sx * (w / 2 - 0.06) + 0.03, y, y + hgt - 0.05, z + sz * (d / 2 - 0.06) - 0.03, z + sz * (d / 2 - 0.06) + 0.03);
  collider(x - w / 2, x + w / 2, y, y + hgt, z - d / 2, z + d / 2);
  return y + hgt;
}
function chair(x, z, y, back = '+z') {
  const OPP = { '+z': '-z', '-z': '+z', '+x': '-x', '-x': '+x' };
  if (MODELS.chair && placeModel('chair', x - 0.24, x + 0.24, y, y + 0.95, z - 0.24, z + 0.24, OPP[back])) {
    collider(x - 0.21, x + 0.21, y, y + 0.9, z - 0.21, z + 0.21, { los: false }); return;
  }
  const s = 0.21; box(M.woodPlain, x - s, x + s, y + 0.42, y + 0.46, z - s, z + s);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(M.woodPlain, x + sx * 0.17 - 0.02, x + sx * 0.17 + 0.02, y, y + 0.42, z + sz * 0.17 - 0.02, z + sz * 0.17 + 0.02);
  if (back === '+z') box(M.woodPlain, x - s, x + s, y + 0.46, y + 0.95, z + s - 0.04, z + s);
  if (back === '-z') box(M.woodPlain, x - s, x + s, y + 0.46, y + 0.95, z - s, z - s + 0.04);
  if (back === '+x') box(M.woodPlain, x + s - 0.04, x + s, y + 0.46, y + 0.95, z - s, z + s);
  if (back === '-x') box(M.woodPlain, x - s, x - s + 0.04, y + 0.46, y + 0.95, z - s, z + s);
  collider(x - s, x + s, y, y + 0.9, z - s, z + s, { los: false });
}
// marco local de un mueble: largo en x, fondo en z (respaldo en z=0, frente en z=D)
function furnFrame(x0, x1, z0, z1, y, backSide) {
  const F = { '-z': [0, x0, z0, x1 - x0, z1 - z0], '+z': [Math.PI, x1, z1, x1 - x0, z1 - z0], '-x': [Math.PI / 2, x0, z1, z1 - z0, x1 - x0], '+x': [-Math.PI / 2, x1, z0, z1 - z0, x1 - x0] }[backSide];
  const G = new THREE.Matrix4().makeRotationY(F[0]).setPosition(F[1], y, F[2]);
  const put = (mat, a0, a1, b0, b1, c0, c1, rot, o = {}) => {
    let m = G;
    if (rot) { const cx = (a0 + a1) / 2, cy = (b0 + b1) / 2, cz = (c0 + c1) / 2; m = G.clone().multiply(new THREE.Matrix4().makeTranslation(cx, cy, cz)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]))).multiply(new THREE.Matrix4().makeTranslation(-cx, -cy, -cz)); }
    box(mat, a0, a1, b0, b1, c0, c1, Object.assign({ mtx: m }, o));
  };
  return { put, L: F[3], D: F[4] };
}
// sofá de los 80: patas, armazón, brazos, cojines de asiento y de respaldo, tapete de ganchillo y cojín
function sofa(x0, x1, z0, z1, y, backSide, o = {}) {
  collider(x0, x1, y, y + 0.9, z0, z1, { los: false });
  const { put, L, D } = furnFrame(x0, x1, z0, z1, y, backSide);
  const F = M.sofaFab, arm = 0.17, wood = M.woodDark || M.door;
  for (const a of [0.06, L - 0.06]) for (const c of [0.06, D - 0.06]) put(wood, a - 0.03, a + 0.03, 0, 0.1, c - 0.03, c + 0.03);
  put(F, 0, L, 0.1, 0.3, 0, D);                                   // base
  put(F, 0, L, 0.3, 0.86, 0, 0.16);                               // respaldo
  put(F, 0.02, L - 0.02, 0.86, 0.9, 0.01, 0.15);                  // remate redondeado
  for (const a0 of [0, L - arm]) { put(F, a0, a0 + arm, 0.3, 0.6, 0, D); put(F, a0 - 0.01, a0 + arm + 0.01, 0.6, 0.66, 0.02, D + 0.01); }
  const n = Math.max(1, Math.round((L - 2 * arm) / 0.62)), cw = (L - 2 * arm) / n;
  for (let i = 0; i < n; i++) {
    const a0 = arm + i * cw + 0.008, a1 = arm + (i + 1) * cw - 0.008;
    put(F, a0, a1, 0.3, 0.45, 0.16, D - 0.01, [0, 0, (i % 2 ? 1 : -1) * 0.012]);                       // asiento
    put(F, a0 + 0.01, a1 - 0.01, 0.45, 0.84, 0.16, 0.33, [-0.16, 0, (i % 2 ? -1 : 1) * 0.02]);       // respaldo
  }
  if (o.doily !== false) put(M.doily || M.sheet, L / 2 - 0.25, L / 2 + 0.2, 0.84, 0.905, 0.0, 0.14, [0, 0.08, 0], { faces: '+y-z+z' });
  if (o.pillow !== false) put(M.pillowM || F, arm + 0.04, arm + 0.42, 0.45, 0.8, 0.2, 0.32, [-0.35, 0.3, 0.5]);
  return { put, L, D };
}
// televisor de tubo: frontal real, carcasa de madera, tubo trasero y antena de cuernos
function crtTV(cx, y0, cz, facing, w = 0.66, o = {}) {
  const h = w * 0.745, d = w * 0.62;
  const R = { '+z': [cx - w / 2, cx + w / 2, cz - d, cz, '-z'], '-z': [cx - w / 2, cx + w / 2, cz, cz + d, '+z'], '+x': [cx - d, cx, cz - w / 2, cz + w / 2, '-x'], '-x': [cx, cx + d, cz - w / 2, cz + w / 2, '+x'] }[facing];
  const { put } = furnFrame(R[0], R[1], R[2], R[3], y0, R[4]);   // respaldo en z=0 local, frente en z=d
  const C = M.woodDark || M.door;
  put(C, 0, w, 0, h, d * 0.18, d, null, { faces: '+x-x+y-y' });
  put(M.crt, 0, w, 0, h, d - 0.005, d, null, { faces: '+z', fit: [0, 0, 1, 1] });
  put(M.dark, w * 0.12, w * 0.88, h * 0.1, h * 0.88, 0, d * 0.18 + 0.01, null, { faces: '+x-x+y-y-z' });   // tubo
  put(M.dark, w * 0.2, w * 0.8, h * 0.18, h * 0.8, d * 0.18, d * 0.2, null, { faces: '-z' });
  if (o.antenna !== false) {
    put(M.dark, w / 2 - 0.05, w / 2 + 0.05, h, h + 0.03, d * 0.4, d * 0.6);
    put(M.metal, w / 2 - 0.006, w / 2 + 0.006, h, h + 0.42, d / 2 - 0.006, d / 2 + 0.006, [0, 0, 0.45]);
    put(M.metal, w / 2 - 0.006, w / 2 + 0.006, h, h + 0.42, d / 2 - 0.006, d / 2 + 0.006, [0, 0, -0.45]);
  }
  // rectángulo de la pantalla (para poner encima la nieve)
  return { scrU: [0.07, 0.78], scrV: [0.145, 0.91], w, h, d };
}
// armario donde esconderse. front: hacia dónde mira la puerta
function wardrobe(x, z, y, front) {
  const w = 1.0, d = 0.6, h = 2.0;
  let x0, x1, z0, z1;
  if (front === '+z' || front === '-z') { x0 = x - w / 2; x1 = x + w / 2; z0 = z - d / 2; z1 = z + d / 2; } else { x0 = x - d / 2; x1 = x + d / 2; z0 = z - w / 2; z1 = z + w / 2; }
  const fit = { [front]: front === '+z' || front === '-x' ? [0, 0, 1, 1] : [1, 0, 0, 1] };
  if (!(MODELS.wardrobe && placeModel('wardrobe', x0, x1, y, y + h, z0, z1, front))) box(M.wardrobe, x0, x1, y, y + h, z0, z1, { fitFaces: fit, fit: [0, 0, 0.12, 1] });
  collider(x0, x1, y, y + h, z0, z1);
  const dir = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[front];
  const outP = new V3(x + dir[0] * (d / 2 + 0.55), y, z + dir[1] * (d / 2 + 0.55));
  const yaw = Math.atan2(-dir[0], -dir[1]);      // mirando hacia fuera
  const hd = { inP: new V3(x + dir[0] * 0.05, y, z + dir[1] * 0.05), outP, yaw, floor: Math.round(y / H) };
  HIDES.push(hd);
  interact(new V3(x + dir[0] * (d / 2), y + 1.1, z + dir[1] * (d / 2)), 1.5, () => 'Esconderse en el armario', () => GAME.hide(hd));
  return hd;
}
// cama de matrimonio de los 60: nogal, cabecero tallado, colcha de ganchillo que cae por los lados, almohadas
function bed(x0, x1, z0, z1, y, headNorth = false) {
  // headNorth: cabecero contra la pared de z0 (se construye igual y se refleja en z)
  const box = !headNorth ? window.box : (m, a, b, ya, yb, za, zb, o = {}) => {
    const o2 = Object.assign({}, o); if (o.faces) o2.faces = o.faces.replace(/\+z/g, '#').replace(/-z/g, '+z').replace(/#/g, '-z');
    window.box(m, a, b, ya, yb, z0 + z1 - zb, z0 + z1 - za, o2);
  };
  collider(x0, x1, y, y + 0.55, z0, z1, { los: false });
  const W = M.walnut, hz = z1;                                            // cabecero contra la pared (z1)
  box(W, x0 - 0.03, x1 + 0.03, y, y + 1.1, hz - 0.07, hz, { faces: '+x-x+y+z' });
  box(M.headboard, x0 - 0.03, x1 + 0.03, y + 0.28, y + 1.1, hz - 0.07, hz, { faces: '-z', fit: [0, 0, 1, 1] });
  box(W, x0 - 0.03, x1 + 0.03, y, y + 0.28, hz - 0.071, hz - 0.07, { faces: '-z' });
  box(W, x0 - 0.06, x1 + 0.06, y + 1.1, y + 1.16, hz - 0.09, hz);                                    // remate
  for (const xx of [x0 - 0.03, x1 - 0.03]) box(W, xx, xx + 0.06, y, y + 1.22, hz - 0.08, hz - 0.01);   // postes
  box(W, x0 - 0.02, x1 + 0.02, y, y + 0.55, z0, z0 + 0.05); box(W, x0 - 0.03, x1 + 0.03, y + 0.55, y + 0.6, z0 - 0.01, z0 + 0.06);   // piecero
  box(W, x0, x1, y + 0.16, y + 0.3, z0 + 0.05, hz - 0.07);                                           // largueros
  box(M.bed, x0 + 0.03, x1 - 0.03, y + 0.3, y + 0.47, z0 + 0.06, hz - 0.08);                         // colchón
  box(M.colcha, x0 - 0.02, x1 + 0.02, y + 0.47, y + 0.52, z0 + 0.05, hz - 0.45);                     // colcha
  box(M.colcha, x0 - 0.03, x0 - 0.02, y + 0.12, y + 0.52, z0 + 0.05, hz - 0.45, { faces: '-x' });    // cae por los lados
  box(M.colcha, x1 + 0.02, x1 + 0.03, y + 0.12, y + 0.52, z0 + 0.05, hz - 0.45, { faces: '+x' });
  box(M.colcha, x0 - 0.03, x1 + 0.03, y + 0.47, y + 0.53, hz - 0.47, hz - 0.4);                      // doblez
  box(M.sheet, x0 + 0.0, x1 - 0.0, y + 0.47, y + 0.515, hz - 0.4, hz - 0.12);                        // sábana
  const pw = (x1 - x0 - 0.2) / 2;
  for (let i = 0; i < 2; i++) { const a = x0 + 0.08 + i * (pw + 0.04); box(M.pillowW, a, a + pw, y + 0.5, y + 0.64, hz - 0.4, hz - 0.1); box(M.pillowW, a + 0.03, a + pw - 0.03, y + 0.64, y + 0.66, hz - 0.37, hz - 0.13); }
}
// buzones de aluminio bronce en la pared oeste del portal (miran a +x): 7 columnas (bajo..6º) x 4 (A..D)
function buildMailboxes(xw, y0, y1, z0, z1) {
  const d = 0.24, xf = xw + d;
  collider(xw - 0.03, xf, y0, y1, z0, z1);
  box(M.buzon2, xf - 0.004, xf, y0, y1, z0, z1, { faces: '+x', fit: [0, 0, 1, 1] });
  box(M.bronze, xw, xf - 0.004, y0, y1, z0, z1, { faces: '+y-y+z-z' });
  const cols = 7, rows = 4, cw = (z1 - z0) / cols, ch = (y1 - y0) / rows;
  for (let i = 0; i <= cols; i++) box(M.bronze, xf, xf + 0.012, y0 - 0.01, y1 + 0.01, z1 - i * cw - 0.006, z1 - i * cw + 0.006);
  for (let j = 0; j <= rows; j++) box(M.bronze, xf, xf + 0.012, y0 + j * ch - 0.006, y0 + j * ch + 0.006, z0 - 0.01, z1 + 0.01);
  // propaganda asomando por algunas ranuras
  const mats = [M.flyerW, M.flyerY, M.flyerR, M.flyerW];
  const busy = [[1, 0], [3, 2], [4, 1], [6, 1], [2, 3], [5, 0], [3, 3], [0, 1]];
  busy.forEach(([ci, rj], k) => {
    const zc = z1 - (ci + 0.5) * cw, yc = y1 - rj * ch - ch * 0.26;
    const fm = boxMesh(mats[k % 4], 0, 0.06 + (k % 3) * 0.03, -0.002, 0.002, -0.075, 0.075);
    fm.position.set(xf - 0.005, yc, zc); fm.rotation.set(rnd(-0.12, 0.12), rnd(-0.15, 0.15), -0.25 - rnd(0, 0.35)); scene.add(fm);
  });
  // montón de propaganda en el suelo, debajo
  for (let k = 0; k < 7; k++) {
    const fm = boxMesh(mats[k % 4], -0.1, 0.1, 0, 0.004, -0.14, 0.14); fm.position.set(xw + 0.25 + rnd(-0.05, 0.08), k * 0.005, 0.4 + rnd(-0.12, 0.12)); fm.rotation.y = rnd(-0.6, 0.6); scene.add(fm);
  }
  const pz = boxMesh(M.pizzaM, -0.1, 0.1, 0, 0.004, -0.1, 0.1, { fitFaces: { '+y': [0, 0, 1, 1] } }); pz.position.set(xw + 0.3, 0.036, 0.42); pz.rotation.y = 0.4; scene.add(pz);
}
// lengua de suegra en maceta de cerámica (alguna hoja seca)
function leafGeo(h, w, bend, twist) {
  const N = 7, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, ww = w * (1 - Math.pow(t, 1.8)) + 0.002, ox = bend * t * t, a = twist * t;
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.push(ox - ww * ca, t * h, -ww * sa, ox + ww * ca, t * h, ww * sa); uv.push(0, t, 1, t);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function snakePlant(x, y, z) {
  collider(x - 0.24, x + 0.24, y, y + 0.9, z - 0.24, z + 0.24, { los: false });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.46, 18, 1), M.pot); pot.position.set(x, y + 0.23, z); scene.add(pot);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.05, 18, 1), M.pot); rim.position.set(x, y + 0.45, z); scene.add(rim);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.01, 14), ps1Mat(T.white, { color: 0x2a1e14 })); soil.position.set(x, y + 0.44, z); scene.add(soil);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.03, 18), ps1Mat(T.white, { color: 0x8a5a3a })); plate.position.set(x, y + 0.015, z); scene.add(plate);
  for (let i = 0; i < 13; i++) {
    const a = i / 13 * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(0.02, 0.12), dry = i === 3 || i === 9;
    const h = dry ? rnd(0.35, 0.5) : rnd(0.55, 0.95);
    const lf = new THREE.Mesh(leafGeo(h, rnd(0.025, 0.04), dry ? 0.25 : rnd(0.02, 0.1), rnd(-0.6, 0.6)), dry ? M.leafDry : M.leaf);
    lf.position.set(x + Math.cos(a) * r, y + 0.43, z + Math.sin(a) * r); lf.rotation.y = -a; lf.rotation.z = dry ? -0.5 : rnd(-0.12, 0.12); scene.add(lf);
  }
}
// mesilla de noche con cajón (y despertador y vaso de agua si toca)
function mesita(x0, x1, z0, z1, y, stuff) {
  solid(M.walnut, x0, x1, y + 0.08, y + 0.55, z0, z1, { los: false });
  box(M.walnut, x0 - 0.01, x1 + 0.01, y + 0.55, y + 0.57, z0 - 0.01, z1 + 0.01);
  for (const xx of [x0 + 0.02, x1 - 0.05]) for (const zz of [z0 + 0.02, z1 - 0.05]) box(M.walnut, xx, xx + 0.03, y, y + 0.08, zz, zz + 0.03);
  box(M.dark, x0 + 0.03, x1 - 0.03, y + 0.4, y + 0.405, z0 - 0.002, z0, { faces: '-z' });
  box(M.bronze || M.metal, (x0 + x1) / 2 - 0.02, (x0 + x1) / 2 + 0.02, y + 0.46, y + 0.49, z0 - 0.025, z0);
  if (stuff) {
    box(M.dark, x0 + 0.06, x0 + 0.16, y + 0.57, y + 0.67, z0 + 0.12, z0 + 0.17);            // despertador
    box(M.white, x0 + 0.075, x0 + 0.145, y + 0.585, y + 0.655, z0 + 0.118, z0 + 0.12, { faces: '-z' });
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.1, 10), ps1Mat(T.white, { color: 0x9fb4b8 })); gl.position.set(x1 - 0.1, y + 0.62, z0 + 0.25); scene.add(gl);
  }
}
// aparador de nogal: cajones arriba, dos puertas, tablero que sobresale y zócalo
function aparador(x0, x1, z0, z1, y, h, backSide) {
  collider(x0, x1, y, y + h, z0, z1);
  const { put, L, D } = furnFrame(x0, x1, z0, z1, y, backSide);
  put(M.walnut, 0.02, L - 0.02, 0.06, h - 0.03, 0, D - 0.02, null, { faces: '+x-x' });
  put(M.aparador, 0.02, L - 0.02, 0.06, h - 0.03, D - 0.025, D - 0.02, null, { faces: '+z', fit: [0, 0, 1, 1] });
  put(M.walnut, 0, L, h - 0.03, h, -0.01, D + 0.01);                       // tablero
  put(M.walnut, 0.04, L - 0.04, 0, 0.06, 0.02, D - 0.05);                  // zócalo
  for (const a of [0.03, L - 0.07]) put(M.walnut, a, a + 0.04, 0, 0.06, D - 0.06, D - 0.02);
}
// ---- lo que se ve por las ventanas: edificios de enfrente, calles con farolas y el cielo de Madrid ----
function facadeTex(seed, o = {}) {
  const r = mulberry32(seed), R = (a, b) => a + r() * (b - a);
  const W = 1024, Hh = 1024, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  const floors = o.floors || 5, fh = Hh / floors, cols = o.cols || 8, cw = W / cols;
  const brick = o.brick || [58, 36, 28];
  g.fillStyle = `rgb(${brick[0]},${brick[1]},${brick[2]})`; g.fillRect(0, 0, W, Hh);
  for (let y = 0; y < Hh; y += 7) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.08})`; g.fillRect(0, y, W, 1); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '120,90,70'},${r() * 0.12})`; g.fillRect(r() * W, r() * Hh, R(4, 14), 3); }
  let ghost = o.ghost ? Math.floor(R(5, cols * floors - 3)) : -1, k = 0;
  for (let f = 0; f < floors; f++) {
    const y0 = f * fh;                                 // f=0: planta de arriba
    g.fillStyle = 'rgba(150,140,125,.22)'; g.fillRect(0, y0 + fh - 10, W, 10);   // canto del forjado
    const balcony = r() < 0.5;
    for (let ci = 0; ci < cols; ci++, k++) {
      const wx = ci * cw + cw * 0.22, ww = cw * 0.56, wy = y0 + fh * 0.2, wh = fh * 0.58;
      g.fillStyle = '#1a1612'; g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);      // marco
      const roll = r(), state = r();
      if (k === ghost) {
        g.fillStyle = '#d9a457'; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = '#120c08'; g.beginPath(); g.arc(wx + ww * 0.5, wy + wh * 0.38, ww * 0.13, 0, 6.29); g.fill();
        g.fillRect(wx + ww * 0.3, wy + wh * 0.5, ww * 0.4, wh * 0.5);
      } else if (state < 0.13) {                      // luz cálida
        const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#f0c27a'); gr.addColorStop(1, '#b8782e');
        g.fillStyle = gr; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(90,50,20,.55)'; g.fillRect(wx, wy, ww * R(0.1, 0.3), wh); g.fillRect(wx + ww * R(0.7, 0.9), wy, ww, wh);   // cortinas
      } else if (state < 0.17) {                      // tele encendida
        g.fillStyle = '#4a62a8'; g.fillRect(wx, wy, ww, wh); g.fillStyle = 'rgba(160,190,255,.35)'; g.fillRect(wx + ww * 0.3, wy + wh * 0.5, ww * 0.3, wh * 0.3);
      } else {
        g.fillStyle = '#080a10'; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(120,130,160,.08)'; g.fillRect(wx + ww * 0.1, wy, ww * 0.15, wh);
      }
      if (k !== ghost) {                              // persiana bajada a medias
        const ph = wh * (state < 0.17 ? roll * 0.4 : roll);
        for (let yy = 0; yy < ph; yy += 4) { g.fillStyle = yy % 8 ? '#3a342c' : '#2c2720'; g.fillRect(wx, wy + yy, ww, 4); }
        g.fillStyle = '#4a4238'; g.fillRect(wx - 6, wy - 12, ww + 12, 8);   // cajón de persiana
      }
      g.fillStyle = 'rgba(160,150,135,.35)'; g.fillRect(wx - 8, wy + wh + 4, ww + 16, 6);   // alféizar
      if (balcony && f > 0) {                         // barandilla de hierro
        g.fillStyle = '#0c0b0a'; g.fillRect(wx - 14, wy + wh * 0.55, ww + 28, 3); g.fillRect(wx - 14, wy + wh + 2, ww + 28, 4);
        for (let bx = wx - 14; bx < wx + ww + 14; bx += 7) g.fillRect(bx, wy + wh * 0.55, 2, wh * 0.47);
      }
      if (r() < 0.05) { g.fillStyle = 'rgba(200,190,160,.6)'; g.fillRect(wx + ww * 0.2, wy + wh + 10, ww * 0.6, 12); }   // ropa tendida
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  t.userData = t.userData || {}; if (ghost >= 0) t.userData.ghost = { ci: ghost % cols, f: Math.floor(ghost / cols), cols, floors };
  return t;
}
function streetTex(seed, lamps, len) {
  const r = mulberry32(seed), c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#121214'; g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '80,80,85'},${r() * 0.2})`; g.fillRect(r() * 256, r() * 1024, 2, 2); }
  g.fillStyle = '#2a2826'; g.fillRect(0, 0, 40, 1024); g.fillRect(216, 0, 40, 1024);        // aceras
  g.fillStyle = '#5a5650'; g.fillRect(40, 0, 3, 1024); g.fillRect(213, 0, 3, 1024);          // bordillos
  for (let y = 0; y < 1024; y += 60) { g.fillStyle = 'rgba(200,200,190,.18)'; g.fillRect(126, y, 4, 30); }
  for (let i = 0; i < 9; i++) { const y = r() * 1024, side = r() < 0.5; g.fillStyle = `rgba(${10 + r() * 30},${10 + r() * 20},${12 + r() * 20},1)`; g.fillRect(side ? 46 : 172, y, 38, 70); }   // coches aparcados
  for (const lz of lamps) {
    const y = lz / len * 1024, gr = g.createRadialGradient(28, y, 4, 28, y, 160);
    gr.addColorStop(0, 'rgba(255,160,70,.75)'); gr.addColorStop(0.4, 'rgba(200,110,40,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, y - 170, 256, 340);
  }
  return new THREE.CanvasTexture(c);
}
function skyTex() {
  // noche cerrada: casi negro arriba, azul muy oscuro abajo, alguna estrella y la luna entre nubes
  const W = 2048, Hh = 512, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, Hh, 0, 0);
  gr.addColorStop(0, '#0d1220'); gr.addColorStop(0.2, '#0a0f1c'); gr.addColorStop(0.32, '#070a14'); gr.addColorStop(0.6, '#04060c'); gr.addColorStop(1, '#020306');
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  const r = mulberry32(77);
  for (let i = 0; i < 260; i++) { const y = r() * Hh * 0.62, a = 0.25 + r() * 0.6; g.fillStyle = `rgba(210,215,235,${a * (1 - y / (Hh * 0.62)) * 0.9 + 0.1})`; g.fillRect(r() * W, y, r() < 0.1 ? 2 : 1, r() < 0.1 ? 2 : 1); }
  const mx = W * 0.32, my = Hh * 0.3;
  const gl = g.createRadialGradient(mx, my, 6, mx, my, 120); gl.addColorStop(0, 'rgba(170,185,215,.45)'); gl.addColorStop(0.25, 'rgba(90,105,140,.18)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gl; g.fillRect(mx - 130, my - 130, 260, 260);
  g.fillStyle = '#d9dde6'; g.beginPath(); g.arc(mx, my, 11, 0, 6.29); g.fill();
  g.fillStyle = 'rgba(150,155,170,.5)'; g.beginPath(); g.arc(mx - 3, my - 2, 3, 0, 6.29); g.fill(); g.beginPath(); g.arc(mx + 4, my + 3, 2, 0, 6.29); g.fill();
  for (let i = 0; i < 14; i++) { const y = Hh * (0.2 + r() * 0.3), x = r() * W, w = 200 + r() * 500; const cg = g.createLinearGradient(0, y - 12, 0, y + 12); cg.addColorStop(0, 'rgba(0,0,0,0)'); cg.addColorStop(0.5, `rgba(${Math.abs(x - mx) < 300 ? '40,46,62' : '14,17,26'},.55)`); cg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = cg; g.fillRect(x, y - 12, w, 24); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
function buildExterior() {
  const FK = 0.22;
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(95, 95, 140, 24, 1, true), ps1Mat(skyTex(), { emissive: 0xffffff, fogK: 0, side: THREE.BackSide }));
  sky.position.set(-2, 55, -3); scene.add(sky);
  const top = new THREE.Mesh(new THREE.CircleGeometry(95, 24), ps1Mat(T.white, { color: 0x020306, emissive: 0xffffff, fogK: 0, side: THREE.DoubleSide })); top.rotation.x = Math.PI / 2; top.position.set(-2, 124, -3); scene.add(top);
  const fac = (seed, o) => ps1Mat(facadeTex(seed, o), { emissive: 0xffffff, fogK: FK, tile: 15 });
  const roof = ps1Mat(T.concrete, { color: 0x3a3a40, emissive: 0x333333, fogK: FK, tile: 3 });
  const antennas = (x0, x1, z0, z1, yTop, n, seed) => {
    const r = mulberry32(seed), mm = ps1Mat(T.white, { color: 0x060606, fogK: FK * 0.5 });
    for (let i = 0; i < n; i++) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), h = 1.5 + r() * 2.5;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 5), mm); p.position.set(x, yTop + h / 2, z); scene.add(p);
      for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9 - j * 0.2, 0.03, 0.03), mm); b.position.set(x, yTop + h - 0.2 - j * 0.35, z); b.rotation.y = r() * 3; scene.add(b); }
    }
  };
  // OESTE: calle lateral y bloque de enfrente (6 plantas)
  box(fac(21, { floors: 5, cols: 8 }), -27, -26.6, -0.15, 18, -44, 3.9, { faces: '+x' });
  box(roof, -40, -26.6, 18, 18.4, -44, 3.9, { faces: '+y+x' });
  antennas(-34, -27.5, -40, 2, 18.4, 7, 5);
  box(ps1Mat(streetTex(3, [-30, -12, 2], 48), { emissive: 0xbbbbbb, fogK: FK, side: THREE.DoubleSide }), -26.6, -12.15, -0.2, -0.18, -44, 4.0, { faces: '+y', fit: [0, 0, 1, 1] });
  // ESTE: otro bloque más bajo (4 plantas) y más lejos
  box(fac(77, { floors: 4, cols: 7, brick: [70, 52, 40] }), 23.6, 24, -0.15, 12, -44, 3.9, { faces: '-x' });
  box(roof, 23.6, 40, 12, 12.4, -44, 3.9, { faces: '+y-x' });
  // CALLE: larga, con bloques de distintas alturas a los dos lados y bocacalles; a lo lejos se pierde en la oscuridad
  const FS = 0.5, sfac = (seed, o) => ps1Mat(facadeTex(seed, o), { emissive: 0xffffff, fogK: FS, tile: 15 });
  const sroof = ps1Mat(T.concrete, { color: 0x2c2c32, emissive: 0x222222, fogK: FS, tile: 3 });
  const seg = (x0, x1, h, seed, side, o = {}) => {
    const fm = sfac(seed, Object.assign({ floors: Math.round(h / 3), cols: 8 }, o));
    if (side > 0) { box(fm, x0, x1, -0.15, h, 16, 16.4, { faces: '-z' }); box(sroof, x0, x1, h, h + 0.4, 16, 28, { faces: '+y-z' }); }
    else { box(fm, x0, x1, -0.15, h, 4.0, 4.15, { faces: '+z' }); box(sroof, x0, x1, h, h + 0.4, -6, 4.15, { faces: '+y+z' }); }
  };
  seg(-80, -50, 15, 211, 1); seg(-50, -20, 21, 212, 1, { brick: [70, 50, 38] }); seg(-20, 14, 15, 213, 1, { brick: [56, 38, 30] }); seg(20, 48, 18, 214, 1, { brick: [66, 44, 32] }); seg(48, 80, 12, 215, 1);
  seg(-80, -36, 15, 201, -1); seg(12, 30, 18, 204, -1, { brick: [74, 54, 42] }); seg(36, 80, 15, 205, -1);   // el bloque pegado al nuestro (x -30..-12.3) lo levanta world2
  box(sfac(221, { floors: 5, cols: 8 }), 13.6, 14, -0.15, 15, 16, 46, { faces: '+x' });
  box(sfac(222, { floors: 6, cols: 8, brick: [60, 42, 34] }), 20, 20.4, -0.15, 18, 16, 46, { faces: '-x' });
  box(sfac(223, { floors: 7, cols: 4 }), 14, 20, -0.15, 21, 46, 46.4, { faces: '-z' });
  box(sfac(231, { floors: 5, cols: 8 }), -36.4, -36, -0.15, 15, -30, 4.0, { faces: '+x' }); box(sfac(232, { floors: 5, cols: 8 }), -30, -29.6, -0.15, 14, -30, 4.0, { faces: '-x' });
  box(sfac(233, { floors: 5, cols: 8 }), 29.6, 30, -0.15, 18, -30, 4.0, { faces: '+x' }); box(sfac(234, { floors: 5, cols: 8 }), 36, 36.4, -0.15, 15, -30, 4.0, { faces: '-x' });
  for (const lx of [-60, -40, -20, 15, 35, 55]) for (const lz of [6.3, 13.8]) {
    if (Math.abs(lx - 15) < 3 && lz > 10) continue;
    box(M.metal, lx - 0.06, lx + 0.06, 0, 4.2, lz - 0.06, lz + 0.06); box(M.lampOn, lx - 0.35, lx + 0.35, 4.1, 4.2, lz - 0.25, lz + 0.25);
  }
  { // suelo de fuera, con un hueco bajo el edificio (si no, tapa la escalera del sótano)
    const gm = ps1Mat(T.concrete, { color: 0x1c1b1a, emissive: 0x1a1a1a, fogK: FK, tile: 4 });
    const bx0 = -12.15, bx1 = 8.15, bz0 = -10.0, bz1 = 4.15;
    box(gm, -60, 60, -0.27, -0.25, -60, bz0, { faces: '+y' }); box(gm, -60, 60, -0.27, -0.25, bz1, 60, { faces: '+y' });
    box(gm, -60, bx0, -0.27, -0.25, bz0, bz1, { faces: '+y' }); box(gm, bx1, 60, -0.27, -0.25, bz0, bz1, { faces: '+y' });
  }
  antennas(25, 34, -40, 2, 12.4, 6, 9);
  box(ps1Mat(streetTex(8, [-26, -6], 48), { emissive: 0xbbbbbb, fogK: FK }), 8.15, 23.6, -0.2, -0.18, -44, 4.0, { faces: '+y', fit: [1, 0, 0, 1] });
  // NORTE (patio de manzana detrás del 6ºB): bloque alto con una figura en una ventana
  const ghostMat = fac(134, { floors: 5, cols: 9, brick: [64, 44, 34] }); WORLD.ghost = ghostMat.uniforms.map.value.userData.ghost;
  box(ghostMat, -40, 30, -0.15, 24, -26.4, -26, { faces: '+z' });
  box(roof, -40, 30, 24, 24.4, -45, -26, { faces: '+y+z' });
  antennas(-20, 20, -40, -27, 24.4, 10, 13);
  box(ps1Mat(T.concrete, { color: 0x24221f, emissive: 0x222222, fogK: FK, tile: 4 }), -40, 30, -0.2, -0.18, -26, -10.2, { faces: '+y' });
  // tejados bajos del patio (trasteros, terrazas)
  box(roof, -10, 6, 3.0, 3.3, -24, -12, { faces: '+y+z+x-x' });
  box(fac(55, { floors: 1, cols: 6 }), -10, 6, -0.15, 3.0, -12.2, -12, { faces: '+z' });
}
function picture(mat, run, c, center, ycen, w, h, dir) {
  const n0 = c + dir * 0.004, n1 = c + dir * 0.03;
  const f = run === 'x' ? (dir > 0 ? '+z' : '-z') : (dir > 0 ? '+x' : '-x');
  const fit = [0, 0, 1, 1];
  if (run === 'x') { box(mat, center - w / 2, center + w / 2, ycen - h / 2, ycen + h / 2, Math.min(n0, n1), Math.max(n0, n1), { faces: f, fit }); box(M.dark, center - w / 2, center + w / 2, ycen - h / 2, ycen + h / 2, Math.min(n0, n1), Math.max(n0, n1), { faces: '+x-x+y-y' }); }
  else { box(mat, Math.min(n0, n1), Math.max(n0, n1), ycen - h / 2, ycen + h / 2, center - w / 2, center + w / 2, { faces: f, fit }); box(M.dark, Math.min(n0, n1), Math.max(n0, n1), ycen - h / 2, ycen + h / 2, center - w / 2, center + w / 2, { faces: '+z-z+y-y' }); }
}
function crucifix(x, y, z, palm) {
  // pequeño (32 cm), de madera oscura, con el Cristo de metal envejecido; cuelga de un clavo
  const W = ps1Mat(T.walnut || T.woodPlain, { tile: 0.3, color: 0x5a4030 }), met = ps1Mat(T.metal, { tile: 0.2, color: 0x9c8c6a });
  const d = z - 0.018;
  box(W, x - 0.012, x + 0.012, y - 0.22, y + 0.1, d, z - 0.004); box(W, x - 0.085, x + 0.085, y - 0.012, y + 0.012, d, z - 0.004);
  box(W, x - 0.02, x + 0.02, y - 0.235, y - 0.205, d - 0.004, z - 0.004);                            // peana
  box(met, x - 0.005, x + 0.005, y - 0.16, y - 0.02, d - 0.006, d); box(met, x - 0.055, x + 0.055, y - 0.006, y + 0.003, d - 0.006, d);
  box(met, x - 0.008, x + 0.008, y + 0.006, y + 0.022, d - 0.007, d);                                 // cabeza
  box(M.dark, x - 0.003, x + 0.003, y + 0.115, y + 0.121, z - 0.012, z);                              // clavo
  if (palm) {   // palma rizada seca metida detrás de la cruz
    for (const [rz, h] of [[0.5, 0.5], [0.62, 0.42], [-0.45, 0.38]]) {
      const lf = new THREE.Mesh(leafGeo(h, 0.016, 0.04, 3.0), M.palm); lf.position.set(x - Math.sin(rz) * 0.18, y - 0.2, z - 0.015); lf.rotation.z = -rz; scene.add(lf);
    }
  }
}
// vitrina contra la pared este: abajo puertas de madera, arriba estantes con platos tras el cristal
function vitrina(x0, x1, z0, z1, y) {
  collider(x0, x1, y, y + 1.95, z0, z1, { los: false });
  const W = M.woodDark || M.woodPlain;
  box(W, x0, x1, y, y + 0.85, z0, z1);
  const zm = (z0 + z1) / 2;
  for (const [a, b] of [[z0 + 0.04, zm - 0.01], [zm + 0.01, z1 - 0.04]]) { box(W, x0 - 0.015, x0, y + 0.1, y + 0.78, a, b, { faces: '-x+y-y+z-z' }); box(M.metal, x0 - 0.035, x0 - 0.015, y + 0.62, y + 0.66, (Math.abs(a - zm) < Math.abs(b - zm) ? a + 0.05 : b - 0.07), (Math.abs(a - zm) < Math.abs(b - zm) ? a + 0.07 : b - 0.05)); }
  box(W, x0, x1, y + 0.85, y + 1.95, z0, z0 + 0.04); box(W, x0, x1, y + 0.85, y + 1.95, z1 - 0.04, z1);
  box(W, x1 - 0.03, x1, y + 0.85, y + 1.95, z0, z1, { faces: '-x' });
  box(W, x0 - 0.03, x1, y + 1.93, y + 2.0, z0 - 0.03, z1 + 0.03);
  for (const h of [1.25, 1.6]) box(W, x0 + 0.02, x1 - 0.03, y + h, y + h + 0.02, z0 + 0.04, z1 - 0.04);
  for (const h of [0.87, 1.27, 1.62]) for (let i = 0; i < 4; i++) {        // platos de pie
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.015, 16), M.plate); p.rotation.z = Math.PI / 2 - 0.12; p.rotation.y = 0;
    p.position.set(x1 - 0.1, y + h + 0.13, z0 + 0.2 + i * (z1 - z0 - 0.4) / 3); p.rotation.order = 'YZX'; p.rotation.y = Math.PI / 2; scene.add(p);
  }
  box(W, x0 - 0.01, x0 + 0.01, y + 0.85, y + 1.93, zm - 0.015, zm + 0.015);   // largueros del cristal
}
function noteObj(id, x, y, z, html, onRead) {
  NOTES[id] = html;
  // geometría centrada en su sitio: si se gira, gira sobre sí misma y no sale volando
  const m = boxMesh(M.noteM, -0.11, 0.11, 0, 0.012, -0.15, 0.15, { fit: [0, 0, 1, 1] });
  m.position.set(x, y + 0.002, z); m.rotation.y = rnd(-0.3, 0.3); scene.add(m);
  const it = interact(new V3(x, y + 0.1, z), 1.5, () => 'Leer nota', () => { GAME.openNote(id, onRead); it.done = true; });
  return { mesh: m, it };
}

/* ---------- el edificio ---------- */
const NODES = [];
function node(x, y, z, floor, tag) { const n = { id: NODES.length, p: new V3(x, y, z), n: [], floor, tag: tag || '' }; NODES.push(n); return n; }
function link(a, b, door) { a.n.push({ to: b.id, door }); b.n.push({ to: a.id, door }); }
const STAIR_LAMPS = [];
const ROOMDOORS = {};

function lamp(x, y, z, band, floor) {
  box(M.stairLamp, x - 0.17, x + 0.17, y - 0.05, y + 0.01, z - 0.17, z + 0.17);
  const L = addLight(x, y - 0.15, z, 0xffe7b8, 6.5, { i: 1.25, band, group: 'stair', floor, flick: 0.04 });
  STAIR_LAMPS.push(L);
  return L;
}

function buildBuilding() {
  const TOPL = TOP + 1;  // rellano de la azotea
  const floorNodes = [];
  for (let f = 0; f <= TOPL; f++) {
    const y = f * H, band = [y - 0.05, y + 2.95];
    // rellano de la escalera
    slab(4, 8.15, -4.15, -2, y); floorRect(4, 8, -4, -2, y, 'stone');
    // paredes de la caja de escalera (por planta)
    wall('z', 8.075, -4.15, 4.15, y, [{ a: -3.5, b: -2.5, sill: 1.0, top: 2.0 }]);
    windowPane('z', 8.075, -3.5, -2.5, y + 1.0, y + 2.0, -1, { view: viewRect(f, 1, 3.7, true), viewMat: M.nightViewB, blind: f % 3 === 1 ? 0.55 : 0.2 });
    wall('x', 4.075, 4, 8.15, y, []);
    wall('x', -4.075, 4, 8.15, y, f === TOPL ? [{ a: 5.5, b: 6.5, top: 2.05 }] : []);
    wall('z', 3.925, -1.85, 4.15, y, []);
    if (f === TOPL) wall('z', 3.925, -4.15, -1.85, y, []);
    lamp(6, y + 2.8, -3, band, f);
    // luz de emergencia (verde, débil)
    box(M.emerg, 7.92, 8.0, y + 2.3, y + 2.42, -3.25, -2.75);
    addLight(7.6, y + 2.3, -3, 0x6fe08a, 3.6, { i: 0.55, band: [y - 0.05, y + 3.2], group: 'emerg', floor: f, flick: 0.35 });
    // nodos de rellano
    const La = node(5, y, -3, f, 'La'), Lb = node(7, y, -3, f, 'Lb'); link(La, Lb);
    floorNodes[f] = { La, Lb };
    if (f <= TOP) {
      // ---- escalera: tramo A sube (x 6.1..8), descansillo, tramo B (x 4..5.9) ----
      const hh = H / 2, n = 9;
      for (let i = 0; i < n; i++) { const z0 = -2 + 4.5 * i / n, z1 = -2 + 4.5 * (i + 1) / n, top = y + hh * (i + 1) / n; box(M.step, 6.1, 8, top - 0.42, top, z0, z1); }
      floorRamp(6.1, 8, -2, 2.5, 'z', -2, y, 2.5, y + hh, 'stairs');
      slab(4, 8, 2.5, 4.15, y + hh); floorRect(4, 8, 2.5, 4, y + hh, 'stone');
      for (let i = 0; i < n; i++) { const z1 = 2.5 - 4.5 * i / n, z0 = 2.5 - 4.5 * (i + 1) / n, top = y + hh + hh * (i + 1) / n; box(M.step, 4, 5.9, top - 0.42, top, z0, z1); }
      floorRamp(4, 5.9, -2, 2.5, 'z', 2.5, y + hh, -2, y + H, 'stairs');
      lamp(6, y + hh + 2.75, 3.3, [y + hh - 0.05, y + hh + 2.95], f);
      // pasamanos (escalonado, a la PS1)
      for (let i = 0; i < n; i++) {
        const za = -2 + 4.5 * i / n, zb = -2 + 4.5 * (i + 1) / n, ta = y + hh * (i + 1) / n;
        box(M.handrail, 7.93, 8.0, ta + 0.86, ta + 0.92, za, zb, { faces: '-x+y-y' });
        const tb = y + hh + hh * (n - i) / n;
        box(M.handrail, 4.0, 4.07, tb + 0.86, tb + 0.92, za, zb, { faces: '+x+y-y' });
      }
      // nodos de escalera
      const A0 = node(7, y, -2, f), A1 = node(7, y + hh, 2.5, f), M1 = node(7, y + hh, 3.25, f, 'mid'), M2 = node(5, y + hh, 3.25, f, 'mid'), B0 = node(5, y + hh, 2.5, f), B1 = node(5, y + H, -2, f + 1);
      link(Lb, A0); link(A0, A1); link(A1, M1); link(M1, M2); link(M2, B0); link(B0, B1);
      floorNodes[f].B1 = B1;
    }
    if (f > 0) link(floorNodes[f - 1].B1, floorNodes[f].La);
  }
  // muro central de la escalera (separa tramos)
  solid(M.gotele, 5.9, 6.1, 0, (TOP + 1) * H + 1.1, -2, 2.5);
  // hueco bajo el primer tramo B
  solid(M.concrete, 4, 5.9, 0, H / 2 - 0.02, -2, 2.5);
  // barandilla arriba
  const yT = (TOP + 1) * H;
  solid(M.rail, 6.1, 8, yT, yT + 1.0, -2.06, -1.94);
  slab(4, 8.15, -4.15, 4.15, yT + H);
  // puerta de la azotea (cerrada)
  WORLD.roofDoor = makeDoor('x', -4.075, 6, yT, { mat: M.metalDoor, locked: true, lockedText: 'La azotea. Cerrada con candado.', openDir: -1 });
  box(M.white, 4, 8, yT + H - 0.3, yT + H, -4, -2, { faces: '-y' });

  // ---- pasillos de cada planta ----
  const DX = { A: -8.5, B: -1.5, C: -8.5, D: -1.5 };
  for (let f = 0; f <= TOP; f++) {
    const y = f * H, band = [y - 0.05, y + 2.95];
    floorRect(-12.15, 4, -4.15, -1.85, y, 'stone');   // igual que la losa: antes quedaba una rendija de 15 cm por la que se caía al sótano
    slab(-12.15, 4, -4.15, -1.85, y);
    if (f === TOP) slab(-12.15, 4, -4.15, -1.85, y + H);
    // pared norte (A, B, ascensor)
    wall('x', -4.075, -12.15, 4, y, [{ a: DX.A - 0.475, b: DX.A + 0.475, top: 2.1 }, { a: DX.B - 0.475, b: DX.B + 0.475, top: 2.1 }, { a: 2.0, b: 3.0, top: 2.1 }]);
    // pared sur
    if (f === 0) wall('x', -1.925, -12.15, 4, y, [{ a: -11.85, b: -6.15, top: 2.55 }, { a: -2.975, b: -2.025, top: 2.1 }, { a: 1.525, b: 2.475, top: 2.1 }]);
    else wall('x', -1.925, -12.15, 4, y, [{ a: DX.C - 0.475, b: DX.C + 0.475, top: 2.1 }, { a: DX.D - 0.475, b: DX.D + 0.475, top: 2.1 }]);
    // testero con ventana
    if (f > 0) { wall('z', -12.075, -4.15, -1.85, y, [{ a: -3.5, b: -2.5, sill: 1.0, top: 2.0 }]); windowPane('z', -12.075, -3.5, -2.5, y + 1.0, y + 2.0, 1, { view: viewRect(f, 1, 1.3, false), blind: f % 2 ? 0.32 : 0.12 }); }
    else wall('z', -12.075, -4.15, -1.85, y, []);
    lamp(-8, y + 2.8, -3, band, f); lamp(-1.5, y + 2.8, -3, band, f);
    // claridad azulada de la calle por la ventana del fondo
    if (f > 0) addLight(-11.5, y + 1.6, -3, 0x56689a, 5.5, { i: 1.05, band, group: 'moon', floor: f });
    // ascensor
    const elevOpen = false;   // todas las plantas con las puertas del ascensor cerradas (antes el 3º estaba abierto)
    if (!elevOpen && f !== 0) box(M.elev, 2.0, 3.0, y, y + 2.1, -4.12, -4.04, { faces: '+z', fit: [0, 0, 1, 1] });   // en el bajo, puertas correderas (world2)
    else {
      box(M.elev, 2.0, 2.28, y, y + 2.1, -4.12, -4.04, { faces: '+z', fit: [0, 0, 0.28, 1] });
      box(M.elev, 2.72, 3.0, y, y + 2.1, -4.12, -4.04, { faces: '+z', fit: [0.72, 0, 1, 1] });
      box(M.dark, 2.0, 3.0, y - 0.6, y + 2.2, -6.0, -5.95, { faces: '+z' });
      box(M.dark, 1.95, 2.0, y - 0.6, y + 2.2, -6.0, -4.13, { faces: '+x' });
      box(M.dark, 3.0, 3.05, y - 0.6, y + 2.2, -6.0, -4.13, { faces: '-x' });
      box(M.dark, 2.0, 3.0, y - 0.65, y - 0.6, -6.0, -4.13, { faces: '+y' });
      box(M.metal, 2.0, 3.0, y + 1.15, y + 1.25, -5.95, -4.16, { faces: '-y+z' });   // cabina atascada
    }
    const ec = collider(2.0, 3.0, y, y + 2.1, -4.15, -4.0); if (f === 0) WORLD.elevCol0 = ec;
    box(M.button, 3.18, 3.26, y + 1.15, y + 1.27, -4.0, -3.98, { faces: '+z' });
    interact(new V3(3.22, y + 1.2, -3.9), 1.3, () => 'Llamar al ascensor', () => {
      SFX.click(new V3(3.22, y + 1.2, -3.9), 0.5);
      if (GAME.callElevator && GAME.callElevator(f)) return;
      if (elevOpen) sub('NICO: Está atascado entre dos plantas. Ahí dentro no hay nadie... creo.'); else sub('AVERIADO. Lleva así desde el verano.');
    });
    // pulsador del minutero
    box(M.button, 3.5, 3.58, y + 1.15, y + 1.25, -2.01, -1.99, { faces: '-z' });
    interact(new V3(3.54, y + 1.2, -2.1), 1.3, () => 'Pulsar la luz', () => {
      SFX.button(new V3(3.54, y + 1.2, -2.1), 0.6); makeNoise(new V3(3.54, y + 1.2, -2.1), 1.5);
      if (WORLD.power === 'pre') WORLD.stairTimer = 40;
      else if (WORLD.power === 'off') sub('Nada. No hay luz en todo el edificio.');
    });
    // nodos del pasillo
    const xs = [-10.5, -8.5, -5, -1.5, 1.5, 3.2]; if (f === 0) xs.push(-2.5, 2.0, -9.0);
    xs.sort((a, b) => a - b);
    let prev = null; const cn = {};
    for (const x of xs) { const n0 = node(x, y, -3, f, 'c'); cn[x] = n0; if (prev) link(prev, n0); prev = n0; }
    link(prev, floorNodes[f].La);
    floorNodes[f].c = cn;
    // puertas de las viviendas
    for (const L of ['A', 'B', 'C', 'D']) {
      if (f === 0 && (L === 'C' || L === 'D')) continue;
      const north = L === 'A' || L === 'B';
      const label = f === 0 ? `BAJO ${L}` : `${f}º${L}`;
      const key = f === 0 ? `0${L}` : `${f}${L}`;
      const d = makeDoor('x', north ? -4.075 : -1.925, DX[L], y, { label, plate: f === 0 ? `B${L}` : `${f}${L}`, plateSide: north ? 1 : -1, openDir: north ? -1 : 1, locked: true, lockedText: lockedLine(key) });
      ROOMDOORS[key] = d;
    }
  }
  // ---- planta baja: portal, garita, cuarto de contadores ----
  buildGround(floorNodes);
  buildExterior();
  // ---- viviendas abiertas ----
  buildApt6B(floorNodes); buildApt2A(floorNodes); buildApt4D(floorNodes); buildApt5C(floorNodes);
  WORLD.floorNodes = floorNodes;
  buildExtras(floorNodes);
  WORLD.floorNodes = floorNodes;
}
const LOCKED_LINES = {
  '3C': '¿Quién es? ... No esperamos a nadie. Váyase.',
  '1A': 'Se oye una radio muy bajita al otro lado.',
  '5B': 'En la puerta hay una corona de flores secas.',
  '2B': 'Una pegatina: "AQUÍ NO HAY NADA QUE ROBAR".',
};
function lockedLine(key) { return LOCKED_LINES[key] || pick(['Cerrada con llave.', 'Cerrada. No contesta nadie.', 'Cerrada.']); }

// habitación: límites interiores; holes por lado n/s/w/e; side = lado que da al pasillo (no se dibuja pared, solo forro)
function room(x0, x1, z0, z1, yb, o = {}) {
  const wm = o.wall || M.wallpaper, fm = o.floor || M.parquet, t = 0.15;
  box(fm, x0, x1, yb - 0.22, yb, z0, z1, { faces: '+y' });
  box(o.ceil || M.ceiling, x0, x1, yb + H - 0.22, yb + H, z0, z1, { faces: '-y' });
  collider(x0, x1, yb - 0.22, yb, z0, z1, { move: false }); collider(x0, x1, yb + H - 0.22, yb + H, z0, z1, { move: false });
  floorRect(x0, x1, z0, z1, yb, o.surf || 'wood');
  const hs = (s) => (o.holes && o.holes[s]) || [];
  const corr = o.corridor;
  const lining = (run, c, a, b, faces, holes) => wall(run, c, a, b, yb, holes, wm, { faces, t: 0.008, col: false });
  const has = (k) => !!corr && corr.includes(k);
  if (has('n')) lining('x', z0 + 0.006, x0, x1, '+z', hs('n')); else wall('x', z0 - t / 2, x0 - t, x1 + t, yb, hs('n'), wm, { faces: '+z' });
  if (has('s')) lining('x', z1 - 0.006, x0, x1, '-z', hs('s')); else wall('x', z1 + t / 2, x0 - t, x1 + t, yb, hs('s'), wm, { faces: '-z' });
  if (has('w')) lining('z', x0 + 0.006, z0, z1, '+x', hs('w')); else wall('z', x0 - t / 2, z0, z1, yb, hs('w'), wm, { faces: '+x' });
  if (has('e')) lining('z', x1 - 0.006, z0, z1, '-x', hs('e')); else wall('z', x1 + t / 2, z0, z1, yb, hs('e'), wm, { faces: '-x' });
  // zócalo de madera
  if (!o.noSkirt) {
    const k = 0.1, sm = M.woodPlain;
    box(sm, x0, x1, yb, yb + k, z0, z0 + 0.02, { faces: '+z' }); box(sm, x0, x1, yb, yb + k, z1 - 0.02, z1, { faces: '-z' });
    box(sm, x0, x0 + 0.02, yb, yb + k, z0, z1, { faces: '+x' }); box(sm, x1 - 0.02, x1, yb, yb + k, z0, z1, { faces: '-x' });
  }
}
function roomNodes(cnode, x, zDoor, zIn1, zIn2, y, f, door) {
  const a = node(x, y, zIn1, f, 'room'), b = node(x, y, zIn2, f, 'room');
  link(cnode, a, door); link(a, b);
  return [a, b];
}

function buildGround(FN) {
  const y = 0;
  // portal (hall)
  room(-11.925, -6.075, -1.85, 3.925, y, { floor: M.terrazo, wall: { split: 1.2, lo: M.tile, hi: M.gotele }, surf: 'stone', corridor: 'n', holes: { n: [{ a: -11.85, b: -6.15, top: 2.55 }], s: [{ a: -9.6, b: -8.4, top: 2.3 }] }, noSkirt: true });
  // buzones
  buildMailboxes(-11.925, 1.0, 1.9, -0.6, 1.6);
  // maceta
  snakePlant(-6.7, 0, 3.3);
  // puerta del portal: hierro y cristal
  const fd = makeDoor('x', 3.925 + 0.075, -9.0, y, { w: 1.2, mat: M.portalDoor, locked: true, openDir: 1, lockedText: '', verb: 'Abrir el portal',
    onTry: (d) => GAME.tryFrontDoor(d) });
  WORLD.frontDoor = fd;
  // barra de empuje a los dos lados, montante con el número, portero automático y placa en la fachada
  for (const sz of [1, -1]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 10), M.bronze); bar.rotation.z = Math.PI / 2; bar.position.set(0.6, 1.05, sz * 0.085); fd.g.add(bar);
    for (const bx of [0.18, 1.02]) { const st = boxMesh(M.bronze, -0.012, 0.012, -0.012, 0.012, 0, 0.05); st.position.set(bx, 1.05, sz > 0 ? 0.035 : -0.085); fd.g.add(st); }
  }
  box(M.transom, -9.6, -8.4, 2.05, 2.3, 3.99, 4.01, { faces: '+z-z', fit: [0, 0, 1, 1] });
  box(M.bronze, -9.62, -8.38, 2.03, 2.07, 3.97, 4.03);
  box(M.intercom, -10.32, -9.96, 1.12, 1.72, 4.15, 4.185, { faces: '+z', fit: [0, 0, 1, 1] });
  box(M.metal, -10.32, -9.96, 1.12, 1.72, 4.15, 4.185, { faces: '+x-x+y-y' });
  box(M.plaque, -9.2, -8.8, 2.42, 2.72, 4.15, 4.165, { faces: '+z', fit: [0, 0, 1, 1] });
  // calle
  // asfalto de la calle con la luz de las farolas pintada (charcos de sodio), línea discontinua, paso de cebra,
  // alcantarillas y parches: así de noche se ve textura y no un agujero negro
  const roadTex = (() => {
    const W = 4096, Hh = 320, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d'), r = mulberry32(913);
    const X = x => (x + 80) / 160 * W, Z = z => (z - 4.15) / (16 - 4.15) * Hh;
    g.fillStyle = '#353331'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 90000; i++) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(0,0,0,${0.08 + r() * 0.22})` : `rgba(150,146,138,${0.05 + r() * 0.16})`; g.fillRect(r() * W, r() * Hh, 1 + (r() < 0.2), 1); }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '20,20,20' : '70,68,64'},${0.25 + r() * 0.3})`; g.fillRect(r() * W, Z(6.4) + r() * (Z(13.9) - Z(6.4) - 30), 30 + r() * 120, 12 + r() * 30); }   // parches
    g.strokeStyle = 'rgba(15,15,15,.6)'; g.lineWidth = 1;
    for (let i = 0; i < 70; i++) { let x = r() * W, y = r() * Hh; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 16; g.lineTo(x, y); } g.stroke(); }   // grietas
    g.fillStyle = 'rgba(16,16,16,.55)'; g.fillRect(0, Z(6.4) - 6, W, 6); g.fillRect(0, Z(13.9), W, 6);   // cuneta junto al bordillo
    g.fillStyle = 'rgba(220,214,196,.62)';
    for (let x = -80; x < 80; x += 5) if (x < 3 || x > 8.5) g.fillRect(X(x), Z(10.15) - 2, X(x + 3) - X(x), 4);   // línea discontinua
    for (let z = 6.9; z < 13.6; z += 1.0) g.fillRect(X(4.4), Z(z), X(7.6) - X(4.4), Z(z + 0.5) - Z(z));        // paso de cebra
    for (const [mx, mz] of [[-30, 8.4], [-8, 11.6], [11, 8.2], [33, 11.8], [-52, 11.0]]) {                       // alcantarillas
      g.fillStyle = '#1a1918'; g.beginPath(); g.arc(X(mx), Z(mz), 11, 0, 6.29); g.fill(); g.strokeStyle = '#4a4844'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#2a2826'; for (let k = -2; k <= 2; k++) g.fillRect(X(mx) - 8, Z(mz) + k * 4 - 1, 16, 2);
    }
    const pool = (x, z, rad, a) => { const gr = g.createRadialGradient(X(x), Z(z), 2, X(x), Z(z), rad); gr.addColorStop(0, `rgba(255,170,80,${a})`); gr.addColorStop(0.45, `rgba(210,120,50,${a * 0.42})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X(x) - rad, Z(z) - rad, rad * 2, rad * 2); };
    for (const lx of [-60, -40, -20, 15, 35, 55]) for (const lz of [6.3, 13.8]) { if (Math.abs(lx - 15) < 3 && lz > 10) continue; pool(lx, lz, 210, 0.42); }
    pool(-5, 6.3, 240, 0.5);
    for (let i = 0; i < 9; i++) { const px = -70 + r() * 140, pz = 6.8 + r() * 6.6, gr = g.createRadialGradient(X(px), Z(pz), 1, X(px), Z(pz), 26 + r() * 30); gr.addColorStop(0, 'rgba(120,120,130,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X(px) - 60, Z(pz) - 60, 120, 120); }   // charcos
    const t = new THREE.CanvasTexture(c); t.userData = { ftfLim: 4096 }; return t;   // a tamaño completo: si no, el grano se pierde
  })();
  const roadMat = ps1Mat(roadTex, { emissive: 0x9a9a9a, fogK: 0.32 }), walkMat = ps1Mat(T.street, { tile: 1, emissive: 0x4a4a46, fogK: 0.35 });
  box(roadMat, -80, 80, -0.17, -0.15, 4.15, 16, { faces: '+y', fit: [0, 0, 1, 1] }); WORLD.roadMat = roadMat;
  box(walkMat, -80, 80, -0.15, 0.0, 4.15, 6.4, { faces: '+y+z' });
  // trampilla de hierro de la carbonera, en la acera delante del bloque
  box(ps1Mat(makeTex(32, 32, (g, w, h) => { g.fillStyle = '#2e2c2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4744'; for (let y = 3; y < h; y += 5) for (let x = (y % 10 ? 2 : 4); x < w; x += 5) g.fillRect(x, y, 2, 2); g.strokeStyle = '#1a1918'; g.strokeRect(0.5, 0.5, w - 1, h - 1); }, false), { emissive: 0x555555, fogK: 0.35 }), 2.15, 3.05, 0.0, 0.012, 4.45, 5.05, { faces: '+y', fit: [0, 0, 1, 1] });
  box(walkMat, -80, 14, -0.15, 0.0, 13.9, 16, { faces: '+y-z' }); box(walkMat, 20, 80, -0.15, 0.0, 13.9, 16, { faces: '+y-z' });
  box(M.asphalt, 14, 20, -0.17, -0.15, 16, 46, { faces: '+y' });
  floorRect(-24, 12, 4.15, 6.4, 0, 'stone'); floorRect(-24, 12, 6.4, 16, -0.15, 'stone');
  // fachada propia: la construye buildFacade13() (ending.js)
  const carX = ps1Mat(T.car, { tile: 1, emissive: 0x5a5a5a, fogK: 0.4 });
  for (const [cx, cz] of [[3, 14.9], [26, 14.9], [-34, 5.3], [44, 5.3]]) { box(carX, cx - 2.1, cx + 2.1, 0, 0.72, cz - 0.85, cz + 0.85); box(carX, cx - 1.3, cx + 1.1, 0.72, 1.2, cz - 0.75, cz + 0.75); box(M.dark, cx - 1.25, cx + 1.05, 0.76, 1.16, cz - 0.77, cz + 0.77, { faces: '+z-z' }); }
  box(carX, -16, -11.8, 0, 0.75, 9.0, 10.8); box(carX, -15.2, -12.5, 0.75, 1.25, 9.15, 10.65); box(M.dark, -15.1, -12.6, 0.8, 1.2, 9.1, 10.7, { faces: '+z-z' });
  solid(M.metal, -5.08, -4.92, 0, 4.2, 6.2, 6.36); box(M.lampOn, -5.4, -4.6, 4.1, 4.2, 6.0, 6.6);
  addLight(-5, 3.9, 6.3, 0xffa04a, 11, { i: 1.4, band: [-1, 4.0], group: 'street' });
  collider(-24, 12, 0, 5, 16, 16.4); collider(-24, -12.15, 0, 5, -4.2, 4.15); collider(12, 12.2, 0, 5, 4, 16);
  // nodos del portal
  const c = FN[0].c;
  const h1 = node(-9, y, -0.5, 0, 'hall'), h2 = node(-9, y, 2.6, 0, 'hall'), h3 = node(-7, y, 1.0, 0, 'hall');
  link(c[-9.0], h1); link(h1, h2); link(h1, h3); link(h2, h3);
  WORLD.hallNode = h2;

  // garita / vivienda de la portera
  room(-5.925, -0.075, -1.85, 3.925, y, { wall: M.wallpaper2, corridor: 'n', holes: { n: [{ a: -2.975, b: -2.025, top: 2.1 }] } });
  const gd = makeDoor('x', -1.925, -2.5, y, { label: 'PORTERÍA', locked: false, openDir: 1 });
  table(-4.6, 1.0, y, 1.4, 0.7);
  chair(-4.6, 1.8, y, '+z');
  box(M.calM, -5.92, -5.9, 1.3, 1.75, 2.2, 2.5, { faces: '+x', fit: [0, 0, 1, 1] });
  picture(M.sampler, 'z', -0.075, 0.45, 1.62, 0.66, 0.52, -1);      // "Bendice Señor esta casa" en punto de cruz
  crucifix(-2.2, 1.68, 3.925);                                       // crucifijo pequeño sobre el cabecero
  vitrina(-0.55, -0.075, 2.6, 3.8, 0);
  box(M.keyBoard, -0.11, -0.09, 1.3, 1.6, -0.9, -0.2, { faces: '-x', fit: [0, 0, 1, 1] });
  bed(-2.95, -1.45, 1.95, 3.85, y);
  mesita(-1.4, -0.95, 3.45, 3.9, y, true);
  wardrobe(-5.55, -0.8, y, '+x');
  noteObj('garita', -4.4, 0.77, 1.0, `<p><b>LIBRO DE LA PORTERÍA — 1998</b></p><p>3ºC: se marchó sin pagar la derrama.<br>5ºA: se marchó.<br>1ºB: se marchó.<br>2ºA: la niña llora por la noche.</p><p>Copia de las llaves de todos los pisos: en mi casa (Bajo B), en el cajón.<br>La de mi casa, abajo, en mi trastero.</p><p>Nadie se va de mi casa sin pagar. Nadie. Lo apunto todo.</p><p class="close">— Rosario, portera</p>`);
  addBattery(-4.95, 0.77, 0.85);
  const gn = roomNodes(c[-2.5], -2.5, -1.9, -0.8, 1.2, y, 0, gd);

  // cuarto de contadores
  room(0.075, 3.85, -1.85, 3.925, y, { floor: M.concrete, wall: M.concrete, ceil: M.concrete, surf: 'stone', corridor: 'ne', holes: { n: [{ a: 1.525, b: 2.475, top: 2.1 }] }, noSkirt: true });
  const kd = makeDoor('x', -1.925, 2.0, y, { label: 'CONTADORES', mat: M.metalDoor, locked: false, openDir: 1 });
  buildMeterRoom(y);
  box(M.panelM, 3.78, 3.84, 1.0, 1.8, 0.4, 1.4, { faces: '-x', fit: [0, 0, 1, 1] });
  WORLD.panelPos = new V3(3.7, 1.4, 0.9);
  interact(WORLD.panelPos, 1.6, () => GAME.panelText(), () => GAME.usePanel());
  roomNodes(c[2.0], 2.0, -1.9, -0.6, 1.5, y, 0, kd);
}

// cuarto de contadores: centralización de contadores, tuberías, trastos
// tablero de llaves de la portería: madera, ganchos, llaves con etiqueta del piso
function keysTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d');
  g.fillStyle = '#4a2f1a'; g.fillRect(0, 0, 256, 112); g.fillStyle = '#5e3c22'; g.fillRect(6, 6, 244, 100);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(30,15,5,${Math.random() * 0.2})`; g.fillRect(Math.random() * 256, Math.random() * 112, 30, 1); }
  const flats = ['1A', '1B', '2A', '2B', '3A', '3B', '3C', '4A', '4D', '5A', '5C', '6B'];
  g.font = 'bold 9px monospace'; g.textAlign = 'center';
  flats.forEach((f, i) => {
    const x = 24 + (i % 6) * 40, y = 18 + Math.floor(i / 6) * 48;
    g.fillStyle = '#c9b48a'; g.fillRect(x - 1, y - 2, 3, 6);
    if (f === '2A' || f === '4D' || f === '5C' || Math.random() < 0.25) return;   // faltan llaves
    g.strokeStyle = '#b9a46a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y + 8, 4, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#a89058'; g.fillRect(x - 1, y + 12, 3, 14); g.fillRect(x + 1, y + 20, 4, 2); g.fillRect(x + 1, y + 24, 3, 2);
    g.fillStyle = '#e6dcc0'; g.fillRect(x + 5, y + 8, 14, 10); g.fillStyle = '#2a1c10'; g.fillText(f, x + 12, y + 16);
  });
  return new THREE.CanvasTexture(c);
}
function blindTex() {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16; const g = c.getContext('2d');
  g.fillStyle = '#e4dccb'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#9a917e'; g.fillRect(0, 13, 16, 3); g.fillStyle = '#f2ece0'; g.fillRect(0, 1, 16, 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function shadeTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#d9b77c'; g.fillRect(0, 0, 64, 32);
  for (let x = 0; x < 64; x += 4) { g.fillStyle = 'rgba(120,80,30,.25)'; g.fillRect(x, 0, 1, 32); }
  g.fillStyle = '#8a5a2a'; g.fillRect(0, 0, 64, 2); g.fillRect(0, 29, 64, 3);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}
function doilyTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#f2ecdc'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(120,100,70,.45)'; g.lineWidth = 1;
  for (let r = 4; r < 34; r += 5) { g.beginPath(); g.arc(32, 32, r, 0, Math.PI * 2); g.stroke(); }
  for (let a = 0; a < 24; a++) { g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a / 24 * 6.283) * 34, 32 + Math.sin(a / 24 * 6.283) * 34); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function signTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#d8cfb4'; g.fillRect(0, 0, 128, 160);
  g.fillStyle = '#e2b21c'; g.beginPath(); g.moveTo(64, 10); g.lineTo(118, 100); g.lineTo(10, 100); g.closePath(); g.fill();
  g.lineWidth = 6; g.strokeStyle = '#111'; g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.moveTo(70, 30); g.lineTo(50, 66); g.lineTo(66, 66); g.lineTo(56, 92); g.lineTo(80, 56); g.lineTo(64, 56); g.lineTo(74, 30); g.closePath(); g.fill();
  g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('PELIGRO', 64, 122); g.font = 'bold 12px sans-serif'; g.fillText('ALTA TENSIÓN', 64, 142);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(60,45,20,${Math.random() * 0.12})`; g.fillRect(Math.random() * 128, Math.random() * 160, 3, 3); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
function cyl(mat, x, y, z, r, len, axis = 'y', seg = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.set(x, y, z); if (axis === 'x') m.rotation.z = Math.PI / 2; else if (axis === 'z') m.rotation.x = Math.PI / 2;
  scene.add(m); return m;
}
function buildMeterRoom(y) {
  // batería de contadores en la pared del fondo
  box(M.meters, 0.95, 3.75, y + 0.95, y + 2.35, 3.86, 3.925, { faces: '-z', fit: [0, 0, 1, 1] });
  box(M.dark, 0.95, 3.75, y + 0.93, y + 2.37, 3.9, 3.925, { faces: '-z' });
  box(M.signHV, 2.15, 2.55, y + 2.42, y + 2.92, 3.85, 3.86, { faces: '-z', fit: [0, 0, 1, 1] });
  box(M.signHV, 3.83, 3.84, y + 1.95, y + 2.45, 0.65, 1.05, { faces: '-x', fit: [0, 0, 1, 1] });
  // tubos y canaletas
  cyl(M.metal, 3.72, y + 1.5, -1.72, 0.05, 3.0);
  cyl(M.metal, 3.6, y + 1.5, -1.74, 0.03, 3.0);
  cyl(M.metal, 2.0, y + 2.78, 3.78, 0.06, 3.7, 'x');
  cyl(M.metal, 1.9, y + 2.64, 3.8, 0.035, 3.6, 'x');
  cyl(M.metal, 0.2, y + 2.78, 1.0, 0.045, 5.6, 'z');
  for (const x of [1.3, 2.0, 2.7, 3.4]) cyl(M.metal, x, y + 2.55, 3.84, 0.018, 0.4);   // cables al techo
  // estantería metálica con botes de pintura
  for (const [x0, x1] of [[0.12, 0.16], [0.5, 0.54]]) for (const z of [-0.6, 1.6]) box(M.metal, x0, x1, y, y + 1.85, z - 0.02, z + 0.02);
  for (const h of [0.15, 0.7, 1.25, 1.8]) box(M.metal, 0.1, 0.56, y + h, y + h + 0.03, -0.62, 1.62);
  collider(0.08, 0.58, y, y + 1.9, -0.65, 1.65);
  const can = ps1Mat(T.metal, { color: 0x9a8f7c });
  for (const [z, hh, cr] of [[-0.35, 0.18, 0.11], [-0.08, 0.18, 0.11], [0.5, 0.73, 0.1], [0.8, 0.73, 0.12], [1.3, 0.18, 0.09], [0.1, 1.28, 0.08], [1.1, 1.28, 0.1]]) cyl(can, 0.33, y + hh + 0.12, z, cr, 0.22);
  box(M.cardboard, 0.15, 0.52, y + 1.28, y + 1.58, 0.35, 0.85, { fit: [0, 0, 1, 1] });
  // cajas de cartón amontonadas en la esquina
  const bx = [[0.15, 0.85, 0, 0.6, 2.75, 3.75], [0.18, 0.78, 0.6, 1.05, 2.9, 3.6], [0.95, 1.5, 0, 0.45, 3.2, 3.8], [0.2, 0.7, 1.05, 1.35, 3.0, 3.45]];
  for (const [x0, x1, a, b, z0, z1] of bx) box(M.cardboard, x0, x1, y + a, y + b, z0, z1, { fit: [0, 0, 1, 1] });
  collider(0.12, 1.52, y, y + 1.4, 2.72, 3.85);
  // cubo de fregar y fregona apoyada
  const bucket = ps1Mat(T.white, { color: 0x3c5a7a });
  cyl(bucket, 3.35, y + 0.17, 2.75, 0.17, 0.34, 'y', 12); collider(3.15, 3.55, y, y + 0.35, 2.55, 2.95);
  const stick = boxMesh(M.door, -0.015, 0.015, 0, 1.35, -0.015, 0.015); stick.position.set(3.4, y + 0.1, 2.8); stick.rotation.z = -0.22; scene.add(stick);
  // escoba
  const br = boxMesh(M.door, -0.015, 0.015, 0, 1.3, -0.015, 0.015); br.position.set(0.7, y, -1.65); br.rotation.x = 0.18; scene.add(br);
  box(M.dark, 0.6, 0.8, y, y + 0.18, -1.75, -1.68);
  // bombilla pelada, fundida
  cyl(M.dark, 2.0, y + 2.82, 1.0, 0.006, 0.36);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), ps1Mat(T.white, { color: 0x888270 })); bulb.position.set(2.0, y + 2.6, 1.0); scene.add(bulb);
  interact(new V3(2.35, y + 1.6, 3.5), 1.7, () => 'Mirar los contadores', () => sub(pick(['Todos los discos parados. Ni un contador se mueve.', 'Hay un papelito pegado en el del 6ºB: "NO PAGA".', 'Huele a quemado y a humedad.'])));
}

// blíster de 4 pilas AA tumbado: cartón impreso + las pilas encima
function addBattery(x, y, z) {
  return;   // ya no hay pilas: la linterna no se gasta
  const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = rnd(-0.6, 0.6); scene.add(m);
  m.add(boxMesh(M.battCard, -0.05, 0.05, 0, 0.003, -0.08, 0.08, { fitFaces: { '+y': [0, 0, 1, 1] } }));
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.05, 10), M.battery); b.rotation.x = Math.PI / 2; b.rotation.y = Math.PI / 2;
    b.position.set(-0.024 + i * 0.016, 0.0105, -0.005); m.add(b);
  }
  const it = interact(new V3(x, y + 0.1, z), 1.4, () => it.taken ? null : 'Coger pilas', () => { it.taken = true; m.visible = false; GAME.addBattery(); });
}
function addFuse(x, y, z, id) {
  const m = boxMesh(M.fuseM, -0.03, 0.03, 0, 0.1, -0.03, 0.03, { fit: [0, 0, 1, 1] }); m.position.set(x, y, z); m.rotation.z = Math.PI / 2; m.position.y += 0.03; scene.add(m);
  const it = interact(new V3(x, y + 0.08, z), 1.5, () => it.taken ? null : 'Coger el fusible', () => { it.taken = true; m.visible = false; GAME.takeFuse(id, new V3(x, y, z)); });
  return it;
}

function buildApt6B(FN) {
  const f = 6, y = f * H, x0 = -4.925, x1 = 1.35, z0 = -9.925, z1 = -4.15;
  room(x0, x1, z0, z1, y, { wall: M.wallpaper, corridor: 's', holes: { s: [{ a: -1.975, b: -1.025, top: 2.1 }], n: [{ a: -3.6, b: -2.4, sill: 1.0, top: 2.1 }] } });
  windowPane('x', z0 - 0.075, -3.6, -2.4, y + 1.0, y + 2.1, 1, { curtains: true, view: viewRect(6.4, 1.2 / 1.1, 9.1, true), viewMat: M.nightViewB });
  const d = ROOMDOORS['6B'];
  d.lockedText = '';
  d.onTry = (dd) => GAME.knock6B(dd);
  const ty = table(-1.6, -7.0, y, 1.3, 0.85);
  chair(-1.6, -7.75, y, '-z'); chair(-1.6, -6.25, y, '+z');
  sofa(-4.85, -4.1, -8.6, -5.4, y, '-x');
  // tele apagada y aparador
  aparador(-2.2, -0.6, -9.9, -9.4, y, 0.7, '-z');
  box(M.doily, -1.85, -0.95, y + 0.7, y + 0.705, -9.88, -9.42, { faces: '+y' });
  crtTV(-1.4, y + 0.705, -9.43, '+z', 0.68);
  box(M.dark, -2.1, -1.9, y + 0.7, y + 0.95, -9.75, -9.6); // radio-casete pequeño
  box(M.metal, -2.09, -1.91, y + 0.75, y + 0.9, -9.6, -9.595, { faces: '+z' });
  box(M.calM, 1.33, 1.35, y + 1.35, y + 1.8, -6.6, -6.3, { faces: '-x', fit: [0, 0, 1, 1] });
  picture(M.painting, 'z', -4.925, -7.42, y + 1.62, 0.84, 0.63, 1);
  picture(M.photoM, 'z', -4.925, -6.35, y + 1.6, 0.24, 0.32, 1);
  wardrobe(0.95, -8.8, y, '-x');
  // lámpara de pie encendida (antes del apagón)
  // lámpara de pie: pie redondo, barra de latón, pantalla plisada que brilla y bombilla
  const brass = ps1Mat(T.metal, { color: 0xb08a4a });
  cyl(brass, -3.9, y + 0.015, -9.5, 0.16, 0.03, 'y', 16); cyl(brass, -3.9, y + 0.05, -9.5, 0.06, 0.05, 'y', 12);
  cyl(brass, -3.9, y + 0.78, -9.5, 0.013, 1.46); cyl(brass, -3.9, y + 1.52, -9.5, 0.03, 0.06);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.3, 20, 1, true), M.shade6B); shade.position.set(-3.9, y + 1.62, -9.5); scene.add(shade);
  WORLD.bulb6B = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), M.lampOn); WORLD.bulb6B.position.set(-3.9, y + 1.56, -9.5); scene.add(WORLD.bulb6B);
  collider(-4.1, -3.7, y, y + 1.8, -9.7, -9.3, { los: false });
  WORLD.lamp6B = addLight(-3.9, y + 1.6, -9.0, 0xffc477, 6, { i: 1.3, band: [y - 0.1, y + 3], group: 'apt' });
  WORLD.table6B = new V3(-1.6, ty, -7.0);
  // dinero
  box(M.white, -1.95, -1.75, ty, ty + 0.01, -7.25, -7.12, { faces: '+y' });
  WORLD.note6B = null;
  interact(new V3(-1.6, ty + 0.1, -7.0), 1.6, () => GAME.table6BText(), () => GAME.useTable6B());
  roomNodes(FN[f].c[-1.5], -1.5, -4.1, -5.0, -7.9, y, f, d);
}

function buildApt2A(FN) {
  const f = 2, y = f * H, x0 = -11.925, x1 = -5.075, z0 = -9.925, z1 = -4.15;
  room(x0, x1, z0, z1, y, { wall: M.wallpaper2, corridor: 's', holes: { s: [{ a: -8.975, b: -8.025, top: 2.1 }] } });
  const d = ROOMDOORS['2A'];
  const ty = table(-8.5, -7.3, y, 3.2, 0.9);
  for (const x of [-9.7, -8.5, -7.3]) { chair(x, -8.1, y, '-z'); chair(x, -6.5, y, '+z'); }
  // tarta con velas
  box(M.cake, -8.75, -8.25, ty, ty + 0.16, -7.5, -7.1);
  WORLD.candles = [];
  for (let i = 0; i < 5; i++) {
    const cx = -8.68 + i * 0.09; box(M.white, cx - 0.008, cx + 0.008, ty + 0.16, ty + 0.24, -7.31, -7.29);
    const fl = boxMesh(M.flame, -0.012, 0.012, 0, 0.035, -0.012, 0.012); fl.position.set(cx, ty + 0.24, -7.3); fl.visible = false; scene.add(fl); WORLD.candles.push(fl);
  }
  WORLD.candleLight = addLight(-8.5, ty + 0.45, -7.3, 0xff9a40, 4.2, { i: 1.1, band: [y - 0.1, y + 3], group: 'candle', on: false, flick: 0.25 });
  // platos
  for (const x of [-9.7, -8.5, -7.3]) for (const z of [-7.62, -6.98]) box(M.white, x - 0.12, x + 0.12, ty, ty + 0.012, z - 0.12, z + 0.12);
  // pancarta y guirnalda
  box(M.bannerM, -10.0, -7.0, y + 2.05, y + 2.4, -9.91, -9.9, { faces: '+z', fit: [0, 0, 1, 1] });
  box(M.party, -11.9, -5.1, y + 2.5, y + 2.62, -7.0, -6.99, { faces: '+z-z' });
  box(M.party, -11.9, -5.1, y + 2.45, y + 2.57, -8.6, -8.59, { faces: '+z-z' });
  // tocadiscos
  solid(M.woodPlain, -11.9, -11.35, y, y + 0.8, -9.2, -8.2);
  box(M.recordM, -11.85, -11.4, y + 0.8, y + 0.82, -8.95, -8.45, { faces: '+y', fit: [0, 0, 1, 1] });
  wardrobe(-5.45, -9.3, y, '-x');
  noteObj('2A', -9.9, ty, -7.2, `<p>Querida Ana:</p><p>¡Feliz cumpleaños! Ya eres mayor, 9 años. Esta noche no tengas miedo si oyes a alguien cantar en la escalera. Es la señora Rosario, que hace la ronda.</p><p>No le abras. Mamá.</p>`);
  roomNodes(FN[f].c[-8.5], -8.5, -4.1, -5.0, -8.8, y, f, d);
}

function buildApt4D(FN) {
  const f = 4, y = f * H, x0 = -4.925, x1 = 3.85, z0 = -1.85, z1 = 3.925;
  room(x0, x1, z0, z1, y, { wall: M.wallpaper, corridor: 'ne', holes: { n: [{ a: -1.975, b: -1.025, top: 2.1 }] } });
  const d = ROOMDOORS['4D'];
  bed(2.1, 3.6, 2.0, 3.9, y);
  mesita(1.55, 2.02, 3.42, 3.9, y);
  // espejos tapados con sábanas (pared oeste)
  for (const z of [-1.0, 0.6, 2.2]) { box(M.sheet, -4.92, -4.8, y + 0.5, y + 2.1, z - 0.45, z + 0.45); box(M.sheet, -4.82, -4.74, y + 0.3, y + 0.5, z - 0.5, z + 0.4); }
  // espejo destapado con cómoda (pared sur)
  solid(M.woodPlain, -1.9, -0.3, y, y + 0.85, 3.4, 3.92);
  box(M.mirror, -1.6, -0.6, y + 1.05, y + 2.0, 3.9, 3.92, { faces: '-z' });
  box(M.woodPlain, -1.66, -0.54, y + 1.0, y + 2.06, 3.91, 3.925, { faces: '-z' });
  const mf = boxMesh(M.faceMirror, -0.5, 0.5, -0.475, 0.475, -0.001, 0.001, { faces: '-z', fit: [1, 0, 0, 1] });
  mf.position.set(-1.1, y + 1.525, 3.888); mf.visible = false; scene.add(mf);
  WORLD.mirrorFace = mf; WORLD.mirrorPos = new V3(-1.1, y + 1.5, 3.9);
  addBattery(1.78, y + 0.56, 3.62);
  wardrobe(-4.45, 3.4, y, '+x');
  noteObj('4D', -1.5, y + 0.85, 3.62, `<p>Nos vamos al pueblo esta misma noche. Que piensen que no hemos pagado la derrama.</p><p>Rosario quiere que el día 13 bajemos todos al sótano, «a la reunión de la comunidad». Lo mismo dijo antes de lo de Lucía, la niña del sexto. Pilar sigue preguntando por ella y todos miran al suelo.</p><p>Si alguien encuentra esto: Lucía no se fue a estudiar a Salamanca.</p>`);
  roomNodes(FN[f].c[-1.5], -1.5, -1.9, -0.8, 2.0, y, f, d);
}

function buildApt5C(FN) {
  const f = 5, y = f * H, x0 = -11.925, x1 = -5.075, z0 = -1.85, z1 = 3.925;
  room(x0, x1, z0, z1, y, { wall: M.wallpaper2, corridor: 'n', holes: { n: [{ a: -8.975, b: -8.025, top: 2.1 }] } });
  const d = ROOMDOORS['5C'];
  // tele encendida con nieve
  aparador(-9.2, -7.8, 3.3, 3.92, y, 0.55, '+z');
  const tv = crtTV(-8.5, y + 0.55, 3.33, '-z', 0.9);
  const sw = tv.w * (tv.scrU[1] - tv.scrU[0]), sh = tv.h * (tv.scrV[1] - tv.scrV[0]);
  const scr = boxMesh(M.tv, -sw / 2, sw / 2, -sh / 2, sh / 2, 0, 0.01, { faces: '-z', fit: [1, 0, 0, 1] });
  scr.position.set(-8.5 + tv.w / 2 - tv.w * (tv.scrU[0] + tv.scrU[1]) / 2, y + 0.55 + tv.h * (tv.scrV[0] + tv.scrV[1]) / 2, 3.33 - 0.012); scene.add(scr);
  WORLD.tvLight = addLight(-8.5, y + 1.0, 2.6, 0x9fb8ff, 5.5, { i: 1.0, band: [y - 0.1, y + 3], group: 'tv', on: false, flick: 0.6 });
  WORLD.tvScreen = scr; WORLD.tvPos = new V3(-8.5, y + 0.95, 3.3);
  // sillón con manta mirando a la tele
  const ach = sofa(-9.05, -7.95, 0.9, 1.8, y, '-z', { pillow: false });
  ach.put(M.sheet, 0.15, ach.L - 0.15, 0.45, 0.5, 0.2, ach.D + 0.04, [0.04, 0, 0.02]);       // manta
  ach.put(M.sheet, 0.15, ach.L - 0.15, 0.1, 0.5, ach.D + 0.02, ach.D + 0.05, [0.06, 0, 0]);
  wardrobe(-11.5, 0.2, y, '+x');
  solid(M.woodPlain, -6.0, -5.1, y, y + 1.9, 2.6, 3.9);
  noteObj('5C', -5.6, y + 1.9, 3.2, `<p>Nos vamos a casa de la abuela hasta que pase lo del día 13. Papá ha dejado la tele portátil de pilas encendida, para que desde la escalera parezca que seguimos en casa.</p><p>Rosario tiene llave de casa. Que no toque la caja de caudales de papá: la combinación solo la sabe él, apuntada «en la tele, donde nunca se me olvide».</p><p>Por la noche Rosario sube las escaleras tarareando una copla. Se para delante de cada puerta y apunta quién está en casa.</p>`);
  roomNodes(FN[f].c[-8.5], -8.5, -1.9, -0.8, 1.9, y, f, d);
}

/* ---------- actualización por fotograma ---------- */
let tvT = 0;
function updateWorld(dt, t) {
  if (WORLD.power === 'pre' && WORLD.stairTimer > 0) {
    WORLD.stairTimer -= dt;
    if (WORLD.stairTimer <= 0) { SFX.click(new V3(3.5, camera.position.y, -2), 0.3); }
  }
  const sOn = stairLightsOn();
  M.stairLamp.uniforms.emissive.value.setScalar(sOn ? 1 : 0); M.stairLamp.uniforms.color.value.setScalar(sOn ? 1 : 0.35);
  M.emerg.uniforms.emissive.value.setRGB(0.23, WORLD.power === 'off' ? 0.55 : 0.2, 0.28);
  updateDoors(dt);
  updateExtras(dt, t);
  // tele con nieve
  if (WORLD.tvScreen && WORLD.tvOn) {
    tvT += dt; if (tvT > 0.05) {
      tvT = 0; const c = T.tvs.userData.ctx, w = 64, h = 48, id = c.getImageData(0, 0, w, h), dd = id.data;
      for (let i = 0; i < w * h; i++) { const v = Math.random() * 200 * (0.6 + 0.4 * Math.sin(i / w * 0.7 + t * 9)); dd[i * 4] = v * 0.85; dd[i * 4 + 1] = v * 0.9; dd[i * 4 + 2] = v; dd[i * 4 + 3] = 255; }
      c.putImageData(id, 0, 0); T.tvs.needsUpdate = true;
    }
  }
  for (const fl of WORLD.candles) { fl.scale.y = 0.8 + Math.random() * 0.5; }
}
function updateLights(t, camPos) {
  for (const L of LIGHTS) {
    let on = L.on;
    if (L.group === 'stair') on = stairLightsOn();
    else if (L.group === 'emerg') on = WORLD.power === 'off';
    else if (L.group === 'apt') on = WORLD.power === 'pre';
    let k = on ? 1 : 0;
    if (on && L.flick) {
      const n = Math.sin(t * 13 + L.phase) * Math.sin(t * 7.3 + L.phase * 2);
      k *= 1 - L.flick * (0.5 + 0.5 * n);
      if (L.group === 'emerg' && Math.sin(t * 0.7 + L.phase) > 0.93) k *= Math.random() > 0.5 ? 0.1 : 1;
      if (L.group === 'tv') k *= 0.6 + Math.random() * 0.5;
    }
    L.cur = k * L.i;
  }
  // las 8 más relevantes para la cámara
  const act = LIGHTS.filter(L => L.cur > 0.01).map(L => ({ L, d: L.pos.distanceToSquared(camPos) / (L.range * L.range) * (L.pri || 1) })).sort((a, b) => a.d - b.d).slice(0, NL);
  for (let i = 0; i < NL; i++) {
    const a = act[i];
    if (a) { U.lPos.value[i].copy(a.L.pos); U.lCol.value[i].copy(a.L.col).multiplyScalar(a.L.cur); U.lRange.value[i] = a.L.range; U.lBand.value[i].set(a.L.band[0], a.L.band[1]); }
    else { U.lCol.value[i].setRGB(0, 0, 0); U.lRange.value[i] = 0.01; }
  }
}

/* ---------- rutas ---------- */
function nearestNode(p, needLos = true) {
  let best = null, bd = 1e9;
  for (const n of NODES) {
    const dy = Math.abs(n.p.y - p.y); if (dy > 2.4) continue;
    const d = Math.hypot(n.p.x - p.x, n.p.z - p.z) + dy * 3;
    if (d < bd) {
      if (needLos) { const a = new V3(p.x, p.y + 1.0, p.z), b = new V3(n.p.x, n.p.y + 1.0, n.p.z); if (segBlocked(a, b)) continue; }
      bd = d; best = n;
    }
  }
  if (!best && needLos) return nearestNode(p, false);
  return best;
}
function findPath(fromId, toId, ignoreBlock) {
  const dist = new Float64Array(NODES.length).fill(Infinity), prev = new Int32Array(NODES.length).fill(-1), done = new Uint8Array(NODES.length);
  dist[fromId] = 0;
  for (let k = 0; k < NODES.length; k++) {
    let u = -1, bd = Infinity;
    for (let i = 0; i < NODES.length; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; }
    if (u < 0 || u === toId) break;
    done[u] = 1;
    for (const e of NODES[u].n) { if (!ignoreBlock && e.door && e.door.locked && e.door.aiBlock) continue; const nd = bd + NODES[u].p.distanceTo(NODES[e.to].p); if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; } }
  }
  if (prev[toId] < 0 && fromId !== toId) return null;
  const path = []; for (let v = toId; v >= 0 && v !== fromId; v = prev[v]) path.unshift(v);
  return path;
}
function edgeDoor(a, b) { const e = NODES[a].n.find(e => e.to === b); return e ? e.door : null; }
