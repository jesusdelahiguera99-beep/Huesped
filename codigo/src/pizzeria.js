/* =====================================================================
   BLOQUE 13 — la pizzería «Bella Napoli» (el principio del juego).
   Todo hecho por código: texturas dibujadas en canvas y muebles con piezas.
   El local está apartado del edificio (x ≈ 100), en su propio sitio.
   ===================================================================== */
const PZ = { x0: 100, x1: 108.5, z0: -3.2, z1: 3.2, y: 0 };

/* ---------------- texturas ---------------- */
function pzTex() {
  const rnd2 = (a, b) => a + Math.random() * (b - a);
  // suelo de baldosas rojas y crema en damero, gastadas
  T.pzFloor = makeTex(128, 128, (g, w, h) => {
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const red = (i + j) % 2 === 0; const v = rnd2(-10, 10);
      g.fillStyle = red ? `rgb(${150 + v},${48 + v * 0.5},${38 + v * 0.4})` : `rgb(${214 + v},${200 + v},${170 + v})`;
      g.fillRect(i * s, j * s, s, s);
    }
    g.fillStyle = 'rgba(60,50,40,0.55)'; for (let i = 0; i <= n; i++) { g.fillRect(i * s - 1, 0, 2, h); g.fillRect(0, i * s - 1, w, 2); }
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,30,20' : '255,245,230'},${rnd2(0.03, 0.12)})`; g.fillRect(rnd2(0, w), rnd2(0, h), rnd2(1, 3), rnd2(1, 3)); }
  });
  // azulejo blanco de cocina, 15x15, con juntas grises y alguna mancha
  T.pzTile = makeTex(128, 128, (g, w, h) => {
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = rnd2(-8, 6); g.fillStyle = `rgb(${232 + v},${232 + v},${222 + v})`; g.fillRect(i * s, j * s, s, s); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(i * s + 3, j * s + 3, s * 0.4, 2); }
    g.fillStyle = 'rgb(150,148,138)'; for (let i = 0; i <= n; i++) { g.fillRect(i * s - 1, 0, 2, h); g.fillRect(0, i * s - 1, w, 2); }
    for (let k = 0; k < 6; k++) { const x = rnd2(0, w), y = rnd2(0, h), r = rnd2(4, 12); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(150,120,60,0.25)'); gr.addColorStop(1, 'rgba(150,120,60,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
  // pared pintada de arriba: crema con una franja tricolor
  T.pzPaint = makeTex(128, 128, (g, w, h) => {
    g.fillStyle = 'rgb(222,206,170)'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 1400; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '120,100,70' : '255,250,235'},${rnd2(0.03, 0.09)})`; g.fillRect(rnd2(0, w), rnd2(0, h), 2, 2); }
  });
  // acero inoxidable cepillado
  T.pzSteel = makeTex(128, 128, (g, w, h) => {
    g.fillStyle = 'rgb(168,172,174)'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,64,68'},${rnd2(0.02, 0.08)})`; g.fillRect(0, y, w, 1); }
    for (let k = 0; k < 20; k++) { g.fillStyle = 'rgba(80,70,60,0.12)'; g.fillRect(rnd2(0, w), rnd2(0, h), rnd2(6, 20), rnd2(2, 6)); }
  });
  // ladrillo refractario del horno: más claro y anaranjado, con hollín arriba
  T.pzBrick = makeTex(128, 128, (g, w, h) => {
    const bh = 16, bw = 32;
    g.fillStyle = 'rgb(120,100,84)'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2, y = r * bh, v = rnd2(-18, 18);
      g.fillStyle = `rgb(${176 + v},${96 + v * 0.6},${60 + v * 0.4})`; g.fillRect(x + 2, y + 2, bw - 3, bh - 3);
      g.fillStyle = `rgba(0,0,0,${rnd2(0, 0.15)})`; g.fillRect(x + 2, y + 2, bw - 3, bh - 3);
    }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(20,14,10,0.45)'); gr.addColorStop(0.5, 'rgba(20,14,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  // la boca del horno: brasas y la pizza dentro
  T.pzFire = makeTex(64, 32, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h, 2, w / 2, h, w * 0.6); gr.addColorStop(0, '#ffd27a'); gr.addColorStop(0.35, '#ff7a1a'); gr.addColorStop(0.8, '#5a1606'); gr.addColorStop(1, '#120402');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,${rnd2(150, 230) | 0},60,${rnd2(0.4, 0.9)})`; g.fillRect(rnd2(4, w - 4), rnd2(h * 0.6, h - 2), 2, 1); }
  }, false);
  // pizarra con la carta (en pesetas)
  T.pzMenu = makeTex(256, 160, (g, w, h) => {
    g.fillStyle = '#5a3a22'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d2420'; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = 'rgba(255,255,255,0.05)'; for (let k = 0; k < 30; k++) g.fillRect(rnd2(8, w - 8), rnd2(8, h - 8), rnd2(10, 40), 2);
    g.fillStyle = '#f0ecd8'; g.font = 'bold 18px serif'; g.textAlign = 'center'; g.fillText('PIZZAS', w / 2, 28);
    g.font = '12px monospace'; g.textAlign = 'left';
    const L = [['Margarita', '650'], ['Napolitana', '750'], ['Cuatro quesos', '850'], ['Barbacoa', '900'], ['Bella Napoli', '950'], ['Calzone', '850']];
    L.forEach(([a, b], i) => { g.fillText(a, 18, 52 + i * 16); g.textAlign = 'right'; g.fillText(b + ' pts', w - 18, 52 + i * 16); g.textAlign = 'left'; });
    g.fillStyle = '#e8b04a'; g.font = 'italic 11px serif'; g.textAlign = 'center'; g.fillText('Reparto a domicilio hasta la 1:00', w / 2, h - 12);
  }, false);
  // rótulo luminoso
  T.pzSign = makeTex(256, 48, (g, w, h) => {
    g.fillStyle = '#140808'; g.fillRect(0, 0, w, h);
    g.font = 'bold italic 26px serif'; g.textAlign = 'center'; g.fillStyle = '#ff5a3c'; g.shadowColor = '#ff3a1c'; g.shadowBlur = 8; g.fillText('Bella Napoli', w / 2, 32);
    g.shadowBlur = 0; g.fillStyle = '#2f9a4a'; g.fillRect(20, 40, 70, 3); g.fillStyle = '#f0f0e0'; g.fillRect(93, 40, 70, 3); g.fillStyle = '#c8282a'; g.fillRect(166, 40, 70, 3);
  }, false);
  // tablón con los tiques de los pedidos
  T.pzTickets = makeTex(160, 112, (g, w, h) => {
    g.fillStyle = '#a07a50'; g.fillRect(0, 0, w, h); for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(60,40,20,${rnd2(0.05, 0.2)})`; g.fillRect(rnd2(0, w), rnd2(0, h), 3, 2); }
    const tk = (x, y, r, lines, hi) => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = hi ? '#fff6d8' : '#eae4d0'; g.fillRect(-20, -24, 40, 48); g.fillStyle = '#333'; g.font = '6px monospace'; lines.forEach((l, i) => g.fillText(l, -17, -14 + i * 8)); g.fillStyle = '#c03030'; g.beginPath(); g.arc(0, -21, 2, 0, 7); g.fill(); g.restore(); };
    tk(26, 34, -0.1, ['C/ Alcalá', '1 margar.', 'PAGADO']);
    tk(70, 30, 0.08, ['Pza. Elíptica', '2 barbac.', '23:55']);
    tk(118, 36, -0.05, ['C/ Toledo', '1 4quesos', '00:12']);
    tk(48, 80, 0.06, ['BLOQUE 13', '6º B', '1 margar.', '00:41'], true);
    tk(100, 82, -0.12, ['Moratalaz', '1 calzone', 'ANULADO']);
  }, false);
  // póster de Nápoles (dibujado, ilustración simple)
  T.pzPoster = makeTex(96, 128, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.6); sky.addColorStop(0, '#f0a050'); sky.addColorStop(1, '#f6d8a0'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a6a80'; g.beginPath(); g.moveTo(10, 72); g.lineTo(46, 30); g.lineTo(58, 36); g.lineTo(86, 72); g.fill();   // el Vesubio
    g.fillStyle = '#3a6a9a'; g.fillRect(0, 72, w, 30); g.fillStyle = '#e8e0c8'; for (let i = 0; i < 7; i++) g.fillRect(6 + i * 13, 64 - (i % 3) * 4, 9, 10 + (i % 3) * 4);
    g.fillStyle = '#c03028'; g.font = 'bold 16px serif'; g.textAlign = 'center'; g.fillText('NAPOLI', w / 2, 120);
    g.strokeStyle = '#f0e8d0'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  }, false);
  // calendario de 1998 con una chica en bici (de una panadería del barrio)
  T.pzCal = makeTex(64, 96, (g, w, h) => {
    g.fillStyle = '#f2ece0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7aa0b8'; g.fillRect(4, 4, w - 8, 40); g.fillStyle = '#c8a070'; g.fillRect(4, 34, w - 8, 10);
    g.fillStyle = '#222'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText('NOVIEMBRE 1998', w / 2, 54);
    g.font = '5px monospace'; for (let i = 0; i < 30; i++) { g.fillStyle = i === 12 ? '#c02020' : '#444'; g.fillText(String(i + 1), 9 + (i % 7) * 7.5, 64 + Math.floor(i / 7) * 7); }
    g.fillStyle = '#555'; g.font = '5px sans-serif'; g.fillText('Panadería Hnos. Ruiz', w / 2, h - 4);
  }, false);
  // cartón de las cajas de pizza (cerradas, apiladas)
  T.pzBox = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#c9a670'; g.fillRect(0, 0, w, h); for (let k = 0; k < 200; k++) { g.fillStyle = `rgba(120,90,50,${rnd2(0.05, 0.15)})`; g.fillRect(rnd2(0, w), rnd2(0, h), 2, 1); }
    g.fillStyle = '#b02a20'; g.beginPath(); g.arc(w / 2, h / 2, 18, 0, 7); g.fill(); g.fillStyle = '#f4ecd8'; g.font = 'bold 7px serif'; g.textAlign = 'center'; g.fillText('BELLA', w / 2, h / 2 - 1); g.fillText('NAPOLI', w / 2, h / 2 + 8);
  }, false);
  // sacos de harina
  T.pzSack = makeTex(64, 64, (g, w, h) => { g.fillStyle = '#e4dcc8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(150,140,120,0.15)'; g.fillRect(0, y, w, 1); } g.fillStyle = '#3a5a9a'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('HARINA', w / 2, 30); g.font = '6px sans-serif'; g.fillText('25 kg · tipo 00', w / 2, 40); }, false);
  // latas de tomate
  T.pzCan = makeTex(32, 32, (g, w, h) => { g.fillStyle = '#b8b8b0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c42a22'; g.fillRect(0, 7, w, 18); g.fillStyle = '#2a8a3a'; g.fillRect(0, 14, w, 3); g.fillStyle = '#fff2d0'; g.font = 'bold 6px sans-serif'; g.textAlign = 'center'; g.fillText('POMODORO', w / 2, 13); }, false);
  // escaparate: la calle de noche al otro lado del cristal (Madrid, 1998)
  T.pzStreet = makeTex(128, 96, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0a0d18'); sky.addColorStop(0.55, '#18202e'); sky.addColorStop(0.56, '#2a2620'); sky.addColorStop(1, '#14120e'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1a1c24'; g.fillRect(0, 10, 44, 44); g.fillRect(80, 4, 48, 50);
    for (let k = 0; k < 18; k++) { g.fillStyle = Math.random() < 0.3 ? '#d8b060' : '#2a2c34'; g.fillRect(4 + (k % 5) * 8, 14 + Math.floor(k / 5) * 10, 4, 5); }
    for (let k = 0; k < 18; k++) { g.fillStyle = Math.random() < 0.25 ? '#c89850' : '#262830'; g.fillRect(84 + (k % 5) * 8, 8 + Math.floor(k / 5) * 11, 4, 6); }
    g.fillStyle = '#e8b050'; g.beginPath(); g.arc(62, 30, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(232,176,80,0.15)'; g.beginPath(); g.arc(62, 30, 12, 0, 7); g.fill(); g.fillStyle = '#333'; g.fillRect(61, 31, 2, 24);
    g.fillStyle = '#5a1a14'; g.fillRect(20, 62, 22, 9); g.fillStyle = '#222'; g.beginPath(); g.arc(24, 72, 3, 0, 7); g.arc(38, 72, 3, 0, 7); g.fill();   // la moto de reparto, aparcada
  }, false);
}

