/* =====================================================================
   BLOQUE 13 — zonas nuevas y puzles: sótano con trasteros, casa de
   Rosario (Bajo B), baúl del 2ºA, caja de caudales y canales del 5ºC,
   cajón y espejo del 4ºD, ascensor, azotea y el tejado de al lado.
   ===================================================================== */
const XW = { sheets: [], cabs: {} };
const ITEMS = { sotano: false, casa: false, llave4D: false };

/* ---------------- texturas pintadas a mano ---------------- */
function brickTex() {
  return makeTex(128, 64, (g, w, h) => {
    const r = mulberry32(31);
    g.fillStyle = '#5e564c'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? 16 : 0;
      for (let x = -32; x < w; x += 32) {
        const c = 104 + (r() * 34 | 0);
        g.fillStyle = `rgb(${c},${c * 0.5 | 0},${c * 0.37 | 0})`; g.fillRect(x + off + 1, row * 8 + 1, 30, 6);
        g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + off + 1, row * 8 + 6, 30, 1);
      }
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,190,170'},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let i = 0; i < 5; i++) { const x = r() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(40,50,40,0)'); gr.addColorStop(1, 'rgba(30,40,30,.35)'); g.fillStyle = gr; g.fillRect(x, h * 0.4, 6 + r() * 10, h); }   // humedad
  });
}
function damp(seed, base) {   // hormigón con manchas de humedad
  return makeTex(64, 64, (g, w, h) => {
    const r = mulberry32(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '160,150,135'},${r() * 0.14})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(20,24,18,.16)'; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 12, 0, 6.3); g.fill(); }
  });
}
function slatDoorTex(label, seed, tint = [96, 70, 44], flip = false) {
  return makeTex(64, 128, (g, w, h) => {
    const r = mulberry32(seed);
    if (flip) { g.translate(w, 0); g.scale(-1, 1); }
    g.fillStyle = '#100c08'; g.fillRect(0, 0, w, h);
    for (let x = 1; x < w; x += 8) {
      const k = 0.8 + r() * 0.4; g.fillStyle = `rgb(${tint[0] * k | 0},${tint[1] * k | 0},${tint[2] * k | 0})`; g.fillRect(x, 2, 6, h - 4);
      for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(30,20,10,${r() * 0.3})`; g.fillRect(x + r() * 6, r() * h, 1, 4 + r() * 10); }
    }
    g.fillStyle = `rgb(${tint[0] * 0.7 | 0},${tint[1] * 0.7 | 0},${tint[2] * 0.7 | 0})`; g.fillRect(0, 20, w, 6); g.fillRect(0, 100, w, 6);   // travesaños
    g.fillStyle = '#e6dcc0'; g.fillRect(14, 34, 36, 14); g.fillStyle = '#2a1c10'; g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillText(label, 32, 45);
    g.fillStyle = '#8a8a80'; g.fillRect(48, 62, 6, 4); g.fillRect(49, 66, 4, 7);    // cerrojo y candado
  }, false);
}
function signText(lines, w, h, bg, fg, font) {
  return makeTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = fg; g.font = font || 'bold 12px monospace'; g.textAlign = 'center';
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 14 + 4));
  }, false);
}
// calendario de la habitación de Ana: noviembre de 1998, el viernes 13 marcado
function calAnaTex() {
  return makeTex(128, 160, (g, w, h) => {
    g.fillStyle = '#f0ead8'; g.fillRect(0, 0, w, h);
    // dibujo de Ana con ceras
    g.fillStyle = '#7fb0e0'; g.fillRect(4, 4, w - 8, 52); g.fillStyle = '#f6d04a'; g.beginPath(); g.arc(108, 16, 8, 0, 6.3); g.fill();
    g.fillStyle = '#5aa04a'; g.fillRect(4, 46, w - 8, 10);
    g.fillStyle = '#d04a3a'; g.fillRect(20, 26, 30, 22); g.beginPath(); g.moveTo(16, 27); g.lineTo(35, 12); g.lineTo(54, 27); g.fill();
    g.strokeStyle = '#222'; g.lineWidth = 1.5; for (const [x, t] of [[70, 1], [84, 0.8]]) { g.beginPath(); g.arc(x, 30, 4 * t, 0, 6.3); g.moveTo(x, 34); g.lineTo(x, 44 * t + 4); g.moveTo(x - 5, 38); g.lineTo(x + 5, 38); g.stroke(); }
    g.fillStyle = '#222'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('NOVIEMBRE 1998', w / 2, 70);
    const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D']; g.font = 'bold 9px sans-serif';
    days.forEach((d, i) => { g.fillStyle = i === 6 ? '#b02020' : '#444'; g.fillText(d, 12 + i * 17, 82); });
    g.font = '9px sans-serif';
    for (let d = 1; d <= 30; d++) {
      const idx = d + 5, col = idx % 7, row = Math.floor(idx / 7), x = 12 + col * 17, y = 94 + row * 12;
      g.fillStyle = col === 6 ? '#b02020' : '#333'; g.fillText(String(d), x, y);
      if (d === 13) { g.strokeStyle = '#d01818'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - 3, 8, 6, 0, 0, 6.3); g.stroke(); g.fillStyle = '#d01818'; g.font = 'bold 8px sans-serif'; g.fillText('ANA', x + 2, y + 8); g.font = '9px sans-serif'; }
    }
  }, false);
}
// calendario de Rosario: octubre, tachado hasta el 15
function calRosTex() {
  return makeTex(128, 160, (g, w, h) => {
    g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6a2a24'; g.fillRect(4, 4, w - 8, 50); g.fillStyle = '#e8c070'; g.font = 'bold 10px serif'; g.textAlign = 'center'; g.fillText('CAJA DE AHORROS', w / 2, 24); g.fillText('DE MADRID', w / 2, 38);
    g.fillStyle = '#222'; g.font = 'bold 11px sans-serif'; g.fillText('OCTUBRE 1998', w / 2, 70);
    g.font = '9px sans-serif';
    for (let d = 1; d <= 31; d++) {
      const idx = d + 2, col = idx % 7, row = Math.floor(idx / 7), x = 12 + col * 17, y = 88 + row * 13;
      g.fillStyle = '#333'; g.fillText(String(d), x, y);
      if (d <= 15) { g.strokeStyle = '#1a1a1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 6, y - 8); g.lineTo(x + 6, y + 2); g.moveTo(x + 6, y - 8); g.lineTo(x - 6, y + 2); g.stroke(); }
    }
  }, false);
}
// carta de ajuste del 5ºC con la combinación en el recuadro de la hora
function cardTex() {
  return makeTex(128, 96, (g, w, h) => {
    g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d8d8d8'; g.lineWidth = 1; for (let x = 0; x < w; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(64, 46, 38, 0, 6.3); g.fill();
    const bars = ['#e8e8e8', '#e8e030', '#30d8d8', '#30d030', '#d030d0', '#d83030', '#3030d8'];
    g.save(); g.beginPath(); g.arc(64, 46, 36, 0, 6.3); g.clip(); bars.forEach((c, i) => { g.fillStyle = c; g.fillRect(28 + i * 10.3, 14, 10.3, 34); }); g.fillStyle = '#111'; g.fillRect(26, 48, 76, 6);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect(28 + i * 9, 54, 9, 10); } g.restore();
    g.fillStyle = '#f0f0f0'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('TVE 1', 64, 10);
    g.fillStyle = '#fff'; g.fillRect(36, 70, 56, 20); g.fillStyle = '#000'; g.font = 'bold 16px monospace'; g.fillText('4719', 64, 86);
  }, false);
}
function tvMsgTex() {
  return makeTex(128, 96, (g, w, h) => {
    g.fillStyle = '#020202'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8e8e8'; g.font = 'bold 12px monospace'; g.textAlign = 'center';
    g.fillText('¿POR QUÉ', 64, 42); g.fillText('NO PAGAS?', 64, 60);
  }, false);
}
function chestTex() {
  return makeTex(64, 64, (g, w, h) => {
    const r = mulberry32(9); g.fillStyle = '#d88aa8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { g.fillStyle = ['#f6e05a', '#7ac0e8', '#ffffff'][i % 3]; const x = r() * w, y = r() * h; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, rr = k % 2 ? 2 : 5; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
    g.fillStyle = '#5a2a5a'; g.font = 'bold 14px sans-serif'; g.textAlign = 'center'; g.fillText('ANA', 32, 38);
  });
}
function cashTex() {
  return makeTex(32, 32, (g, w, h) => {
    g.fillStyle = '#3a5a44'; g.fillRect(0, 0, w, h); g.fillStyle = '#26402e'; g.fillRect(0, 0, w, 3);
    g.fillStyle = '#c8b070'; g.fillRect(9, 10, 14, 10); g.fillStyle = '#222'; for (let i = 0; i < 4; i++) g.fillRect(10 + i * 3.4, 13, 2, 4);
  });
}
// tablero de llaves de la portería (queda la del sótano hasta que la coges)
function keysTex2(withSotano) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d'); const r = mulberry32(44);
  g.fillStyle = '#4a2f1a'; g.fillRect(0, 0, 256, 112); g.fillStyle = '#5e3c22'; g.fillRect(6, 6, 244, 100);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(30,15,5,${r() * 0.2})`; g.fillRect(r() * 256, r() * 112, 30, 1); }
  const flats = ['1A', '1B', '2A', '2B', '3A', '3B', '3C', '4A', '4D', '5A', '5C', 'SÓT'];
  g.font = 'bold 9px monospace'; g.textAlign = 'center';
  flats.forEach((f, i) => {
    const x = 24 + (i % 6) * 40, y = 18 + Math.floor(i / 6) * 48;
    g.fillStyle = '#c9b48a'; g.fillRect(x - 1, y - 2, 3, 6);
    const has = f === 'SÓT' ? withSotano : (f === '1B' || f === '3A');
    if (!has) return;
    g.strokeStyle = '#b9a46a'; g.lineWidth = 2; g.beginPath(); g.arc(x, y + 8, 4, 0, Math.PI * 2); g.stroke();
    g.fillStyle = f === 'SÓT' ? '#8a8a7a' : '#a89058'; g.fillRect(x - 1, y + 12, 3, f === 'SÓT' ? 20 : 14); g.fillRect(x + 1, y + 20, 4, 2); g.fillRect(x + 1, y + 24, 3, 2);
    g.fillStyle = '#e6dcc0'; g.fillRect(x + 5, y + 8, f === 'SÓT' ? 20 : 14, 10); g.fillStyle = '#2a1c10'; g.fillText(f, x + (f === 'SÓT' ? 15 : 12), y + 16);
  });
  return new THREE.CanvasTexture(c);
}

/* ---------------- materiales nuevos ---------------- */
function buildExtraMaterials() {
  // texturas del sótano al nivel de las de arriba (las mismas fotos, envejecidas)
  M.brick = ps1Mat(T.brickph || brickTex(), { tile: T.brickph ? 0.55 : 1.0 });
  M.bsWall = ps1Mat(T.bswall || damp(5, '#77736a'), { tile: T.bswall ? 0.75 : 1.4 });
  M.bsFloor = ps1Mat(T.bsfloor || damp(6, '#4e4b46'), { tile: T.bsfloor ? 0.9 : 1.2 });
  M.bsCeil = ps1Mat(T.bsceil || damp(7, '#6a675f'), { tile: T.bsceil ? 1.6 : 1.5 });
  M.rust = ps1Mat(T.rust || T.metal, { tile: 0.9 });
  M.gauge = ps1Mat(T.white, { color: 0xe8e0c8 });
  M.roofTile = ps1Mat(T.terrazo, { tile: 0.9, color: 0x9a6a50 });      // baldosín catalán
  M.roofWall = ps1Mat(damp(8, '#8a857a'), { tile: 1.2 });
  M.tank = ps1Mat(damp(9, '#9a9a94'), { tile: 0.8 });
  M.sheetDS = ps1Mat(T.sheet, { tile: 0.8, color: 0xe8e6de, side: THREE.DoubleSide });
  M.sheetDS2 = ps1Mat(T.sheet, { tile: 0.8, color: 0xc8d4dc, side: THREE.DoubleSide });
  M.wallRos = ps1Mat(T.wallpaper2, { tile: 1.0, color: 0xb8a890 });
  M.faldas = ps1Mat(T.sheet, { tile: 0.4, color: 0x6a2a2a });
  M.calAna = fitMat(calAnaTex());
  M.calRos = fitMat(calRosTex());
  M.chest = ps1Mat(chestTex(), { tile: 0.6 });
  M.cash = ps1Mat(cashTex(), { tile: 0.25 });
  M.tvCard = ps1Mat(cardTex(), { emissive: 0xffffff });
  M.tvMsg = ps1Mat(tvMsgTex(), { emissive: 0xffffff });
  M.tvFace = ps1Mat(T.mirrorface || T.faceOpen || T.face, { emissive: 0xdddddd });
  M.elevWall = ps1Mat(T.metal, { tile: 0.5, color: 0xb4ab98 });
  M.elevWood = ps1Mat(T.woodPlain, { tile: 0.7, color: 0x9a7a58 });
  M.elevLight = ps1Mat(T.white, { color: 0xfff6e0, emissive: 0x000000 });
  M.radioDial = ps1Mat(T.white, { color: 0xd8b060, emissive: 0x000000 });
  M.pilot = ps1Mat(T.white, { color: 0xff7a20, emissive: 0xff8a30 });
  M.warm = ps1Mat(T.white, { color: 0xffd090, emissive: 0xffc070 });
  M.blackCloth = ps1Mat(T.sheet, { tile: 0.5, color: 0x1a1816 });
  M.signSot = fitMat(signText(['SÓTANO', 'TRASTEROS'], 96, 48, '#e8e0c8', '#2a2018'), { emissive: 0x111111 });
  M.signRos = fitMat(signText(['PORTERÍA', 'VIVIENDA'], 96, 48, '#e8e0c8', '#2a2018'), { emissive: 0x111111 });
  M.signCal = fitMat(signText(['CALDERAS'], 96, 32, '#c8a020', '#1a1408'), { emissive: 0x111111 });
  if (M.keyBoard && M.keyBoard.uniforms) M.keyBoard.uniforms.map.value = keysTex2(true);
}

/* ---------------- utilidades ---------------- */
function lockedDoor(d, opts) {
  // puerta que se abre con un objeto (y que la portera no abre mientras siga cerrada)
  d.locked = true; d.aiBlock = true; d.lockedText = opts.text;
  d.onTry = (dd) => {
    if (!dd.locked) return false;
    if (opts.has()) { dd.locked = false; SFX.keys(dd.pos.clone(), 0.5); if (opts.onOpen) opts.onOpen(dd); sub(opts.okText, 2.6); return false; }
    return false;
  };
}

/* ---------------- sótano ---------------- */
function buildBasement(FN) {
  const y = -H, yc = -0.25, X0 = -11.925, X1 = 3.85, Z0 = -9.925, Z1 = 3.925;
  const SX0 = -9.3, SX1 = -7.7, SZ0 = -8.4, SZtop = -4.45;     // escalera
  box(M.bsFloor, X0, X1, y - 0.2, y, Z0, Z1, { faces: '+y' }); floorRect(X0, X1, Z0, Z1, y, 'stone');
  // techo (menos el hueco de la escalera)
  const ceil = (a, b, c, d) => { box(M.bsCeil, a, b, yc, yc + 0.02, c, d, { faces: '-y' }); collider(a, b, yc, yc + 0.02, c, d, { move: false }); };
  ceil(X0, X1, Z0, SZ0); ceil(X0, SX0, SZ0, Z1); ceil(SX1, X1, SZ0, Z1); ceil(SX0, SX1, -4.15, Z1);
  // muros perimetrales
  const pw = (run, c, a, b, f) => wall(run, c, a, b, y, [], M.bsWall, { faces: f, h: 2.75 });
  pw('x', Z0 - 0.075, X0 - 0.15, X1 + 0.15, '+z'); pw('x', Z1 + 0.075, X0 - 0.15, X1 + 0.15, '-z');
  pw('z', X0 - 0.075, Z0, Z1, '+x'); pw('z', X1 + 0.075, Z0, Z1, '-x');
  // ---- escalera de bajada (desde el Bajo A) ----
  wall('z', -9.375, SZ0, -4.15, y, [], M.bsWall, { h: 6.0 });
  wall('z', -7.625, SZ0, -4.15, y, [], M.bsWall, { h: 6.0 });
  box(M.terrazo, SX0, SX1, -0.22, 0, SZtop, -3.98, { faces: '+y' }); floorRect(SX0, SX1, SZtop, -4.12, 0, 'stone');
  box(M.step, SX0, SX1, -0.4, -0.004, SZtop, -4.0, { faces: '-z-y' });   // frente del rellano (si no, se ve el hueco por debajo)
  const n = 16;
  for (let i = 0; i < n; i++) {
    const za = SZtop - (SZtop - SZ0) * i / n, zb = SZtop - (SZtop - SZ0) * (i + 1) / n, top = -3 * (i + 1) / n;
    box(M.step, SX0, SX1, top - 0.35, top, zb, za);
  }
  floorRamp(SX0, SX1, SZ0, SZtop, 'z', SZtop, 0, SZ0, y, 'stairs');
  box(M.ceiling, SX0, SX1, 2.97, 3.0, SZ0, -4.15, { faces: '-y' });
  box(M.bsWall, SX0, SX1, yc, 3.0, SZ0 - 0.05, SZ0, { faces: '+z' }); collider(SX0, SX1, yc, 3.0, SZ0 - 0.05, SZ0, { move: false });
  for (let i = 0; i < n; i++) { const za = SZtop - (SZtop - SZ0) * i / n, zb = SZtop - (SZtop - SZ0) * (i + 1) / n, t = -3 * (i + 1) / n; box(M.handrail, -9.3, -9.24, t + 0.86, t + 0.92, zb, za, { faces: '+x+y-y' }); }
  // luz de emergencia al pie de la escalera y bombilla pelada (fundida)
  box(M.emerg, -8.75, -8.25, y + 2.35, y + 2.45, Z0 + 0.0, Z0 + 0.06);
  addLight(-8.5, y + 2.3, -9.5, 0x6fe08a, 4.8, { i: 0.6, band: [y - 0.1, yc], group: 'emerg', flick: 0.35 });
  // ---- bloque central de trasteros ----
  const BX0 = -10.3, BX1 = -0.6, BZ0 = SZ0, BZ1 = 2.3, BZM = -3.05;
  const dn = { N2: -6.375, N3: -4.05, N4: -1.75 }, ds = { S1: -9.075, S2: -6.625, S3: -4.175, S4: -1.775 };
  const hole = (c) => ({ a: c - 0.475, b: c + 0.475, top: 2.1 });
  wall('x', BZ0 - 0.075, BX0, BX1, y, [{ a: SX0, b: SX1, top: 2.75 }, hole(dn.N2), hole(dn.N3), hole(dn.N4)], M.brick, { h: 2.75 });
  wall('x', BZ1 + 0.075, BX0, BX1, y, [hole(ds.S1), hole(ds.S2), hole(ds.S3), hole(ds.S4)], M.brick, { h: 2.75 });
  wall('z', BX0 - 0.075, BZ0, BZ1 + 0.15, y, [], M.brick, { h: 2.75 });
  wall('z', BX1 + 0.075, BZ0, BZ1 + 0.15, y, [], M.brick, { h: 2.75 });
  wall('x', BZM, BX0, BX1, y, [], M.brick, { h: 2.75 });
  wall('z', -7.625, -4.15, BZM, y, [], M.brick, { h: 2.75 });
  for (const x of [-5.2, -2.9]) wall('z', x, BZ0, BZM, y, [], M.brick, { h: 2.75 });
  wall('z', -7.85, BZM, BZ1, y, [], M.brick, { h: 2.75 });
  // tabique de listones (trasteros de madera): desde el trastero del 6ºB se ve la sala de la comunidad
  for (let z = BZM + 0.03; z < BZ1 - 0.05; z += 0.19) box(M.woodDark || M.door, -5.45, -5.35, y, y + 2.75, z, z + 0.08);
  box(M.woodDark || M.door, -5.47, -5.33, y + 2.6, y + 2.75, BZM, BZ1); box(M.woodDark || M.door, -5.47, -5.33, y, y + 0.12, BZM, BZ1);
  collider(-5.47, -5.33, y, y + 2.75, BZM, BZ1);   // tapa la vista a Rosario (si no, intentaría atravesarlo)
  // suelos de los trasteros abiertos y nodos
  const cn = {};
  const corr = (x, z, tag) => node(x, y, z, -1, tag || 'c');
  // pasillos (anillo)
  const nB = corr(-8.5, -9.15);
  const top = node(-8.5, 0, -4.3, 0, 'c'); link(FN[0].c[-8.5], top, ROOMDOORS['0A']); link(top, nB);
  const N = [corr(-11.1, -9.15), nB, corr(-6.375, -9.15), corr(-4.05, -9.15), corr(-1.75, -9.15), corr(0.2, -9.15)];
  link(N[0], N[1]); link(N[1], N[2]); link(N[2], N[3]); link(N[3], N[4]); link(N[4], N[5]);
  const W = [N[0], corr(-11.1, -5.0), corr(-11.1, -0.5), corr(-11.1, 3.1)]; link(W[0], W[1]); link(W[1], W[2]); link(W[2], W[3]);
  const Sx = [W[3], corr(-9.075, 3.1), corr(-6.625, 3.1), corr(-4.175, 3.1), corr(-1.775, 3.1), corr(0.2, 3.1)];
  for (let i = 0; i < Sx.length - 1; i++) link(Sx[i], Sx[i + 1]);
  const E = [N[5], corr(0.2, -5.0), corr(0.2, -1.0), Sx[5]]; link(E[0], E[1]); link(E[1], E[2]); link(E[2], E[3]);
  XW.bsZone = [top, ...N, ...W.slice(1), ...Sx.slice(1), E[1], E[2]];
  // ---- puertas de los trasteros ----
  const cellLines = ['Candado. Huele a humedad.', 'Cerrado con candado y una cadena.', 'Candado. Detrás se oye gotear algo.', 'Un candado oxidado. No cede.', 'Candado. Alguien ha escrito con tiza: «NO».'];
  const cells = [['N2', 'x', BZ0 - 0.075, dn.N2, '1ºA', true, -1], ['N3', 'x', BZ0 - 0.075, dn.N3, '3ºC', false, -1], ['N4', 'x', BZ0 - 0.075, dn.N4, '2ºB', true, -1],
    ['S1', 'x', BZ1 + 0.075, ds.S1, 'PORTERÍA', false, 1], ['S2', 'x', BZ1 + 0.075, ds.S2, '6ºB', true, 1], ['S3', 'x', BZ1 + 0.075, ds.S3, 'COMUNIDAD', false, 1], ['S4', 'x', BZ1 + 0.075, ds.S4, 'COMUNIDAD', true, 1]];
  XW.cellDoors = {};
  cells.forEach(([id, run, c, center, label, locked, dir], i) => {
    const mat = ps1Mat(slatDoorTex(label, 100 + i, id === 'S1' ? [70, 52, 40] : [96, 70, 44], dir < 0));
    const d = makeDoor(run, c, center, y, { mat, locked, openDir: dir, lockedText: cellLines[i % cellLines.length], label });
    XW.cellDoors[id] = d;
  });
  XW.cellDoors.S3.ajar();
  // nodos de los trasteros abiertos
  const n3 = node(-4.05, y, -6.2, -1, 'room'); link(N[3], n3, XW.cellDoors.N3);
  const s1 = node(-9.075, y, 0.6, -1, 'room'); link(Sx[1], s1, XW.cellDoors.S1);
  const s3 = node(-4.175, y, 1.2, -1, 'room'); link(Sx[3], s3, XW.cellDoors.S3); XW.s3Node = s3;
  const s3b = node(-1.6, y, -0.5, -1, 'room'); link(s3, s3b); XW.s3bNode = s3b;
  const s2 = node(-6.625, y, 0.6, -1, 'room'); link(Sx[2], s2, XW.cellDoors.S2); XW.s2Node = s2;
  XW.bsZone.push(n3, s1, s3, s3b, s2);
  // ---- trastero 3ºC (abierto): trastos y un armario viejo para esconderse ----
  wardrobe(-4.05, -3.5, y, '-z');
  for (const [x0, x1, a, b, z0, z1] of [[-5.1, -4.5, 0, 0.5, -8.3, -7.6], [-5.05, -4.6, 0.5, 0.85, -8.2, -7.7], [-3.6, -3.0, 0, 0.6, -6.0, -5.2], [-3.55, -3.1, 0.6, 0.9, -5.9, -5.4]]) solid(M.cardboard, x0, x1, y + a, y + b, z0, z1, { fit: [0, 0, 1, 1] });
  cyl(M.dark, -3.3, y + 0.33, -7.5, 0.32, 0.04, 'x', 14); cyl(M.dark, -3.3, y + 0.33, -6.6, 0.32, 0.04, 'x', 14);   // bici vieja
  box(M.metal, -3.31, -3.29, y + 0.33, y + 0.36, -7.5, -6.6); box(M.metal, -3.31, -3.29, y + 0.33, y + 0.85, -6.95, -6.9); box(M.dark, -3.36, -3.24, y + 0.85, y + 0.88, -7.05, -6.8);
  collider(-3.4, -3.2, y, y + 0.9, -7.85, -6.25, { los: false });
  cyl(M.colcha, -4.9, y + 0.12, -5.0, 0.12, 1.4, 'z', 8);   // alfombra enrollada
  // ---- sala de la COMUNIDAD (antes trasteros 5ºA y 4ºA): sillas en círculo, una silla vacía en el centro, velas ----
  buildMeetingRoom(y, BZM, BZ1);
  // ---- trastero del 6ºB (de Pilar): las cajas de Lucía ----
  for (const [x0, x1, hh, z0, z1] of [[-7.7, -7.1, 0.5, -2.95, -2.35], [-7.7, -7.2, 0.4, -2.3, -1.8], [-7.65, -7.2, 0.35, -2.92, -2.4]]) solid(M.cardboard, x0, x1, y + (hh === 0.35 ? 0.5 : 0), y + (hh === 0.35 ? 0.85 : hh), z0, z1, { fit: [0, 0, 1, 1] });
  interact(new V3(-7.3, y + 0.6, -2.3), 1.4, () => 'Mirar las cajas', () => sub('Cajas de cartón. En todas pone lo mismo, a rotulador: «LUCÍA».', 3.2));
  // ---- trastero de la PORTERÍA (S1): estanterías, conservas, maniquí, vela y la llave de su casa ----
  const shelf = (x0, x1, z0, z1) => { for (const [a, b] of [[x0, x0 + 0.04], [x1 - 0.04, x1]]) for (const z of [z0, z1 - 0.04]) box(M.metal, a, b, y, y + 1.9, z, z + 0.04); for (const hh of [0.2, 0.75, 1.3, 1.85]) box(M.metal, x0, x1, y + hh, y + hh + 0.03, z0, z1); collider(x0, x1, y, y + 1.95, z0, z1); };
  shelf(-10.25, -9.8, -2.95, -0.6);
  const jar = ps1Mat(T.white, { color: 0x8a6a3a }), jar2 = ps1Mat(T.white, { color: 0x6a7a3a });
  for (const hh of [0.23, 0.78, 1.33]) for (let i = 0; i < 6; i++) cyl(i % 2 ? jar : jar2, -10.02, y + hh + 0.09, -2.8 + i * 0.38, 0.06, 0.16, 'y', 8);
  solid(M.cardboard, -8.3, -7.95, y, y + 0.45, -2.9, -2.3, { fit: [0, 0, 1, 1] }); solid(M.cardboard, -8.3, -7.95, y, y + 0.7, -2.2, -1.75, { fit: [0, 0, 1, 1] });
  // vela encendida sobre una caja (alguien ha bajado hace poco)
  solid(M.cardboard, -8.3, -7.95, y, y + 0.55, 0.4, 0.9, { fit: [0, 0, 1, 1] });
  box(M.white, -8.15, -8.11, y + 0.55, y + 0.67, 0.63, 0.67);
  const fl = boxMesh(M.flame, -0.012, 0.012, 0, 0.035, -0.012, 0.012); fl.position.set(-8.13, y + 0.67, 0.65); scene.add(fl); XW.candleBs = fl;
  XW.candleBsL = addLight(-8.2, y + 0.9, 0.5, 0xff9a40, 3.4, { i: 1.0, band: [y - 0.1, yc], group: 'misc', flick: 0.3 });
  // maniquí de costura con un vestido negro
  const man = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.75, 8), M.blackCloth); torso.position.y = 1.2; man.add(torso);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.6, 8), M.blackCloth); skirt.position.y = 0.6; man.add(skirt);
  const neckP = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.12, 6), M.woodDark || M.door); neckP.position.y = 1.63; man.add(neckP);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.woodDark || M.door); knob.position.y = 1.73; man.add(knob);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 5), M.dark); pole.position.y = 0.15; man.add(pole);
  man.position.set(-8.4, y, -0.55); man.rotation.y = 0.9;   // a un lado: desde la puerta se ve la llave del fondo scene.add(man); XW.mannequin = man;
  // la llave de su casa, colgada de un clavo en la pared del fondo (norte del trastero): grande, con cinta roja y etiqueta,
  // y un destello de vez en cuando para que se vea con la linterna
  box(M.dark, -9.1, -9.07, y + 1.5, y + 1.53, BZM + 0.075, BZM + 0.1);
  const kz = BZM + 0.11, kx = -9.085, ky = y + 1.5;
  const brass = ps1Mat(T.white, { color: 0xc8a048, emissive: 0x3a2a10 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 5, 10), brass); ring.position.set(kx, ky - 0.03, kz); scene.add(ring);
  const key = boxMesh(brass, -0.022, 0.022, -0.05, 0, -0.006, 0.006); key.position.set(kx, ky - 0.06, kz); scene.add(key);   // cabeza
  const shaft = boxMesh(brass, -0.007, 0.007, -0.12, 0, -0.005, 0.005); shaft.position.set(kx, ky - 0.11, kz); scene.add(shaft);
  const bit = boxMesh(brass, 0, 0.03, -0.035, 0, -0.005, 0.005); bit.position.set(kx + 0.007, ky - 0.195, kz); scene.add(bit);
  const ribbon = boxMesh(ps1Mat(T.white, { color: 0xb01818 }), -0.006, 0.006, -0.1, 0, -0.003, 0.003); ribbon.position.set(kx - 0.04, ky - 0.03, kz + 0.004); ribbon.rotation.z = -0.35; scene.add(ribbon);
  const tag = boxMesh(M.white, -0.035, 0.035, -0.05, 0, -0.003, 0.003); tag.position.set(kx - 0.075, ky - 0.12, kz + 0.006); tag.rotation.z = -0.15; scene.add(tag);
  const gcv = document.createElement('canvas'); gcv.width = gcv.height = 32; const gx = gcv.getContext('2d');
  gx.fillStyle = '#fff'; gx.fillRect(15, 2, 2, 28); gx.fillRect(2, 15, 28, 2); const gg = gx.createRadialGradient(16, 16, 0, 16, 16, 9); gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 32, 32);
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const t = new THREE.CanvasTexture(gcv); t.userData = { ftf: true }; return t; })(), color: 0xffe0a0, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  glint.position.set(kx + 0.01, ky - 0.08, kz + 0.03); glint.scale.setScalar(0.16); scene.add(glint); XW.keyGlint = glint; SHADOW_HIDE.push(glint);   // que no haga sombra con la linterna
  XW.houseKey = [ring, key, shaft, bit, ribbon, tag, glint];
  interact(new V3(-9.085, y + 1.45, BZM + 0.2), 1.5, () => ITEMS.casa ? null : 'Coger la llave', () => GAME.takeHouseKey());
  noteObj('trastero', -8.12, y + 0.45, -2.6, `<p><b>MOROSOS — DERRAMA DEL ASCENSOR</b></p><p>2ºA ......... NO<br>4ºD ......... NO<br>5ºC ......... NO<br>6ºB ......... NO</p><p>Se han ido sin pagar. Sus casas, ahora, las uso yo.</p><p>Fusibles generales: 2ºA, en el baúl de la niña. 4ºD, en la cómoda. 5ºC, en la caja del padre.</p><p class="close">— R.</p>`);
  // ---- cuarto de calderas ----
  wall('z', 1.075, Z0, Z1, y, [{ a: -1.475, b: -0.525, top: 2.1 }], M.bsWall, { h: 2.75 });
  const cd = makeDoor('z', 1.075, -1.0, y, { mat: M.metalDoor, locked: false, openDir: 1 });
  box(M.signCal, 1.0, 1.0, y + 2.15, y + 2.4, -1.25, -0.75, { faces: '-x', fit: [0, 0, 1, 1] });
  const bn = node(2.3, y, -1.0, -1, 'room'); link(E[2], bn, cd); XW.bsZone.push(bn);
  // caldera de carbón de hierro, con chapa verde descascarillada, portezuela, manómetros y tuberías
  box(M.rust, 1.95, 3.25, y, y + 1.75, -6.3, -4.85); collider(1.9, 3.3, y, y + 1.8, -6.35, -4.8);
  box(M.rust, 1.9, 3.3, y + 1.75, y + 1.85, -6.35, -4.8);                       // tapa
  box(M.rust, 2.05, 3.15, y, y + 0.12, -4.85, -4.75);                            // zócalo
  box(M.dark, 2.3, 2.9, y + 0.2, y + 0.65, -4.86, -4.83, { faces: '+z' });       // portezuela del hogar
  box(M.metal, 2.25, 2.95, y + 0.17, y + 0.2, -4.87, -4.82); box(M.metal, 2.25, 2.95, y + 0.65, y + 0.68, -4.87, -4.82);
  box(M.pilot, 2.45, 2.75, y + 0.3, y + 0.4, -4.84, -4.82, { faces: '+z' });     // brasa por la rendija
  box(M.metal, 2.82, 2.86, y + 0.38, y + 0.47, -4.92, -4.83);                    // tirador
  box(M.rust, 2.3, 2.9, y + 0.85, y + 1.3, -4.86, -4.83, { faces: '+z' });       // segunda portezuela
  for (const gx of [2.25, 2.95]) { cyl(M.metal, gx, y + 1.5, -4.82, 0.09, 0.05, 'z', 10); cyl(M.gauge, gx, y + 1.5, -4.79, 0.075, 0.02, 'z', 10); box(M.dark, gx - 0.004, gx + 0.004, y + 1.5, y + 1.56, -4.775, -4.77); }
  addLight(2.6, y + 0.45, -4.4, 0xff7a30, 3.2, { i: 0.75, band: [y - 0.1, yc], group: 'misc', flick: 0.22 });
  cyl(M.metal, 2.6, y + 2.2, -5.6, 0.14, 0.7); cyl(M.metal, 2.6, y + 2.6, -2.5, 0.08, 6.0, 'z'); cyl(M.metal, 1.6, y + 2.45, -0.5, 0.05, 8.0, 'z');
  for (let i = 0; i < 18; i++) { const a = rnd(0, 6.28), r = rnd(0, 0.9); solid(M.dark, 2.8 + Math.cos(a) * r - 0.12, 2.8 + Math.cos(a) * r + 0.12, y, y + rnd(0.1, 0.5) * (1 - r), 2.4 + Math.sin(a) * r - 0.12, 2.4 + Math.sin(a) * r + 0.12, { los: false }); }   // carbonilla
  const shovel = boxMesh(M.door, -0.015, 0.015, 0, 1.1, -0.015, 0.015); shovel.position.set(3.6, y, 1.4); shovel.rotation.x = -0.25; scene.add(shovel);
  // carbonera: rampa de chapa desde la trampilla de la acera hasta el montón de carbón (por aquí echaban el carbón desde la calle)
  {
    const ch = new THREE.Group(), L = 2.55;
    ch.add(boxMesh(M.metal, -0.42, 0.42, -0.03, 0, 0, L));
    for (const sx of [-0.44, 0.42]) ch.add(boxMesh(M.rust, sx, sx + 0.02, 0, 0.16, 0, L));
    for (let k = 0.3; k < L; k += 0.45) ch.add(boxMesh(M.dark, -0.4, 0.4, 0.001, 0.012, k, k + 0.05));   // travesaños para agarrarse
    ch.position.set(2.6, y + 0.55, 2.35); ch.rotation.x = -Math.atan2(2.12, 1.45); ch.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); scene.add(ch);
    // la trampilla en el techo, junto al muro de la calle: rendijas por las que entra la luz de la farola
    box(M.dark, 2.1, 3.1, yc - 0.01, yc + 0.02, 3.3, 3.925, { faces: '-y' });
    for (let k = 0; k < 4; k++) box(M.lampOn, 2.2, 3.0, yc - 0.012, yc - 0.008, 3.38 + k * 0.14, 3.42 + k * 0.14, { faces: '-y' });
    XW.coalL = addLight(2.6, yc - 0.3, 3.55, 0xffa860, 3.0, { i: 0.7, band: [y - 0.1, yc + 0.1], group: 'misc' });
    interact(new V3(2.6, y + 1.2, 2.9), 1.7, () => ST.outside ? null : (ST.escape ? (ST.coalHits ? '¡Empujar la trampilla!' : 'Trepar por la carbonera') : 'Mirar la carbonera'), () => GAME.coalChute());
  }
  // tuberías por el techo del pasillo
  cyl(M.metal, -5, yc - 0.12, -9.6, 0.06, 13.5, 'x'); cyl(M.metal, -5, yc - 0.25, -9.75, 0.035, 13.5, 'x'); cyl(M.metal, 0.6, yc - 0.12, -3, 0.06, 13, 'z');
}

