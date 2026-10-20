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

/* ---------------- montaje ---------------- */
function buildPizzeria() {
  pzTex();
  const { x0, x1, z0, z1, y } = PZ;
  const Mf = ps1Mat(T.pzFloor, { tile: 0.9 }), Mt = ps1Mat(T.pzTile, { tile: 1.6 }), Mp = ps1Mat(T.pzPaint, { tile: 1.0 }), Ms = ps1Mat(T.pzSteel, { tile: 1.2 });
  const Mb = ps1Mat(T.pzBrick, { tile: 1.4 }), Mfire = ps1Mat(T.pzFire, { emissive: 0xffffff }), Mw = M.woodDark || M.woodPlain, Mbox = ps1Mat(T.pzBox);
  M.pzSteel = Ms;
  // sala: suelo de damero, azulejo blanco hasta 1,4 m y pintura arriba
  room(x0, x1, z0, z1, y, { floor: Mf, wall: { split: 1.4, lo: Mt, hi: Mp }, ceil: M.ceiling, surf: 'stone', noSkirt: true,
    holes: { s: [{ a: x0 + 0.8, b: x0 + 1.9, top: 2.2 }, { a: x0 + 2.4, b: x0 + 6.4, sill: 0.7, top: 2.3 }] } });
  box(M.metalDoor, x1 - 0.02, x1 - 0.005, y, y + 2.05, -2.65, -1.75, { faces: '-x', fit: [0, 0, 1, 1] });   // puerta del almacén (cerrada)
  // escaparate y puerta de cristal: la calle de noche detrás
  const Mst = ps1Mat(T.pzStreet, { emissive: 0x9a9a9a });
  box(Mst, x0 + 0.6, x0 + 6.8, y + 0.1, y + 2.6, z1 + 0.5, z1 + 0.52, { faces: '-z', fit: [0, 0, 1, 1] });
  box(M.dark, x0 + 0.6, x0 + 6.8, y - 0.22, y + 0.1, z1 + 0.08, z1 + 0.5, { faces: '+y' });
  box(M.dark, x0 + 0.6, x0 + 6.8, y + 2.6, y + 2.8, z1 + 0.08, z1 + 0.5, { faces: '-y' });
  collider(x0 + 0.6, x0 + 6.8, y, y + 2.8, z1 + 0.05, z1 + 0.1);
  for (const xa of [x0 + 0.8, x0 + 1.9, x0 + 2.4, x0 + 4.4, x0 + 6.4]) box(Ms, xa - 0.03, xa + 0.03, y, y + 2.3, z1 - 0.03, z1 + 0.04);   // perfiles de aluminio
  box(Ms, x0 + 2.4, x0 + 6.4, y + 0.66, y + 0.72, z1 - 0.06, z1 + 0.04);
  // rótulo luminoso encima del escaparate (por dentro se ve al revés: va por fuera, se lee desde la calle)
  box(ps1Mat(T.pzSign, { emissive: 0xffffff }), x0 + 2.8, x0 + 6.0, y + 2.32, y + 2.62, z1 + 0.06, z1 + 0.08, { faces: '-z', fit: [1, 0, 0, 1] });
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
  // ---- cocina: horno de leña al fondo ----
  const ox0 = x0 + 2.6, ox1 = x0 + 4.8, oz0 = z0 + 0.05, oz1 = z0 + 1.35;
  solid(Mb, ox0, ox1, y, y + 1.0, oz0, oz1);                                  // base
  box(Mb, ox0 + 0.1, ox1 - 0.1, y + 1.0, y + 1.75, oz0, oz1 - 0.1);           // cúpula (en bloque)
  box(Mb, ox0 + 0.35, ox1 - 0.35, y + 1.75, y + 1.95, oz0, oz1 - 0.35);
  collider(ox0, ox1, y, y + 2, oz0, oz1);
  box(Mfire, ox0 + 0.6, ox1 - 0.6, y + 1.05, y + 1.45, oz1 - 0.099, oz1 - 0.097, { faces: '+z', fit: [0, 0, 1, 1] });   // la boca con las brasas
  box(Mb, ox0 + 0.5, ox1 - 0.5, y + 1.45, y + 1.55, oz1 - 0.1, oz1 + 0.02);   // arco
  box(Ms, ox0 - 0.1, ox1 + 0.1, y + 1.0, y + 1.05, oz1 - 0.1, oz1 + 0.15);    // repisa
  box(Ms, ox0 + 0.2, ox1 - 0.2, y + 2.2, y + 2.55, oz0, oz1 - 0.2);           // campana
  box(Ms, x0 + 3.5, x0 + 3.9, y + 2.55, y + 2.78, oz0, oz0 + 0.4);            // chimenea
  const peel = new THREE.Group(); peel.add(boxMesh(Mw, -0.015, 0.015, 0, 1.4, -0.015, 0.015)); peel.add(boxMesh(Ms, -0.18, 0.18, 1.4, 1.75, -0.006, 0.006));
  peel.position.set(ox1 + 0.12, y, oz1 - 0.05); peel.rotation.z = -0.12; scene.add(peel);   // la pala, apoyada
  PZ.ovenLight = addLight(x0 + 3.7, y + 1.25, oz1 + 0.5, 0xff8a3a, 4.0, { i: 1.0, band: [y - 0.1, y + 3], group: 'misc', flick: 0.3 }); PZ.ovenLight.pri = 0.2;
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