function pzTex2() {
  const rnd2 = (a, b) => a + Math.random() * (b - a);
  // mosaico de la cúpula del horno: teselas pequeñas en tonos tierra, con alguna dorada
  T.pzMosaic = makeTex(128, 128, (g, w, h) => {
    g.fillStyle = '#3a2a20'; g.fillRect(0, 0, w, h); const s = 8;
    const pal = ['#a8482a', '#b85a30', '#8a3a24', '#c87a3a', '#d8a050', '#6a2a1c', '#e8c070'];
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { g.fillStyle = pal[(Math.random() * (Math.random() < 0.08 ? 7 : 6)) | 0]; g.fillRect(x + 1, y + 1, s - 2, s - 2); }
  });
  // acera de Madrid: losetas grises de cuadritos
  T.pzWalk = makeTex(128, 128, (g, w, h) => {
    g.fillStyle = '#7a7872'; g.fillRect(0, 0, w, h); const s = 32;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { const v = rnd2(-10, 10); g.fillStyle = `rgb(${130 + v},${128 + v},${120 + v})`; g.fillRect(x + 1, y + 1, s - 2, s - 2);
      g.fillStyle = 'rgba(70,68,62,0.35)'; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) g.fillRect(x + 4 + a * 7, y + 4 + b * 7, 4, 4); }
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(30,28,24,${rnd2(0.1, 0.3)})`; g.fillRect(rnd2(0, w), rnd2(0, h), rnd2(2, 8), rnd2(2, 6)); }
  });
  // asfalto
  T.pzRoad = makeTex(128, 128, (g, w, h) => { g.fillStyle = '#2c2c2e'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2500; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '200,200,200' : '0,0,0'},${rnd2(0.03, 0.12)})`; g.fillRect(rnd2(0, w), rnd2(0, h), 1, 1); } g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(rnd2(0, w), 0, 6, h); });
  // fachada de enfrente: ladrillo visto oscuro, de noche
  T.pzFacade = makeTex(128, 128, (g, w, h) => { g.fillStyle = '#4a3428'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = -8; x < w; x += 16) { const v = rnd2(-10, 10); g.fillStyle = `rgb(${92 + v},${60 + v * 0.6},${46 + v * 0.5})`; g.fillRect(x + ((y / 8) % 2) * 8 + 1, y + 1, 14, 6); } });
  // persiana metálica de un local cerrado
  T.pzShutter = makeTex(64, 64, (g, w, h) => { for (let y = 0; y < h; y += 4) { g.fillStyle = y % 8 ? '#6a6e70' : '#8a8e90'; g.fillRect(0, y, w, 4); } g.fillStyle = 'rgba(40,30,30,0.5)'; g.font = 'bold 9px sans-serif'; g.fillText('SE ALQUILA', 4, 34); });
  // letrero de azulejo del horno
  T.pzOvenName = makeTex(128, 24, (g, w, h) => { g.fillStyle = '#f0e8d4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a5aa0'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = '#2a5aa0'; g.font = 'bold 14px serif'; g.textAlign = 'center'; g.fillText('BELLA NAPOLI', w / 2, 17); }, false);
  // cartel colgado de la puerta (por dentro se lee CERRADO: por fuera pone ABIERTO)
  T.pzClosed = makeTex(64, 24, (g, w, h) => { g.fillStyle = '#f4f0e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b02020'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('CERRADO', w / 2, 17); }, false);
  T.pzPush = makeTex(48, 16, (g, w, h) => { g.fillStyle = '#e8e0c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText('TIRE', w / 2, 12); }, false);
}
function pzLathe(mat, pts, x, y, z, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 18);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.frustumCulled = false; scene.add(m); return m;
}