/* ---------------- sala de la comunidad (la reunión del trece) ---------------- */
function buildMeetingRoom(y, BZM, BZ1) {
  const cx = -3.0, cz = (BZM + BZ1) / 2 - 0.1, R = 1.75;
  XW.ritual = { cx, cz, y, R, flames: [], lights: [], spots: [] };
  // suelo con una alfombra vieja y una mesa camilla al fondo con un mantel
  box(M.colcha || M.sheet, cx - 1.3, cx + 1.3, y + 0.002, y + 0.006, cz - 1.3, cz + 1.3, { faces: '+y' });
  // sillas en círculo, mirando al centro (algunas apartadas: la gente está de pie)
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + 0.2, x = cx + Math.cos(a) * (R + 0.55), z = cz + Math.sin(a) * (R + 0.55);
    const back = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? '+x' : '-x') : (Math.sin(a) > 0 ? '+z' : '-z');
    if (x < -5.15 || x > -0.85 || z < BZM + 0.3 || z > BZ1 - 0.3) continue;
    chair(x, z, y, back);
  }
  // la silla vacía en el centro, mirando al tabique de listones
  chair(cx, cz, y, '+x');
  interact(new V3(cx, y + 0.6, cz), 1.6, () => ST.phase < 2 ? 'Mirar la silla' : null, () => sub('Una silla sola en medio del círculo. En el asiento, una tarjeta escrita a mano: «Para el de fuera».', 3.6));
  // velas en el suelo alrededor de la silla (encendidas solo durante la reunión)
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, x = cx + Math.cos(a) * 0.85, z = cz + Math.sin(a) * 0.85;
    box(M.white, x - 0.025, x + 0.025, y, y + 0.16, z - 0.025, z + 0.025);
    const fl = boxMesh(M.flame, -0.014, 0.014, 0, 0.045, -0.014, 0.014); fl.position.set(x, y + 0.16, z); fl.visible = false; scene.add(fl); XW.ritual.flames.push(fl);
  }
  for (const [lx, lz] of [[cx, cz], [cx + 1.2, cz - 1.2], [cx - 1.1, cz + 1.3]]) {
    const L = addLight(lx, y + 0.7, lz, 0xffa858, 3.6, { i: 0.95, band: [y - 0.1, y + 2.8], group: 'misc', on: false, flick: 0.3 }); L.pri = 0.3; XW.ritual.lights.push(L);
  }
  // sitios del corro (de pie, mirando al centro); Rosario al fondo, de cara a los listones
  XW.ritual.ros = new V3(-1.15, y, cz);
  for (const k of [0.3, -0.3, 0.55, -0.55, 0.8, -0.8]) { const a = Math.PI * k; XW.ritual.spots.push(new V3(cx + Math.cos(a) * R, y, cz + Math.sin(a) * R)); }   // el lado de los listones queda libre
}

/* ---------------- casa de Rosario (Bajo B) ---------------- */
function buildRosarioFlat(FN) {
  const y = 0, x0 = -4.925, x1 = 1.35, z0 = -9.925, z1 = -4.15;
  room(x0, x1, z0, z1, y, { wall: M.wallRos, corridor: 's', holes: { s: [{ a: -1.975, b: -1.025, top: 2.1 }], n: [{ a: -1.9, b: -0.9, sill: 1.0, top: 2.0 }] } });
  windowPane('x', z0 - 0.075, -1.9, -0.9, y + 1.0, y + 2.0, 1, { blind: 0.85 });
  wall('x', -7.4, x0, x1, y, [{ a: -3.6, b: -2.7, top: 2.1 }], M.wallRos);
  const d = ROOMDOORS['0B'];
  box(M.signRos, -0.85, -0.45, 1.45, 1.65, -4.0, -3.99, { faces: '+z', fit: [0, 0, 1, 1] });
  // salita: mesa camilla con faldas, sillas, sillón, aparador con la radio, perchero
  const tx = -3.6, tz = -5.5;
  const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.7, 16, 1, true), M.faldas); sk.position.set(tx, y + 0.35, tz); scene.add(sk);
  const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.04, 16), M.faldas); tp.position.set(tx, y + 0.72, tz); scene.add(tp);
  const tc = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.012, 16), M.doily); tc.position.set(tx, y + 0.745, tz); scene.add(tc);
  collider(tx - 0.55, tx + 0.55, y, y + 0.75, tz - 0.55, tz + 0.55, { los: false });
  chair(tx, tz + 0.75, y, '+z'); chair(tx - 0.75, tz, y, '-x');
  sofa(-4.85, -4.15, -7.25, -6.3, y, '-x', { pillow: false });
  aparador(0.85, 1.35, -7.2, -5.6, y, 0.85, '+x');
  // radio de válvulas
  box(M.woodDark || M.door, 0.95, 1.3, y + 0.85, y + 1.13, -6.75, -6.25);
  box(M.radioDial, 0.94, 0.95, y + 0.95, y + 1.05, -6.7, -6.45, { faces: '-x' });
  box(M.fabric || M.sheet, 0.94, 0.95, y + 0.9, y + 1.1, -6.42, -6.3, { faces: '-x' });
  XW.radioPos = new V3(1.1, y + 1.0, -6.5);
  XW.radioL = addLight(0.7, y + 1.0, -6.5, 0xffb060, 2.4, { i: 0.7, band: [y - 0.1, y + 3], group: 'misc', on: false, flick: 0.2 });
  box(M.photoM, 1.0, 1.02, y + 0.85, y + 1.12, -6.05, -5.8, { faces: '-x', fit: [0, 0, 1, 1] });
  interact(new V3(0.8, y + 0.6, -6.4), 1.5, () => ST.drawerRos ? null : 'Abrir el cajón', () => GAME.openRosDrawer());
  // perchero con su abrigo negro
  cyl(M.woodDark || M.door, 0.7, y + 0.9, -4.5, 0.025, 1.8); cyl(M.woodDark || M.door, 0.7, y + 0.02, -4.5, 0.2, 0.04);
  box(M.blackCloth, 0.52, 0.88, y + 0.7, y + 1.68, -4.62, -4.38); collider(0.5, 0.9, y, y + 1.8, -4.7, -4.3, { los: false });
  // calendario de octubre en el tabique
  box(M.calRos, -1.0, -0.6, y + 1.3, y + 1.8, -7.32, -7.31, { faces: '+z', fit: [0, 0, 1, 1] });
  interact(new V3(-0.8, y + 1.5, -7.2), 1.5, () => 'Mirar el calendario', () => sub('Octubre. Todos los martes, una cruz y una palabra: «Reunión». En la esquina, a lápiz: «13 noviembre — el de fuera».', 4));
  noteObj('diario', tx + 0.15, y + 0.75, tz - 0.05, `<p><b>Cuaderno de Rosario</b></p><p>2 de octubre. El 2ºA, el 4ºD y el 5ºC no quieren pagar la derrama ni bajar a las reuniones. Se acabarán yendo. Todos se acaban yendo.</p><p>13 de octubre. Reunión. Lucía, la del 6ºB, ha sido elegida. Su madre llora mucho. Ya se le pasará.</p><p>2 de noviembre. Pilar ya no baja a las reuniones. Pregunta a los vecinos por su hija. Hay que vigilarla.</p><p>10 de noviembre. Para el trece hace falta uno de fuera. Que nadie eche de menos. Pilar hará la llamada; si quiere volver a ver a su hija, la hará.</p><p style="font-style:italic;color:#7a1a14">13 de noviembre. Reunión. Que no falte nadie. Cuando suba el chico, quitar la luz.</p>`);
  // dormitorio: cama hecha con un bulto, mesilla, armario, máquina de coser
  bed(-4.75, -3.75, -9.85, -7.95, y, true);   // cabecero al norte: antes tapaba media puerta del dormitorio
  box(M.colcha, -4.5, -4.0, y + 0.52, y + 0.68, -9.35, -8.25);
  interact(new V3(-4.25, y + 0.8, -8.8), 1.6, () => ST.bultoSeen ? null : 'Levantar la colcha', () => { ST.bultoSeen = true; SFX.click(null, 0.3); sub('Debajo solo hay almohadas... y su vestido negro, estirado como si alguien estuviera tumbado.', 4); });
  mesita(-3.6, -3.15, -9.85, -9.4, y, true);
  wardrobe(0.9, -8.6, y, '-x');
  solid(M.woodPlain, -0.6, 0.4, y, y + 0.75, -9.85, -9.4);
  box(M.dark, -0.35, 0.15, y + 0.75, y + 0.95, -9.75, -9.55); box(M.dark, -0.35, -0.25, y + 0.95, y + 1.1, -9.72, -9.58); box(M.dark, -0.35, 0.05, y + 1.1, y + 1.16, -9.72, -9.58);   // máquina de coser
  chair(-0.1, -9.0, y, '+z');
  // nodos
  const rA = node(-1.5, y, -4.9, 0, 'room'), rB = node(-3.0, y, -6.7, 0, 'room'), rC = node(-3.15, y, -8.3, 0, 'room'), rD = node(-0.3, y, -8.6, 0, 'room');
  link(FN[0].c[-1.5], rA, d); link(rA, rB); link(rB, rC); link(rC, rD);
  XW.rosZone = [rA, rB, rC, rD];
}