/* ---------------- montaje ---------------- */
function buildPizzeria() {
  pzTex(); pzTex2();
  const { x0, x1, z0, z1, y } = PZ;
  const Mf = ps1Mat(T.pzFloor, { tile: 0.9 }), Mt = ps1Mat(T.pzTile, { tile: 1.6 }), Mp = ps1Mat(T.pzPaint, { tile: 1.0 }), Ms = ps1Mat(T.pzSteel, { tile: 1.2 });
  const Mb = ps1Mat(T.pzBrick, { tile: 1.4 }), Mfire = ps1Mat(T.pzFire, { emissive: 0xffffff }), Mw = M.woodDark || M.woodPlain, Mbox = ps1Mat(T.pzBox);
  M.pzSteel = Ms;
  // sala: suelo de damero, azulejo blanco hasta 1,4 m y pintura arriba
  room(x0, x1, z0, z1, y, { floor: Mf, wall: { split: 1.4, lo: Mt, hi: Mp }, ceil: M.ceiling, surf: 'stone', noSkirt: true,
    holes: { s: [{ a: x0 + 0.8, b: x0 + 1.9, top: 2.2 }, { a: x0 + 2.4, b: x0 + 6.4, sill: 0.7, top: 2.3 }] } });
  { // puerta de vaivén de la cocina al almacén: chapa de acero, ojo de buey y placa de patadas
    const dz0 = -0.85, dz1 = 0.15, dx = x1 - 0.02;
    box(Ms, dx - 0.04, dx, y, y + 2.08, dz0, dz1, { faces: '-x' });
    box(ps1Mat(T.pzSteel, { tile: 1.2, color: 0x7a7e80 }), dx - 0.05, dx - 0.04, y + 0.02, y + 0.35, dz0 + 0.05, dz1 - 0.05, { faces: '-x' });
    cyl(Ms, dx - 0.05, y + 1.5, (dz0 + dz1) / 2, 0.17, 0.03, 'x', 16); cyl(ps1Mat(T.white, { color: 0x101418, emissive: 0x05070a }), dx - 0.065, y + 1.5, (dz0 + dz1) / 2, 0.13, 0.01, 'x', 16);
    box(M.dark, dx - 0.06, dx, y + 2.08, y + 2.14, dz0 - 0.05, dz1 + 0.05); box(M.dark, dx - 0.06, dx, y, y + 2.14, dz0 - 0.06, dz0); box(M.dark, dx - 0.06, dx, y, y + 2.14, dz1, dz1 + 0.06);
  }
  // escaparate y puerta de cristal (perfiles de aluminio); detrás, la calle de verdad
  collider(x0 + 0.6, x0 + 6.8, y, y + 2.8, z1 + 0.05, z1 + 0.1);
  for (const xa of [x0 + 0.8, x0 + 1.9, x0 + 2.4, x0 + 4.4, x0 + 6.4]) box(Ms, xa - 0.035, xa + 0.035, y, y + 2.3, z1 - 0.04, z1 + 0.05);
  box(Ms, x0 + 2.4, x0 + 6.4, y + 0.66, y + 0.72, z1 - 0.06, z1 + 0.05); box(Ms, x0 + 2.4, x0 + 6.4, y + 2.26, y + 2.32, z1 - 0.06, z1 + 0.05);
  // puerta: marco de aluminio, tirador vertical, pegatina TIRE y el cartel colgado
  box(Ms, x0 + 0.8, x0 + 1.9, y + 2.14, y + 2.22, z1 - 0.04, z1 + 0.05); box(Ms, x0 + 0.8, x0 + 1.9, y, y + 0.12, z1 - 0.04, z1 + 0.05);
  box(Ms, x0 + 0.8, x0 + 1.9, y + 1.0, y + 1.06, z1 - 0.03, z1 + 0.04);
  cyl(ps1Mat(T.white, { color: 0xc8b070 }), x0 + 1.72, y + 1.05, z1 - 0.1, 0.018, 0.9, 'y', 8);
  box(Ms, x0 + 1.70, x0 + 1.74, y + 0.62, y + 0.66, z1 - 0.1, z1 - 0.03); box(Ms, x0 + 1.70, x0 + 1.74, y + 1.46, y + 1.5, z1 - 0.1, z1 - 0.03);
  box(ps1Mat(T.pzPush), x0 + 1.55, x0 + 1.67, y + 1.16, y + 1.2, z1 - 0.032, z1 - 0.03, { faces: '-z', fit: [0, 0, 1, 1] });
  box(ps1Mat(T.pzClosed), x0 + 1.15, x0 + 1.55, y + 1.55, y + 1.7, z1 - 0.05, z1 - 0.045, { faces: '-z', fit: [0, 0, 1, 1] });
  box(M.dark, x0 + 1.3, x0 + 1.31, y + 1.7, y + 1.85, z1 - 0.05, z1 - 0.045); box(M.dark, x0 + 1.39, x0 + 1.40, y + 1.7, y + 1.85, z1 - 0.05, z1 - 0.045);
  // rótulo luminoso (por fuera, encima del escaparate)
  box(ps1Mat(T.pzSign, { emissive: 0xffffff }), x0 + 2.8, x0 + 6.0, y + 2.4, y + 2.75, z1 + 0.16, z1 + 0.18, { faces: '+z', fit: [0, 0, 1, 1] });
  // ---- la calle (de verdad: acera, bordillo, calzada, coches aparcados, farola y la fachada de enfrente) ----
  const sx0 = x0 - 25, sx1 = x1 + 25, zs = z1 + 0.12;
  const FK = { fogK: 0.3 }, Mwk = ps1Mat(T.pzWalk, { tile: 0.8, ...FK }), Mrd = ps1Mat(T.pzRoad, { tile: 0.5, ...FK }), Mfc = ps1Mat(T.pzFacade, { tile: 0.6, ...FK });
  box(Mwk, sx0, sx1, y - 0.25, y - 0.04, zs, zs + 3.0, { faces: '+y' });
  box(ps1Mat(T.white, { color: 0x8a8880 }), sx0, sx1, y - 0.2, y - 0.04, zs + 3.0, zs + 3.15, { faces: '+y+z' });
  box(Mrd, sx0, sx1, y - 0.3, y - 0.2, zs + 3.15, zs + 8.6, { faces: '+y' });
  for (let xx = sx0; xx < sx1; xx += 4) box(ps1Mat(T.white, { color: 0xc8c8c0 }), xx, xx + 2, y - 0.199, y - 0.197, zs + 5.8, zs + 5.95, { faces: '+y' });
  box(ps1Mat(T.white, { color: 0x8a8880 }), sx0, sx1, y - 0.2, y - 0.04, zs + 8.6, zs + 8.75, { faces: '+y-z' });
  box(Mwk, sx0, sx1, y - 0.25, y - 0.04, zs + 8.75, zs + 11, { faces: '+y' });
  // fachada de enfrente: cuatro plantas con ventanas (algunas con luz) y locales con persiana
  const fz = zs + 11;
  box(Mfc, sx0, sx1, y - 0.25, y + 14, fz, fz + 0.3, { faces: '-z' });
  const Mwin = ps1Mat(T.white, { color: 0x16181e, ...FK }), Mlit = ps1Mat(T.white, { color: 0xe8c078, emissive: 0xc89850, fogK: 0.1 }), Mblu = ps1Mat(T.white, { color: 0x7090c8, emissive: 0x5070a8, fogK: 0.1 }), Msh = ps1Mat(T.pzShutter, FK);
  let k = 7;
  for (let xx = sx0 + 2; xx < sx1 - 2; xx += 3.2) {
    box(Msh, xx - 1.2, xx + 1.2, y - 0.04, y + 2.6, fz - 0.02, fz, { faces: '-z', fit: [0, 0, 1, 1] });
    for (let f = 1; f <= 4; f++) { k = (k * 37 + 11) % 101; const lit = k % 4 === 0, tv = k % 9 === 0; const wy = y + f * 3 + 0.4;
      box(lit ? Mlit : tv ? Mblu : Mwin, xx - 0.6, xx + 0.6, wy, wy + 1.5, fz - 0.03, fz - 0.01, { faces: '-z' });
      box(ps1Mat(T.white, { color: 0x6a6460, ...FK }), xx - 0.75, xx + 0.75, wy - 0.12, wy, fz - 0.15, fz - 0.01);   // alféizar
      if (k % 3 === 0) box(ps1Mat(T.white, { color: 0x8a7a60, ...FK }), xx - 0.62, xx + 0.62, wy + 0.6 + (k % 5) * 0.15, wy + 1.52, fz - 0.035, fz - 0.03, { faces: '-z' });   // persiana medio bajada
    }
  }
  // el edificio de la pizzería: fachada de ladrillo encima del local y locales cerrados a los lados
  const fzz = z1 + 0.1;
  box(Mfc, sx0, sx1, y + 2.4, y + 14, fzz, fzz + 0.05, { faces: '+z' });
  box(Mfc, sx0, x0 + 0.5, y - 0.04, y + 2.4, fzz, fzz + 0.05, { faces: '+z' }); box(Mfc, x0 + 6.8, sx1, y - 0.04, y + 2.4, fzz, fzz + 0.05, { faces: '+z' });
  box(ps1Mat(T.white, { color: 0x5a5450, ...FK }), x0 + 6.4, x0 + 6.8, y - 0.04, y + 2.4, fzz, fzz + 0.05, { faces: '+z' });
  box(ps1Mat(T.white, { color: 0x3a3634, ...FK }), sx0, sx1, y + 2.85, y + 3.0, fzz, fzz + 0.25);   // cornisa sobre los bajos
  for (let xx = sx0 + 2; xx < sx1 - 2; xx += 3.2) {
    if (xx > x0 - 1.5 && xx < x1 + 0.5) continue;
    box(Msh, xx - 1.2, xx + 1.2, y - 0.04, y + 2.5, fzz + 0.05, fzz + 0.07, { faces: '+z', fit: [0, 0, 1, 1] });
  }
  let k2 = 3;
  for (let xx = sx0 + 1.5; xx < sx1 - 1.5; xx += 3.2) for (let f = 1; f <= 3; f++) { k2 = (k2 * 37 + 11) % 101; const wy = y + f * 3 + 0.5;
    box(k2 % 5 === 0 ? Mlit : k2 % 11 === 0 ? Mblu : Mwin, xx - 0.6, xx + 0.6, wy, wy + 1.5, fzz + 0.05, fzz + 0.07, { faces: '+z' });
    box(ps1Mat(T.white, { color: 0x3a3e3a, ...FK }), xx - 0.8, xx + 0.8, wy - 0.08, wy, fzz + 0.05, fzz + 0.6);   // balconcillo
    for (let b2 = -0.75; b2 <= 0.76; b2 += 0.25) box(ps1Mat(T.white, { color: 0x2a2e2a, ...FK }), xx + b2 - 0.01, xx + b2 + 0.01, wy, wy + 0.9, fzz + 0.56, fzz + 0.58);
    box(ps1Mat(T.white, { color: 0x2a2e2a, ...FK }), xx - 0.8, xx + 0.8, wy + 0.88, wy + 0.92, fzz + 0.5, fzz + 0.6);
  }
  // farolas de sodio (una a cada lado del local) y otra en la acera de enfrente
  const Mpole = ps1Mat(T.white, { color: 0x3a3e3a, ...FK }), Mbulb = ps1Mat(T.white, { color: 0xffc070, emissive: 0xffa040, fogK: 0 });
  const farola = (lx, lz, dir) => { cyl(Mpole, lx, y + 2.2, lz, 0.06, 4.6); box(Mpole, lx - 0.03, lx + 0.03, y + 4.45, y + 4.52, Math.min(lz, lz + dir), Math.max(lz, lz + dir));
    box(Mbulb, lx - 0.15, lx + 0.15, y + 4.3, y + 4.42, lz + dir - 0.15, lz + dir + 0.15);
    const L = addLight(lx, y + 4.0, lz + dir, 0xffa050, 12, { i: 1.6, group: 'misc', band: [y - 1, y + 14] }); L.pri = 0.35; };
  farola(x0 + 8.2, zs + 2.75, 1.0); farola(x0 - 2.6, zs + 2.75, 1.0); farola(x0 + 3.0, zs + 8.9, -1.0);
  addLight(x0 + 4.0, y + 2.0, z1 + 1.2, 0xff5a3c, 3.0, { i: 0.5, group: 'misc', band: [y - 1, y + 4] });   // el rótulo tiñe la acera de rojo
  // la moto de reparto aparcada en la acera, con su cajón de Bella Napoli
  { const g = new THREE.Group(), red = ps1Mat(T.white, { color: 0xa82a20 }), blk = ps1Mat(T.white, { color: 0x1a1a1a }), chr = M.pzSteel;
    g.add(boxMesh(red, -0.12, 0.12, 0.25, 0.55, -0.55, 0.45)); g.add(boxMesh(red, -0.14, 0.14, 0.2, 0.75, 0.45, 0.62));
    g.add(boxMesh(blk, -0.13, 0.13, 0.55, 0.65, -0.5, 0.1)); g.add(boxMesh(chr, -0.3, 0.3, 1.05, 1.08, 0.55, 0.6)); g.add(boxMesh(chr, -0.02, 0.02, 0.6, 1.05, 0.55, 0.6));
    for (const zz of [-0.55, 0.6]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 12), blk); w.rotation.z = Math.PI / 2; w.position.set(0, 0.2, zz); g.add(w); }
    const bx = boxMesh(ps1Mat(T.pzBox), -0.25, 0.25, 0.65, 1.1, -0.75, -0.25); g.add(bx);
    g.position.set(x0 + 5.0, y - 0.04, zs + 2.2); g.rotation.y = Math.PI / 2 + 0.15; g.traverse(o => o.frustumCulled = false); scene.add(g); }
  // un coche aparcado al otro lado y otro en este
  const car = (cx, cz, col, rot) => { const g = new THREE.Group(), body = ps1Mat(T.white, { color: col }), glass = ps1Mat(T.white, { color: 0x101820, emissive: 0x05080c }), blk = ps1Mat(T.white, { color: 0x151515 });
    g.add(boxMesh(body, -0.8, 0.8, 0.25, 0.85, -1.8, 1.8)); g.add(boxMesh(body, -0.75, 0.75, 0.85, 1.35, -0.9, 0.9)); g.add(boxMesh(glass, -0.76, 0.76, 0.9, 1.3, -0.85, 0.85));
    for (const [wx, wz] of [[-0.75, -1.2], [0.75, -1.2], [-0.75, 1.2], [0.75, 1.2]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12), blk); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.3, wz); g.add(w); }
    g.add(boxMesh(ps1Mat(T.white, { color: 0xffe0a0, emissive: 0x2a2010 }), -0.7, -0.4, 0.55, 0.7, 1.8, 1.81)); g.add(boxMesh(ps1Mat(T.white, { color: 0xffe0a0, emissive: 0x2a2010 }), 0.4, 0.7, 0.55, 0.7, 1.8, 1.81));
    g.position.set(cx, y - 0.2, cz); g.rotation.y = rot; g.traverse(o => o.frustumCulled = false); scene.add(g); };
  car(x0 + 1.6, zs + 4.15, 0x8a2a24, Math.PI / 2); car(x0 + 9.5, zs + 7.6, 0x3a4a6a, -Math.PI / 2);
  // contenedor de basura verde
  solid(ps1Mat(T.white, { color: 0x2a5a32 }), x0 - 1.8, x0 - 0.6, y - 0.04, y + 1.2, zs + 1.6, zs + 2.6);
  // ---- mostrador (madera con encimera de acero) ----
  const cz = 0.55;
  solid(M.woodPlain, x0 + 0.15, x0 + 6.0, y, y + 1.0, cz, cz + 0.55);
  box(Mt, x0 + 0.15, x0 + 6.0, y + 0.1, y + 1.0, cz + 0.551, cz + 0.556, { faces: '+z' });   // frente alicatado
  box(Ms, x0 + 0.1, x0 + 6.05, y + 1.0, y + 1.05, cz - 0.05, cz + 0.6);
  box(M.dark, x0 + 0.15, x0 + 6.0, y, y + 0.1, cz + 0.55, cz + 0.57, { faces: '+z' });
  // caja registradora
  box(M.dark, x0 + 1.0, x0 + 1.45, y + 1.05, y + 1.22, cz + 0.05, cz + 0.45); box(M.dark, x0 + 1.05, x0 + 1.4, y + 1.22, y + 1.36, cz + 0.1, cz + 0.22);
  box(ps1Mat(T.white, { color: 0x4a9a5a, emissive: 0x0e3a18 }), x0 + 1.1, x0 + 1.35, y + 1.26, y + 1.32, cz + 0.095, cz + 0.1, { faces: '-z' });
  // pila de cajas de pizza vacías y un pincho con tiques
  for (let i = 0; i < 6; i++) box(Mbox, x0 + 4.2, x0 + 4.62, y + 1.05 + i * 0.045, y + 1.09 + i * 0.045, cz + 0.08, cz + 0.5, { fitFaces: { '+y': [0, 0, 1, 1] } });
  // ---- cocina: horno de leña al fondo (base de ladrillo, cúpula de mosaico, boca en arco y chimenea) ----
  const ox0 = x0 + 2.55, ox1 = x0 + 4.85, oz0 = z0 + 0.05, oz1 = z0 + 1.45, ocx = (ox0 + ox1) / 2, ocz = oz0 + 0.75;
  solid(Mb, ox0, ox1, y, y + 0.95, oz0, oz1);
  box(M.dark, ocx - 0.55, ocx + 0.55, y + 0.12, y + 0.7, oz1 - 0.6, oz1 + 0.001, { faces: '+z' });                 // hueco de la leña
  const Mlog = ps1Mat(T.woodPlain, { color: 0x7a5a3a }); for (let i = 0; i < 5; i++) cyl(Mlog, ocx - 0.4 + i * 0.2, y + 0.2 + (i % 2) * 0.16, oz1 - 0.3, 0.07, 0.5, 'z', 7);
  box(Ms, ox0 - 0.05, ox1 + 0.05, y + 0.95, y + 1.0, oz0, oz1 + 0.2);                                              // encimera del horno
  // cúpula
  const dome = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; dome.push([Math.cos(a) * 1.0, Math.sin(a) * 1.0]); }
  pzLathe(ps1Mat(T.pzMosaic, { tile: 2.0 }), dome, ocx, y + 1.0, ocz, 1.05, 0.72, 0.72);
  // frente con la boca en arco (pieza recortada y con grosor)
  const sh = new THREE.Shape(); sh.moveTo(-0.95, 0); sh.lineTo(0.95, 0); sh.lineTo(0.95, 0.62); sh.quadraticCurveTo(0.95, 0.9, 0.6, 0.95); sh.lineTo(-0.6, 0.95); sh.quadraticCurveTo(-0.95, 0.9, -0.95, 0.62); sh.lineTo(-0.95, 0);
  const hole = new THREE.Path(); hole.moveTo(-0.32, 0.08); hole.lineTo(0.32, 0.08); hole.lineTo(0.32, 0.3); hole.absarc(0, 0.3, 0.32, 0, Math.PI, false); hole.lineTo(-0.32, 0.08); sh.holes.push(hole);
  const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false, curveSegments: 10 });
  const front = new THREE.Mesh(fg, Mb); front.position.set(ocx, y + 1.0, ocz + 0.6); front.frustumCulled = false; scene.add(front);
  const ring = new THREE.Shape(); ring.absarc(0, 0.3, 0.42, 0, Math.PI, false); ring.lineTo(-0.32, 0.3); ring.absarc(0, 0.3, 0.32, Math.PI, 0, true); ring.lineTo(0.42, 0.3);
  const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.05, bevelEnabled: false, curveSegments: 10 }), ps1Mat(T.pzBrick, { tile: 2.4, color: 0x9a5a3a }));
  rm.position.set(ocx, y + 1.0, ocz + 0.76); rm.frustumCulled = false; scene.add(rm);
  box(ps1Mat(T.pzOvenName), ocx - 0.45, ocx + 0.45, y + 1.78, y + 1.9, ocz + 0.761, ocz + 0.765, { faces: '+z', fit: [0, 0, 1, 1] });
  // dentro: el fuego al fondo y las brasas en el suelo del horno
  box(M.dark, ocx - 0.5, ocx + 0.5, y + 1.0, y + 1.6, ocz - 0.3, ocz + 0.6, { faces: '+z+y-x+x' });
  box(Mfire, ocx - 0.5, ocx + 0.5, y + 1.02, y + 1.5, ocz - 0.28, ocz - 0.27, { faces: '+z', fit: [0, 0, 1, 1] });
  box(ps1Mat(T.white, { color: 0xff8a3a, emissive: 0xc04010 }), ocx - 0.35, ocx + 0.1, y + 1.0, y + 1.03, ocz - 0.25, ocz + 0.1);
  collider(ox0, ox1, y, y + 1.8, oz0, oz1 + 0.15);
  // chimenea de acero que sube del frente al techo
  cyl(Ms, ocx, y + 2.15, ocz + 0.45, 0.13, 1.3); box(Ms, ocx - 0.3, ocx + 0.3, y + 1.6, y + 1.66, ocz + 0.25, ocz + 0.7);
  PZ.ovenFire = [];
  const peel = new THREE.Group(); peel.add(boxMesh(Mw, -0.015, 0.015, 0, 1.4, -0.015, 0.015)); peel.add(boxMesh(Ms, -0.18, 0.18, 1.4, 1.75, -0.006, 0.006));
  peel.position.set(ox1 + 0.15, y, oz1 - 0.1); peel.rotation.z = -0.12; scene.add(peel);   // la pala, apoyada
  PZ.ovenLight = addLight(ocx, y + 1.25, oz1 + 0.6, 0xff8a3a, 4.0, { i: 1.0, band: [y - 0.1, y + 3], group: 'misc', flick: 0.3 }); PZ.ovenLight.pri = 0.2;
  // ---- mesa de preparar (acero) con la masa y los ingredientes ----
  solid(Ms, x0 + 0.12, x0 + 0.85, y + 0.85, y + 0.9, z0 + 0.2, z0 + 2.6); for (const zz of [z0 + 0.25, z0 + 2.5]) for (const xx of [x0 + 0.17, x0 + 0.8]) box(Ms, xx - 0.025, xx + 0.025, y, y + 0.85, zz - 0.025, zz + 0.025);
  box(Ms, x0 + 0.12, x0 + 0.85, y + 0.25, y + 0.28, z0 + 0.2, z0 + 2.6);
  PZ.prep = new V3(x0 + 0.5, y + 0.9, z0 + 1.3);
  // estanterías con latas y sacos de harina (pared este de la cocina)
  for (const hh of [0.9, 1.5, 2.0]) box(Mw, x1 - 0.45, x1 - 0.05, y + hh, y + hh + 0.03, z0 + 0.1, z0 + 1.6);
  const Mcan = ps1Mat(T.pzCan); for (const hh of [0.93, 1.53]) for (let i = 0; i < 6; i++) cyl(Mcan, x1 - 0.25, y + hh + 0.09, z0 + 0.25 + i * 0.24, 0.07, 0.18, 'y', 8);
  const Msack = ps1Mat(T.pzSack); solid(Msack, x1 - 0.6, x1 - 0.1, y, y + 0.55, z0 + 1.8, z0 + 2.3, { fit: [0, 0, 1, 1] }); solid(Msack, x1 - 0.55, x1 - 0.15, y + 0.55, y + 0.95, z0 + 1.85, z0 + 2.25, { fit: [0, 0, 1, 1] });
  // nevera de refrescos (genérica) junto al mostrador
  solid(ps1Mat(T.white, { color: 0xc8302a }), x1 - 0.85, x1 - 0.1, y, y + 1.9, cz + 0.05, cz + 0.75);
  box(ps1Mat(T.white, { color: 0x9aaaa4, emissive: 0x1e2624 }), x1 - 0.8, x1 - 0.15, y + 0.2, y + 1.7, cz + 0.751, cz + 0.755, { faces: '+z' });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) box(ps1Mat(T.white, { color: [0x8a2a1a, 0x2a5a2a, 0xc8a030, 0x3a3a8a][(r + i) % 4] }), x1 - 0.75 + i * 0.15, x1 - 0.67 + i * 0.15, y + 0.3 + r * 0.36, y + 0.55 + r * 0.36, cz + 0.6, cz + 0.68);
  // ---- zona de clientes ----
  for (const [tx, tz] of [[x0 + 1.4, 2.2], [x0 + 5.6, 2.1]]) {
    solid(Mw, tx - 0.4, tx + 0.4, y + 0.72, y + 0.76, tz - 0.4, tz + 0.4); cyl(Ms, tx, y + 0.36, tz, 0.04, 0.72); cyl(Ms, tx, y + 0.02, tz, 0.25, 0.04);
    box(ps1Mat(T.white, { color: 0xb02a24 }), tx - 0.41, tx + 0.41, y + 0.761, y + 0.765, tz - 0.41, tz + 0.41, { faces: '+y' });   // mantel de cuadros (rojo)
    chair(tx - 0.65, tz, y, '-x'); chair(tx + 0.65, tz, y, '+x');
  }
  // pizarra con la carta, póster y calendario en la pared oeste; tablón de tiques detrás del mostrador
  box(ps1Mat(T.pzMenu), x0 + 0.01, x0 + 0.03, y + 1.5, y + 2.4, 1.0, 2.6, { faces: '+x', fit: [0, 0, 1, 1] });
  box(ps1Mat(T.pzPoster), x1 - 0.03, x1 - 0.01, y + 1.45, y + 2.25, 1.4, 2.0, { faces: '-x', fit: [0, 0, 1, 1] });
  box(ps1Mat(T.pzCal), x0 + 1.4, x0 + 1.75, y + 1.55, y + 2.05, z0 + 0.01, z0 + 0.03, { faces: '+z', fit: [0, 0, 1, 1] });
  box(ps1Mat(T.pzTickets), x0 + 5.2, x0 + 6.2, y + 1.4, y + 2.1, z0 + 0.01, z0 + 0.03, { faces: '+z', fit: [0, 0, 1, 1] });
  // teléfono de pared (para los pedidos), junto al tablón
  box(ps1Mat(T.white, { color: 0xd8cfb8 }), x0 + 6.4, x0 + 6.62, y + 1.35, y + 1.7, z0 + 0.02, z0 + 0.1); box(M.dark, x0 + 6.43, x0 + 6.48, y + 1.38, y + 1.67, z0 + 0.1, z0 + 0.15);
  // fluorescentes
  for (const lx of [x0 + 2.0, x0 + 6.0]) { box(ps1Mat(T.white, { color: 0xf4f8ff, emissive: 0xe8f0ff }), lx - 0.6, lx + 0.6, y + 2.74, y + 2.78, -0.1, 0.06); addLight(lx, y + 2.5, 0.0, 0xdfe8ff, 6.0, { i: 1.25, band: [y - 0.1, y + 3], group: 'misc' }).pri = 0.3; }
  addLight(x0 + 3.5, y + 2.3, 1.9, 0xfff0d8, 4.5, { i: 0.8, band: [y - 0.1, y + 3], group: 'misc' }).pri = 0.3;   // lámpara de la zona de mesas
  addLight(x0 + 4.0, y + 1.6, z1 - 0.4, 0x5070a0, 4.0, { i: 0.5, band: [y - 0.1, y + 3], group: 'misc' });   // claridad azul de la calle
}