/* ---------------- ascensor: cabina (bajo y azotea) ---------------- */
function buildElevatorCab(y, key) {
  const cx0 = 2.0, cx1 = 3.0, cz0 = -5.45, cz1 = -4.15;
  box(M.elevWood, cx0, cx0 + 0.02, y, y + 2.3, cz0, cz1, { faces: '+x' }); box(M.elevWood, cx1 - 0.02, cx1, y, y + 2.3, cz0, cz1, { faces: '-x' });
  box(M.elevWood, cx0, cx1, y, y + 2.3, cz0, cz0 + 0.02, { faces: '+z' });
  box(M.elevWall, cx0, cx1, y + 2.1, y + 2.32, cz1 - 0.02, cz1, { faces: '-z' });
  box(M.terrazo, cx0, cx1, y - 0.05, y, cz0, cz1, { faces: '+y' }); floorRect(cx0, cx1, cz0, cz1 + 0.06, y, 'stone');
  box(M.elevWall, cx0, cx1, y + 2.3, y + 2.32, cz0, cz1, { faces: '-y' });
  box(M.elevLight, cx0 + 0.25, cx1 - 0.25, y + 2.28, y + 2.29, cz0 + 0.25, cz1 - 0.25, { faces: '-y' });
  box(M.metal, cx0 + 0.04, cx1 - 0.04, y + 0.9, y + 0.94, cz0 + 0.02, cz0 + 0.06);   // barra
  box(M.elevWall, cx1 - 0.03, cx1 - 0.02, y + 0.9, y + 1.5, -4.55, -4.35, { faces: '-x' });
  for (let i = 0; i < 8; i++) box(M.button, cx1 - 0.035, cx1 - 0.03, y + 0.96 + i * 0.065, y + 1.0 + i * 0.065, -4.48, -4.42, { faces: '-x' });
  collider(cx0 - 0.1, cx0, y, y + 2.3, cz0, cz1); collider(cx1, cx1 + 0.1, y, y + 2.3, cz0, cz1); collider(cx0, cx1, y, y + 2.3, cz0 - 0.1, cz0);
  // puertas correderas
  const L = boxMesh(M.elev, 0, 0.5, 0, 2.1, -0.04, 0.04, { faces: '+z-z', fitFaces: { '+z': [0, 0, 0.5, 1], '-z': [0.5, 0, 0, 1] } });
  const R = boxMesh(M.elev, 0, 0.5, 0, 2.1, -0.04, 0.04, { faces: '+z-z', fitFaces: { '+z': [0.5, 0, 1, 1], '-z': [1, 0, 0.5, 1] } });
  L.position.set(2.0, y, -4.08); R.position.set(2.5, y, -4.08); scene.add(L); scene.add(R);
  const light = addLight(2.5, y + 2.0, -4.8, 0xffe8c0, 3.4, { i: 1.1, band: [y - 0.1, y + 2.4], group: 'misc', on: false });
  const cab = { y, L, R, light, col: null, open: 0, target: 0, lightOn: false };
  XW.cabs[key] = cab;
  return cab;
}
function setCabLight(cab, on) { cab.lightOn = on; cab.light.on = on; M.elevLight.uniforms.emissive.value.setHex(on ? 0xfff0d0 : 0x000000); }

/* ---------------- azotea y tejado vecino ---------------- */
function buildRoof() {
  const y = (TOP + 1) * H, py = 1.05;
  // suelo de la azotea (todo el edificio menos la caseta de la escalera)
  box(M.roofTile, -12.15, 3.925, y - 0.02, y, -10.1, 4.15, { faces: '+y' }); floorRect(-12.15, 3.925, -10.1, 4.15, y, 'stone');
  box(M.roofTile, 3.925, 8.15, y - 0.02, y, -10.1, -4.15, { faces: '+y' }); floorRect(3.925, 8.15, -10.1, -4.15, y, 'stone');
  // pretil
  const par = (x0, x1, z0, z1) => { box(M.roofWall, x0, x1, y, y + py, z0, z1); box(M.marble, x0 - 0.02, x1 + 0.02, y + py, y + py + 0.04, z0 - 0.02, z1 + 0.02); collider(x0, x1, y, y + py, z0, z1); };
  par(-12.15, 3.85, 3.95, 4.15);
  par(-12.15, -11.95, -10.1, -8.0); par(-12.15, -11.95, -7.0, 4.15);         // hueco con el tablón (z -8..-7)
  par(-12.15, 8.15, -10.1, -9.9);
  par(7.95, 8.15, -9.9, -4.15);
  // fachada exterior de nuestra medianera por encima del tejado de al lado
  box(M.facade, -12.3, -12.15, -0.15, y + py, -10.1, 4.15, { faces: '-x', tile: 4 });
  // forro exterior de la caseta de la escalera
  box(M.roofWall, 3.83, 3.85, y, y + H, -4.15, 4.15, { faces: '-x' });
  box(M.roofWall, 3.85, 5.5, y, y + H, -4.17, -4.15, { faces: '-z' }); box(M.roofWall, 6.5, 8.15, y, y + H, -4.17, -4.15, { faces: '-z' }); box(M.roofWall, 5.5, 6.5, y + 2.05, y + H, -4.17, -4.15, { faces: '-z' });
  box(M.roofWall, 3.85, 8.15, y + H, y + H + 0.3, -4.17, 4.15, { faces: '-x-z+z+y' });
  // caseta del ascensor (cuarto de máquinas)
  XW.cabs.roof.col = collider(2.0, 3.0, y, y + 2.1, -4.15, -4.0);
  const kx0 = 1.85, kx1 = 3.15, kz0 = -5.65, kz1 = -4.05, kh = 2.7;
  box(M.roofWall, kx0, kx1, y, y + kh, kz0, kz0 + 0.1, { faces: '-z+y' }); box(M.roofWall, kx0, kx0 + 0.15, y, y + kh, kz0, kz1, { faces: '-x+y+z' }); box(M.roofWall, kx1 - 0.15, kx1, y, y + kh, kz0, kz1, { faces: '+x+y+z' });
  box(M.roofWall, 2.0, 3.0, y + 2.1, y + kh, kz1 - 0.1, kz1, { faces: '+z+y' }); box(M.roofWall, kx0, kx1, y + kh, y + kh + 0.1, kz0, kz1, { faces: '+y+x-x+z-z' });
  collider(kx0, kx1, y, y + kh, kz0, kz0 + 0.12); collider(kx0, 2.0, y, y + kh, kz0, kz1); collider(3.0, kx1, y, y + kh, kz0, kz1);
  // depósitos de agua de uralita
  for (const [x, z] of [[-9.6, -8.4], [-7.6, -8.6]]) {
    cyl(M.metal, x, y + 0.2, z, 0.75, 0.4, 'y', 12); cyl(M.tank, x, y + 1.05, z, 0.7, 1.3, 'y', 14);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.18, 14), M.tank); lid.position.set(x, y + 1.79, z); scene.add(lid);
    collider(x - 0.72, x + 0.72, y, y + 1.9, z - 0.72, z + 0.72);
  }
  cyl(M.metal, -8.6, y + 0.1, -7.6, 0.04, 2.0, 'x');
  // chimeneas y respiraderos
  for (const [x, z, w, hh] of [[-10.6, -0.6, 0.7, 1.5], [-4.2, 2.6, 0.6, 1.2], [0.4, -8.9, 0.8, 1.7], [-6.4, 0.9, 0.6, 1.3], [-2.0, -6.6, 0.5, 1.0]]) {
    solid(M.brick, x - w / 2, x + w / 2, y, y + hh, z - w / 2, z + w / 2); box(M.roofWall, x - w / 2 - 0.05, x + w / 2 + 0.05, y + hh, y + hh + 0.08, z - w / 2 - 0.05, z + w / 2 + 0.05);
  }
  // antenas de tele
  const mm = M.dark;
  for (const [x, z, hh] of [[-11.2, 3.3, 3.2], [-5.5, -9.4, 2.6], [1.2, 3.2, 3.6], [-8.0, 3.4, 2.4]]) {
    cyl(mm, x, y + hh / 2, z, 0.025, hh, 'y', 5);
    for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9 - j * 0.22, 0.025, 0.025), mm); b.position.set(x, y + hh - 0.2 - j * 0.32, z); b.rotation.y = 0.6 + x; scene.add(b); }
  }
  // tendederos con sábanas
  const post = (x, z) => { cyl(M.metal, x, y + 1.0, z, 0.03, 2.0, 'y', 6); collider(x - 0.05, x + 0.05, y, y + 2, z - 0.05, z + 0.05); };
  for (const z of [-1.4, 1.4, -5.0]) {
    const xa = z === -5.0 ? -9.0 : -10.6, xb = z === -5.0 ? -3.6 : -1.8;
    post(xa, z); post(xb, z); box(M.metal, xa, xb, y + 1.95, y + 1.965, z - 0.006, z + 0.006);
    for (let x = xa + 0.4; x < xb - 0.8; x += rnd(1.3, 1.8)) {
      const w = rnd(1.0, 1.35), hgt = rnd(1.2, 1.55);
      const geo = new THREE.PlaneGeometry(w, hgt, 3, 3); geo.translate(w / 2, -hgt / 2, 0);
      const sh = new THREE.Mesh(geo, Math.random() < 0.3 ? M.sheetDS2 : M.sheetDS); sh.position.set(x, y + 1.95, z); scene.add(sh);
      XW.sheets.push({ m: sh, ph: rnd(0, 6.28), sp: rnd(0.7, 1.2) });
      collider(x, x + w, y + 1.95 - hgt, y + 1.95, z - 0.03, z + 0.03, { move: false });
    }
  }
  // luz de luna y resplandor de la ciudad
  addLight(-6, y + 6, -2, 0x5a6c9c, 22, { i: 0.55, band: [y - 0.03, y + 8], group: 'misc' });
  addLight(3, y + 5, -8, 0x485880, 14, { i: 0.4, band: [y - 0.03, y + 8], group: 'misc' });
  // ---- edificio de al lado, al otro lado de un patio de luces de 3 m (tejado 1,4 m más bajo) ----
  const ny = 19.6, NX = -15.2;
  const nfac = ps1Mat(facadeTex(203, { floors: 5, cols: 8, brick: [62, 42, 32] }), { emissive: 0xffffff, fogK: 0.22, tile: 15 });
  const nfac2 = ps1Mat(facadeTex(207, { floors: 5, cols: 6, brick: [70, 50, 38] }), { emissive: 0xffffff, fogK: 0.22, tile: 15 });
  box(nfac, -30, NX, -0.15, ny, 4.0, 4.15, { faces: '+z' });
  box(nfac2, NX, NX + 0.15, -0.15, ny, -10.1, 4.15, { faces: '+x' });
  box(M.roofWall, -30, NX + 0.15, -0.15, ny, -10.25, -10.1, { faces: '-z' });
  box(M.roofTile, -30, NX, ny - 0.4, ny, -10.1, 4.15, { faces: '+y' }); floorRect(-30, NX, -10.1, 4.15, ny, 'stone');
  const npar = (x0, x1, z0, z1) => { box(M.roofWall, x0, x1, ny, ny + 1.0, z0, z1); collider(x0, x1, ny, ny + 1.0, z0, z1); };
  npar(-30, NX, 3.95, 4.15); npar(-30, NX, -10.1, -9.9); npar(-30, -29.8, -10.1, 4.15);
  npar(NX - 0.2, NX, -9.9, -7.95); npar(NX - 0.2, NX, -7.05, 3.95);
  // el tablón sobre el patio (con barandillas invisibles para no caerse)
  const plank = boxMesh(ps1Mat(T.woodPlain, { tile: 0.6, color: 0x8a7050 }), -1.82, 1.82, -0.03, 0.03, -0.32, 0.32);
  plank.position.set(-13.6, (y + ny) / 2 - 0.02, -7.5); plank.rotation.z = Math.atan2(y - ny, -11.95 - NX - 0.1); scene.add(plank);
  floorRamp(NX - 0.1, -11.95, -7.82, -7.18, 'x', -11.95, y, NX - 0.1, ny, 'wood');
  collider(NX - 0.1, -11.95, ny - 2, y + 3, -7.95, -7.82, { los: false }); collider(NX - 0.1, -11.95, ny - 2, y + 3, -7.18, -7.05, { los: false });
  // su caseta, con la puerta abierta y luz dentro (puerta hacia el tablón)
  const sx0 = -21.0, sx1 = -17.9, sz0 = -9.3, sz1 = -5.7, sh2 = 2.6, dz0 = -7.95, dz1 = -7.05;
  const nw = ps1Mat(damp(12, '#9a8f80'), { tile: 1.2 });
  const kb = (a, b, c, d, e, f) => { box(nw, a, b, c, d, e, f); collider(a, b, c, d, e, f); };
  kb(sx0, sx1, ny, ny + sh2, sz0, sz0 + 0.12); kb(sx0, sx1, ny, ny + sh2, sz1 - 0.12, sz1); kb(sx0, sx0 + 0.12, ny, ny + sh2, sz0, sz1);
  kb(sx1 - 0.12, sx1, ny, ny + sh2, sz0, dz0); kb(sx1 - 0.12, sx1, ny, ny + sh2, dz1, sz1); box(nw, sx1 - 0.12, sx1, ny + 2.05, ny + sh2, dz0, dz1);
  box(nw, sx0, sx1, ny + sh2, ny + sh2 + 0.1, sz0, sz1);
  box(M.warm, sx0 + 0.13, sx1 - 0.13, ny + 0.01, ny + 0.02, sz0 + 0.13, sz1 - 0.13, { faces: '+y' });
  const nd = boxMesh(M.metalDoor, 0, 0.9, 0, 2.05, -0.035, 0.035, { fit: [0, 0, 1, 1] }); nd.position.set(sx1, ny, dz1); nd.rotation.y = -1.9; scene.add(nd);
  addLight(sx1 - 0.6, ny + 1.6, -7.5, 0xffc070, 7.5, { i: 1.4, band: [ny - 0.03, ny + 3], group: 'misc', flick: 0.06 });
  addLight(sx1 + 1.2, ny + 1.0, -7.5, 0xffb060, 4.5, { i: 0.8, band: [ny - 0.03, ny + 3], group: 'misc' });
  XW.exitBox = { x0: sx0 + 0.2, x1: sx1 - 0.1, z0: dz0, z1: dz1, y: ny };
}
// nodos de la azotea: se crean al llegar arriba (antes, la portera no debe ir allí)
function buildRoofNodes() {
  if (XW.roofNodes) return;
  const y = (TOP + 1) * H, ns = [];
  const xs = [-11, -8.5, -6, -3.5, -1, 1.5, 5, 7], zs = [-9, -6.6, -3.2, -0.2, 2.9];
  const grid = {};
  for (const x of xs) for (const z of zs) {
    if (x > 3.8 && z > -4.3) continue;
    const blocked = COL.some(c => c.on && c.move && c.y0 < y + 1 && c.y1 > y + 0.2 && x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3);
    if (blocked) continue;
    const n = node(x, y, z, 7, 'roof'); grid[x + ',' + z] = n; ns.push(n);
  }
  for (const n of ns) for (const m of ns) {
    if (m.id <= n.id || n.p.distanceTo(m.p) > 3.6) continue;
    if (segBlocked(new V3(n.p.x, y + 0.6, n.p.z), new V3(m.p.x, y + 0.6, m.p.z))) continue;
    link(n, m);
  }
  const L = WORLD.floorNodes[TOP + 1];
  const near = ns.filter(n => n.p.x > 3.8).sort((a, b) => a.p.distanceTo(new V3(6, y, -5)) - b.p.distanceTo(new V3(6, y, -5)))[0];
  if (near && L) link(L.La, near, WORLD.roofDoor);
  XW.roofNodes = ns;
}

/* ---------------- puzles en los pisos ---------------- */
function buildPuzzles() {
  // ---- tablero de llaves de la portería ----
  interact(new V3(-0.2, 1.45, -0.55), 1.4, () => 'Mirar el tablero de llaves', () => GAME.keyBoard());
  // ---- puerta del sótano (Bajo A) ----
  const ds = ROOMDOORS['0A'];
  box(M.signSot, -7.75, -7.3, 1.4, 1.65, -3.99, -3.98, { faces: '+z', fit: [0, 0, 1, 1] });
  lockedDoor(ds, { text: 'SÓTANO · TRASTEROS. Cerrada con llave.', has: () => ITEMS.sotano, okText: 'La llave del sótano entra. Clac.' });
  // ---- casa de Rosario ----
  lockedDoor(ROOMDOORS['0B'], { text: 'VIVIENDA DE LA PORTERÍA. Cerrada con llave. ...Una portera no tira nada: tendrá una copia abajo, en su trastero del sótano.', has: () => ITEMS.casa, okText: 'La llave de su casa. Gira sin hacer ruido: la cerradura está bien engrasada. El llavero de los pisos lo tendrá en algún cajón.' });
  // ---- 4ºD ----
  lockedDoor(ROOMDOORS['4D'], { text: 'Cerrada con llave. Por debajo asoma un papel: «Rosario, devuélvanos la copia de la llave».', has: () => ITEMS.llave4D, okText: 'La llave del 4ºD, del llavero de Rosario.' });
  WORLD.roofDoor.aiBlock = true;
  // ---- 2ºA: baúl de Ana con candado ----
  {
    const y = 2 * H;
    box(M.chest, -11.85, -11.2, y, y + 0.5, -6.6, -5.7, { faces: '+x+z-z' });
    box(M.dark, -11.82, -11.23, y + 0.12, y + 0.13, -6.57, -5.73, { faces: '+y' });
    box(M.chest, -11.82, -11.23, y + 0.13, y + 0.5, -6.6, -6.57, { faces: '+z' }); box(M.chest, -11.82, -11.23, y + 0.13, y + 0.5, -5.73, -5.7, { faces: '-z' }); box(M.chest, -11.23, -11.2, y + 0.13, y + 0.5, -6.6, -5.7, { faces: '-x' });
    collider(-11.86, -11.2, y, y + 0.5, -6.6, -5.7, { los: false });
    const lid = new THREE.Group(); lid.position.set(-11.85, y + 0.5, -6.15); scene.add(lid);
    lid.add(boxMesh(M.chest, 0, 0.67, 0, 0.06, -0.46, 0.46));
    const lock = boxMesh(M.metal, 0.65, 0.69, -0.12, 0.0, -0.04, 0.04); lid.add(lock);
    XW.chestLid = lid; XW.chestA = 0;
    // muñeca dentro
    const doll = new THREE.Group(); doll.position.set(-11.6, y + 0.14, -6.35);
    const db = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.2, 6), ps1Mat(T.white, { color: 0xb84a5a })); db.position.y = 0.1; doll.add(db);
    const dh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), ps1Mat(T.white, { color: 0xe8d0b8 })); dh.position.y = 0.25; doll.add(dh);
    doll.rotation.z = Math.PI / 2; scene.add(doll);
    const fi = addFuse(-11.5, y + 0.13, -5.95, '2A'); const ft = fi.text, fu = fi.use; fi.text = () => ST.chest2A ? ft() : null;
    fi.use = () => {
      fu();
      setTimeout(() => {   // el candado ha hecho ruido: abajo se abre una puerta y alguien sube
        SFX.thump(new V3(-8.5, H + 1, -4), 0.6, 70); SFX.keys(new V3(-8.5, H + 1, -3), 0.6);
        sub('Abajo, en el primero, se abre una puerta. Llaves. Alguien tararea... y se vuelve a cerrar.', 3.5);
        setTimeout(() => { if (MODE === 'play') farHum(1, 8); }, 2500);
      }, 1200);
    };
    interact(new V3(-11.15, y + 0.5, -6.15), 1.5, () => ST.chest2A ? null : 'Abrir el baúl', () => GAME.openLock({
      title: 'BAÚL DE ANA', hint: 'Candado de 4 números. En la tapa, con rotulador: «PROHIBIDO ABRIR. La clave es el día que nací (día y mes)».', code: '1311',
      ok: () => { ST.chest2A = true; SFX.click(null, 0.6); sub('Clac. El candado se abre. Dentro hay una muñeca... y un fusible.', 3); },
    }));
    box(M.calAna, -11.92, -11.91, y + 1.25, y + 1.85, -6.45, -5.95, { faces: '+x', fit: [0, 0, 1, 1] });
    interact(new V3(-11.8, y + 1.55, -6.2), 1.6, () => 'Mirar el calendario', () => GAME.openNote('calAna'));
  }
  // ---- 5ºC: caja de caudales y la tele ----
  {
    const y = 5 * H;
    mesita(-7.85, -7.4, 1.0, 1.45, y, false);
    box(M.cash, -7.78, -7.47, y + 0.57, y + 0.69, 1.08, 1.37);
    box(M.metal, -7.66, -7.59, y + 0.69, y + 0.71, 1.15, 1.3);
    interact(new V3(-7.62, y + 0.68, 1.22), 1.4, () => ST.box5C ? null : 'Abrir la caja de caudales', () => GAME.openLock({
      title: 'CAJA DE CAUDALES', hint: 'Una caja de caudales verde, de las de antes. Rueda de 4 números.', code: '4719',
      ok: () => { ST.box5C = true; SFX.click(null, 0.7); GAME.takeFuse('5C', new V3(-7.62, y + 0.6, 1.22)); setTimeout(() => GAME.after5C(), 1400); },
    }));
    // pantalla extra encima de la nieve (carta de ajuste, mensaje, cara)
    const scr = WORLD.tvScreen; scr.geometry.computeBoundingBox(); const bb = scr.geometry.boundingBox;
    const sw = bb.max.x - bb.min.x, sh = bb.max.y - bb.min.y;
    const p2 = boxMesh(M.tvCard, -sw / 2, sw / 2, -sh / 2, sh / 2, 0, 0.01, { faces: '-z', fit: [0, 0, 1, 1] }); p2.position.copy(scr.position); p2.position.z -= 0.003; p2.visible = false; scene.add(p2);
    XW.tvOver = p2; ST.tvChan = 0;
    interact(WORLD.tvPos.clone(), 1.9, () => WORLD.tvOn ? 'Cambiar de canal' : null, () => GAME.tvChannel());
  }
  // ---- 4ºD: cómoda con cajón y espejo ----
  {
    const y = 4 * H;
    const drawer = boxMesh(M.walnut, -1.8, -0.4, y + 0.55, y + 0.78, 3.38, 3.42); scene.add(drawer); XW.drawer4D = drawer;
    XW.sheetT = -1;
    interact(new V3(-1.1, y + 0.7, 3.3), 1.4, () => ST.drawer4D ? null : 'Abrir el cajón', () => GAME.openDrawer4D());
    XW.mirror4D = makeMirror(-1.6, -0.6, y + 1.05, y + 2.0, 3.886, () => Math.abs(P.pos.y - y) < 1.5 && P.pos.z > -1.95 && P.pos.x > -5 && P.pos.x < 3.9);
    XW.mirLight = addLight(-1.1, y + 1.9, 2.0, 0xb8c4d8, 2.2, { i: 0.0, band: [y - 0.1, y + 3], group: 'misc', on: false });
  }
}
NOTES['calAna'] = `<p style="text-align:center"><b>NOVIEMBRE 1998</b></p>
<table style="width:100%;text-align:center;font-size:22px;border-collapse:collapse">
<tr><td>L</td><td>M</td><td>X</td><td>J</td><td>V</td><td>S</td><td style="color:#a01818">D</td></tr>
<tr><td></td><td></td><td></td><td></td><td></td><td></td><td>1</td></tr>
<tr><td>2</td><td>3</td><td>4</td><td>5</td><td>6</td><td>7</td><td>8</td></tr>
<tr><td>9</td><td>10</td><td>11</td><td>12</td><td style="border:3px solid #c01414;border-radius:50%;color:#c01414"><b>13</b></td><td>14</td><td>15</td></tr>
<tr><td>16</td><td>17</td><td>18</td><td>19</td><td>20</td><td>21</td><td>22</td></tr>
<tr><td>23</td><td>24</td><td>25</td><td>26</td><td>27</td><td>28</td><td>29</td></tr>
<tr><td>30</td><td></td><td></td><td></td><td></td><td></td><td></td></tr></table>
<p style="color:#c01414;text-align:center;margin-top:8px">¡¡MI CUMPLE!! — Ana</p>`;

/* ---------------- espejo de verdad (reflejo renderizado) ---------------- */
const MIRRORS = [];
function makeMirror(x0, x1, y0, y1, zP, active) {
  const rtM = new THREE.WebGLRenderTarget(320, 320, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false });
  const texMat = new THREE.Matrix4();
  const mat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: rtM.texture }, texMat: { value: texMat }, dim: { value: 0.8 } },
    vertexShader: `uniform mat4 texMat; varying vec4 vP; varying vec2 vUv; void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vP = texMat*wp; vUv = uv; gl_Position = projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform sampler2D tex; uniform float dim; varying vec4 vP; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c = texture2DProj(tex, vP).rgb; float e = smoothstep(0.0,0.12,vUv.x)*smoothstep(1.0,0.88,vUv.x)*smoothstep(0.0,0.1,vUv.y)*smoothstep(1.0,0.9,vUv.y);
      float spot = step(0.985, h(floor(vUv*vec2(60.0,70.0)))); gl_FragColor = vec4(c*dim*(0.55+0.45*e)*(1.0-spot*0.6) + vec3(0.006,0.007,0.008), 1.0); }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), mat);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, zP); mesh.rotation.y = Math.PI; mesh.visible = false; scene.add(mesh);
  const m = { mesh, rtM, texMat, vcam: new THREE.PerspectiveCamera(), normal: new V3(0, 0, -1), point: new V3((x0 + x1) / 2, (y0 + y1) / 2, zP), active };
  MIRRORS.push(m); return m;
}
const _mr = { rp: new V3(), cp: new V3(), rot: new THREE.Matrix4(), look: new V3(), view: new V3(), tgt: new V3(), q: new THREE.Vector4(), plane: new THREE.Plane(), clip: new THREE.Vector4() };
function renderMirrors() {
  for (const m of MIRRORS) {
    if (!m.active()) { m.mesh.visible = false; continue; }
    const R = _mr, normal = m.normal;
    camera.updateMatrixWorld();
    R.rp.copy(m.point); R.cp.setFromMatrixPosition(camera.matrixWorld);
    R.view.subVectors(R.rp, R.cp);
    if (R.view.dot(normal) > 0) { m.mesh.visible = false; continue; }
    R.view.reflect(normal).negate().add(R.rp);
    R.rot.extractRotation(camera.matrixWorld);
    R.look.set(0, 0, -1).applyMatrix4(R.rot).add(R.cp);
    R.tgt.subVectors(R.rp, R.look).reflect(normal).negate().add(R.rp);
    const vc = m.vcam;
    vc.position.copy(R.view); vc.up.set(0, 1, 0).applyMatrix4(R.rot).reflect(normal); vc.lookAt(R.tgt);
    vc.near = camera.near; vc.far = camera.far; vc.updateMatrixWorld();
    vc.projectionMatrix.copy(camera.projectionMatrix);
    m.texMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    m.texMat.multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    R.plane.setFromNormalAndCoplanarPoint(normal, R.rp).applyMatrix4(vc.matrixWorldInverse);
    R.clip.set(R.plane.normal.x, R.plane.normal.y, R.plane.normal.z, R.plane.constant);
    const pm = vc.projectionMatrix.elements;
    R.q.x = (Math.sign(R.clip.x) + pm[8]) / pm[0]; R.q.y = (Math.sign(R.clip.y) + pm[9]) / pm[5]; R.q.z = -1; R.q.w = (1 + pm[10]) / pm[14];
    R.clip.multiplyScalar(2 / R.clip.dot(R.q));
    pm[2] = R.clip.x; pm[6] = R.clip.y; pm[10] = R.clip.z + 1 - 0.003; pm[14] = R.clip.w;
    m.mesh.visible = false;
    const cur = renderer.getRenderTarget();
    renderer.setRenderTarget(m.rtM); renderer.clear(); renderer.render(scene, vc);
    renderer.setRenderTarget(cur);
    m.mesh.visible = true;
  }
}

/* ---------------- montaje ---------------- */
function buildExtras(FN) {
  buildExtraMaterials();
  buildBasement(FN);
  buildRosarioFlat(FN);
  buildElevatorCab(0, 'bajo');
  XW.cabs.bajo.col = WORLD.elevCol0;
  buildElevatorCab((TOP + 1) * H, 'roof');
  buildRoof();
  buildPuzzles();
  buildNeighborDoors();
  for (const n of [...XW.bsZone]) n.zoneDoor = ROOMDOORS['0A'];
  for (const n of XW.rosZone) n.zoneDoor = ROOMDOORS['0B'];
}

/* ---------------- animación por fotograma ---------------- */
function updateExtras(dt, t) {
  for (const s of XW.sheets) { s.m.rotation.x = Math.sin(t * s.sp + s.ph) * 0.12 + Math.sin(t * 2.3 * s.sp + s.ph * 2) * 0.04; s.m.rotation.y = Math.sin(t * 0.5 + s.ph) * 0.05; }
  for (const k in XW.cabs) {
    const c = XW.cabs[k];
    if (Math.abs(c.open - c.target) > 0.001) { c.open += Math.sign(c.target - c.open) * Math.min(Math.abs(c.target - c.open), dt / 0.9); }
    const e = c.open * c.open * (3 - 2 * c.open);
    c.L.position.x = 2.0 - e * 0.47; c.R.position.x = 2.5 + e * 0.47;
    if (c.col) c.col.on = c.open < 0.6;
  }
  if (XW.chestLid) { const tg = ST.chest2A ? 1.75 : 0; XW.chestA += (tg - XW.chestA) * Math.min(1, dt * 3); XW.chestLid.rotation.z = XW.chestA; }
  if (XW.drawer4D) { const tg = ST.drawer4D ? -0.28 : 0; XW.drawer4D.position.z += (tg - XW.drawer4D.position.z) * Math.min(1, dt * 5); }
  if (XW.sheetT >= 0 && XW.sheetT < 1) {
    XW.sheetT = Math.min(1, XW.sheetT + dt / 0.55); const k = XW.sheetT * XW.sheetT, s = XW.mirrorSheet;
    s.position.y = 4 * H + 2.16 - k * 2.0; s.position.z = 3.86 - k * 0.5; s.rotation.x = -k * 1.35;
  }
  if (XW.candleBs) XW.candleBs.scale.y = 0.8 + Math.random() * 0.5;
}

/* ---------------- recibidores de los vecinos (lo que se ve al abrir) ---------------- */
function buildNeighborDoors() {
  const vest = (xc, y, zw, dir, lit) => {
    const z0 = zw + dir * 0.075, z1 = zw + dir * 2.2, a = Math.min(z0, z1), b = Math.max(z0, z1);
    box(M.parquet, xc - 0.85, xc + 0.85, y - 0.2, y, a, b, { faces: '+y' });
    box(M.ceiling, xc - 0.85, xc + 0.85, y + H - 0.22, y + H - 0.2, a, b, { faces: '-y' });
    box(M.wallpaper2, xc - 0.85, xc - 0.84, y, y + H - 0.2, a, b, { faces: '+x' }); box(M.wallpaper2, xc + 0.84, xc + 0.85, y, y + H - 0.2, a, b, { faces: '-x' });
    box(M.wallpaper2, xc - 0.85, xc + 0.85, y, y + H - 0.2, dir > 0 ? b - 0.01 : a, dir > 0 ? b : a + 0.01, { faces: dir > 0 ? '-z' : '+z' });
    box(M.woodPlain, xc - 0.85, xc + 0.85, y, y + 0.1, dir > 0 ? b - 0.03 : a, dir > 0 ? b - 0.01 : a + 0.03, { faces: dir > 0 ? '-z' : '+z' });
    if (lit) addLight(xc + 0.4, y + 0.9, zw + dir * 1.9, 0xffa050, 3.4, { i: 0.9, band: [y - 0.1, y + 3], group: 'misc', flick: 0.3 });
  };
  vest(-8.5, 2 * H, -1.925, 1, false);
  vest(-8.5, H, -4.075, -1, true);
  vest(-1.5, 3 * H, -4.075, -1, false);   // 3ºB (Marisa)
  for (const f of [3, 4, 6]) vest(-8.5, f * H, -4.075, -1, false);   // pisos A donde se mete Rosario
  vest(-1.5, 5 * H, -4.075, -1, true);    // 5ºB (Ernesto)
  // resplandor de velas por debajo de la puerta del 1ºA
  const glow = ps1Mat(makeTex(16, 8, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,170,90,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false), { emissive: 0xa87040 });
  box(glow, -8.95, -8.05, H + 0.004, H + 0.006, -3.99, -3.82, { faces: '+y', fit: [0, 1, 1, 0] });
  addLight(-8.5, H + 0.15, -3.85, 0xffa050, 1.4, { i: 0.6, band: [H - 0.1, H + 1], group: 'misc', flick: 0.3 });
}
