/* =====================================================================
   BLOQUE 13 — el final: sales a la calle, llamas al 091 desde la cabina,
   llega la patrulla y Rosario baja a recibirla. Lo que hayas averiguado
   (Marisa, Lucía) cambia lo que le cuentas a la policía y el desenlace.
   ===================================================================== */
const END = { booth: new V3(9.0, 0, 5.55), car: null, lights: [], wins: [], t: 0, step: 0, look: null, siren: null };

function buildEnding() {
  const bx = END.booth.x, bz = END.booth.z;
  const Mfr = ps1Mat(T.white, { color: 0x8c949a });
  const Mpan = ps1Mat(makeTex(64, 64, (g, w, h) => {   // chapa de la cabina: pintura gastada, pegatinas y rayajos
    g.fillStyle = '#4f5d66'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 18); stain(g, w, h, 'rgba(20,24,28,.35)', 6, 14);
    g.fillStyle = '#d8d2bf'; g.fillRect(8, 10, 22, 14); g.fillStyle = '#333'; for (let y = 13; y < 23; y += 3) g.fillRect(10, y, 18, 1);   // tarifas
    g.fillStyle = 'rgba(200,190,170,.5)'; g.fillRect(38, 34, 16, 9);
    g.strokeStyle = 'rgba(15,15,15,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(6, 48); g.lineTo(26, 40); g.lineTo(30, 52); g.moveTo(40, 14); g.lineTo(56, 22); g.stroke();
  }), { tile: 1 });
  const Msign = ps1Mat(signText(['TELÉFONO'], 128, 24, '#1d3e66', '#e9e4d2', 'bold 15px monospace'), { emissive: 0xffffff });
  // cabina: postes, techo, paneles bajos y el teléfono en la pared del fondo (abierta hacia el portal)
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) solid(Mfr, bx + x - 0.04, bx + x + 0.04, 0, 2.3, bz + z - 0.04, bz + z + 0.04);
  box(Mfr, bx - 0.56, bx + 0.56, 2.3, 2.42, bz - 0.56, bz + 0.56);
  box(Msign, bx - 0.5, bx + 0.5, 2.16, 2.3, bz - 0.551, bz - 0.549, { faces: '-z', fit: [0, 0, 1, 1] });
  box(Msign, bx - 0.5, bx + 0.5, 2.16, 2.3, bz + 0.549, bz + 0.551, { faces: '+z', fit: [0, 0, 1, 1] });
  solid(Mpan, bx + 0.46, bx + 0.5, 0, 1.0, bz - 0.46, bz + 0.46);   // fondo
  solid(Mpan, bx - 0.46, bx + 0.46, 0, 0.9, bz + 0.46, bz + 0.5); solid(Mpan, bx - 0.46, bx + 0.46, 0, 0.9, bz - 0.5, bz - 0.46);
  box(Mpan, bx + 0.47, bx + 0.5, 1.0, 2.16, bz - 0.46, bz + 0.46, { faces: '-x' });
  box(M.dark, bx + 0.36, bx + 0.47, 1.18, 1.6, bz - 0.13, bz + 0.13);              // aparato
  box(M.metal, bx + 0.34, bx + 0.36, 1.3, 1.5, bz - 0.08, bz + 0.08, { faces: '-x' });
  box(M.dark, bx + 0.3, bx + 0.36, 1.42, 1.62, bz + 0.1, bz + 0.16);               // auricular
  addLight(bx - 0.1, 2.1, bz, 0xcfe0ff, 3.4, { i: 0.9, band: [-0.5, 3], group: 'street' });
  interact(new V3(bx + 0.2, 1.4, bz), 1.6, () => ST.outside && !ST.called && MODE === 'play' ? 'Llamar al 091' : null, () => endingCall());

  buildFacade13();
  // el coche patrulla (modelo PSX), cargado de antemano
  if (typeof CAR_GLB !== 'undefined' && THREE.GLTFLoader) new THREE.GLTFLoader().parse(b64ToBuf(CAR_GLB), '', (gl) => { END.carModel = gl.scene; }, (e) => console.warn('coche', e));
}

/* ---------- la fachada del Bloque 13: ladrillo visto, ventanas de verdad, persianas, balcones ---------- */
function facadeTexs() {
  const brick = makeTex(128, 128, (g, w, h) => {
    g.fillStyle = '#5a3a2a'; g.fillRect(0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 8, row++) for (let x = (row % 2) * -8; x < w; x += 16) {
      const c = 78 + Math.floor(RNG() * 26), r = c + 18 + Math.floor(RNG() * 10);
      g.fillStyle = `rgb(${r},${Math.floor(c * 0.62)},${Math.floor(c * 0.45)})`; g.fillRect(x + 1, y + 1, 14, 6);
    }
    noiseFill(g, w, h, 0, 16); stain(g, w, h, 'rgba(20,14,10,.25)', 5, 30);
  });
  const stone = makeTex(64, 64, (g, w, h) => { g.fillStyle = '#8f877a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 22); stain(g, w, h, 'rgba(40,36,30,.25)', 4, 20); });
  const slats = makeTex(32, 64, (g, w, h) => { for (let y = 0; y < h; y += 4) { g.fillStyle = y % 8 ? '#5b5248' : '#4a4239'; g.fillRect(0, y, w, 4); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 3, w, 1); } noiseFill(g, w, h, 0, 10); });
  // por dentro, a oscuras: el reflejo de la calle y una cortina
  const dark = (k) => makeTex(32, 40, (g, w, h) => {
    g.fillStyle = '#07090d'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(110,120,150,.10)'; g.beginPath(); g.moveTo(4, 0); g.lineTo(11, 0); g.lineTo(3, h); g.lineTo(0, h); g.fill();
    if (k % 2) { g.fillStyle = 'rgba(70,60,50,.35)'; g.fillRect(k % 3 ? 0 : 22, 0, 10, h); }
  }, false);
  // encendida: habitación cálida, lámpara, cortinas y un vecino asomado
  const lit = (who, k) => makeTex(64, 80, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6cf8a'); gr.addColorStop(0.55, '#d79a4c'); gr.addColorStop(1, '#8a5a2a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const rg = g.createRadialGradient(w * 0.55, 6, 1, w * 0.55, 6, 34); rg.addColorStop(0, 'rgba(255,240,200,.9)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(70,40,20,.5)'; g.fillRect(0, h * 0.62, w, 2);   // un mueble al fondo
    g.fillStyle = k % 2 ? '#7a3f2a' : '#5b6a4a';                       // cortinas
    for (const [x0, x1] of [[0, 9 + k % 4], [w - 9 - (k % 3), w]]) { g.fillRect(x0, 0, x1 - x0, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = x0 + 2; x < x1; x += 4) g.fillRect(x, 0, 1, h); g.fillStyle = k % 2 ? '#7a3f2a' : '#5b6a4a'; }
    if (who) {                                                            // a contraluz
      const cx = w * 0.5 + who * 7; g.fillStyle = '#1b120b';
      g.beginPath(); g.ellipse(cx, h * 0.33, 7, 8.5, 0, 0, 6.3); g.fill();
      g.beginPath(); g.moveTo(cx - 6, h * 0.42); g.lineTo(cx + 6, h * 0.42); g.lineTo(cx + 15, h * 0.6); g.lineTo(cx + 16, h); g.lineTo(cx - 16, h); g.lineTo(cx - 15, h * 0.6); g.fill();
    }
    noiseFill(g, w, h, 0, 10);
  }, false);
  return { brick, stone, slats, dark, lit };
}
function buildFacade13() {
  const X = facadeTexs();
  // como los edificios de enfrente: algo de luz propia (la de la noche de ciudad) y menos niebla, para que se vea desde la acera
  const FKf = 0.35, E = 0x3a3430;
  const Mb = ps1Mat(X.brick, { tile: 1.6, emissive: E, fogK: FKf }), Ms = ps1Mat(X.stone, { tile: 1.2, emissive: E, fogK: FKf });
  const Mfr = ps1Mat(T.white, { color: 0x2b2722, emissive: 0x404040, fogK: FKf }), Mbox = ps1Mat(T.white, { color: 0x77706a, emissive: E, fogK: FKf }), Msl = ps1Mat(X.slats, { tile: 1, emissive: E, fogK: FKf }), Mrail = ps1Mat(T.white, { color: 0x15130f, emissive: 0x303030, fogK: FKf });
  const Mdark = [0, 1, 2, 3].map(k => ps1Mat(X.dark(k), { emissive: 0x555555, fogK: FKf }));
  const Z = 4.15;
  // muro: tres tramos alrededor del portal
  box(Mb, -12.15, -9.6, 0, 22, 4.0, Z, { faces: '+z' }); box(Mb, -8.4, 12, 0, 22, 4.0, Z, { faces: '+z' }); box(Mb, -9.6, -8.4, 2.3, 22, 4.0, Z, { faces: '+z' });
  // zócalo de piedra, cantos de forjado y cornisa
  box(Ms, -12.15, -9.7, 0, 0.9, Z, Z + 0.05, { faces: '+z+y' }); box(Ms, -8.3, 12, 0, 0.9, Z, Z + 0.05, { faces: '+z+y' });
  for (let f = 1; f <= 7; f++) box(Ms, -12.15, 12, f * H - 0.12, f * H + 0.06, Z, Z + 0.08, { faces: '+z+y-y' });
  box(Ms, -12.15, 12, 21.6, 22.0, Z, Z + 0.22, { faces: '+z+y-y' });
  // jambas del portal
  box(Ms, -9.85, -9.6, 0, 2.55, Z, Z + 0.08); box(Ms, -8.4, -8.15, 0, 2.55, Z, Z + 0.08); box(Ms, -9.85, -8.15, 2.3, 2.55, Z, Z + 0.08);
  // ventanas de las plantas 1 a 6
  const cols = [-10.9, -6.9, -3.5, 0.1, 3.7, 7.3, 10.6];
  END.winSpots = [];
  let k = 0;
  for (let f = 1; f <= 6; f++) for (const cx of cols) {
    k++;
    const w = 1.1, y0 = f * H + 0.8, y1 = y0 + 1.42, x0 = cx - w / 2, x1 = cx + w / 2;
    const balcony = (f === 2 || f === 4) && (cx === -3.5 || cx === 3.7);
    box(Mdark[k % 4], x0, x1, y0, y1, Z + 0.004, Z + 0.006, { faces: '+z', fit: [0, 0, 1, 1] });   // cristal
    box(Mfr, x0 - 0.06, x1 + 0.06, y1, y1 + 0.06, Z, Z + 0.06); box(Mfr, x0 - 0.06, x1 + 0.06, y0 - 0.06, y0, Z, Z + 0.06);
    box(Mfr, x0 - 0.06, x0, y0, y1, Z, Z + 0.06); box(Mfr, x1, x1 + 0.06, y0, y1, Z, Z + 0.06); box(Mfr, cx - 0.02, cx + 0.02, y0, y1, Z, Z + 0.04);   // marco y parteluz
    box(Mbox, x0 - 0.1, x1 + 0.1, y1 + 0.06, y1 + 0.26, Z, Z + 0.12);                     // cajón de la persiana
    const ph = [0.15, 0.5, 0.85, 0.3, 1.0, 0.6, 0.2][(k * 5 + f) % 7] * (y1 - y0);         // persiana más o menos bajada
    box(Msl, x0, x1, y1 - ph, y1, Z + 0.03, Z + 0.035, { faces: '+z', fit: [0, 0, 1, ph / 1.42] });
    if (balcony) {
      box(Ms, x0 - 0.5, x1 + 0.5, y0 - 0.22, y0 - 0.08, Z, Z + 0.7);                       // losa del balcón
      box(Mrail, x0 - 0.5, x1 + 0.5, y0 + 0.9, y0 + 0.94, Z + 0.66, Z + 0.7); box(Mrail, x0 - 0.5, x0 - 0.46, y0 - 0.08, y0 + 0.94, Z, Z + 0.7); box(Mrail, x1 + 0.46, x1 + 0.5, y0 - 0.08, y0 + 0.94, Z, Z + 0.7);
      for (let bx = x0 - 0.45; bx < x1 + 0.46; bx += 0.12) box(Mrail, bx, bx + 0.02, y0 - 0.08, y0 + 0.9, Z + 0.67, Z + 0.69);
    } else box(Ms, x0 - 0.12, x1 + 0.12, y0 - 0.1, y0, Z, Z + 0.14);                          // alféizar
    END.winSpots.push({ cx, x0, x1, y0, y1, ph, f, balcony });
  }
  // bajo: dos ventanas con reja (la portería) y la persiana metálica de un local cerrado
  for (const cx of [-4.4, -1.6]) {
    const x0 = cx - 0.5, x1 = cx + 0.5, y0 = 1.0, y1 = 2.2;
    box(Mdark[1], x0, x1, y0, y1, Z + 0.004, Z + 0.006, { faces: '+z', fit: [0, 0, 1, 1] });
    box(Ms, x0 - 0.1, x1 + 0.1, y0 - 0.12, y0, Z, Z + 0.12);
    for (let bx = x0 + 0.05; bx < x1; bx += 0.14) box(Mrail, bx, bx + 0.025, y0, y1, Z + 0.07, Z + 0.09);
    box(Mrail, x0, x1, y0 + 0.4, y0 + 0.43, Z + 0.07, Z + 0.09); box(Mrail, x0, x1, y1 - 0.4, y1 - 0.37, Z + 0.07, Z + 0.09);
  }
  const Mshut = ps1Mat(makeTex(64, 64, (g, w, h) => { for (let y = 0; y < h; y += 4) { g.fillStyle = y % 8 ? '#6a6c6e' : '#55575a'; g.fillRect(0, y, w, 4); } noiseFill(g, w, h, 0, 18); stain(g, w, h, 'rgba(60,40,20,.35)', 4, 16); g.fillStyle = 'rgba(30,30,30,.7)'; g.font = 'bold 11px monospace'; g.fillText('SE TRASPASA', 3, 36); }), { tile: 1, emissive: E, fogK: FKf });
  box(Mshut, 4.6, 9.6, 0.02, 2.6, Z, Z + 0.04, { faces: '+z', fit: [0, 0, 1, 1] }); box(Mbox, 4.5, 9.7, 2.6, 2.85, Z, Z + 0.16);
  // las que se encenderán al final: algunas, con un vecino asomado
  // se encenderán las que tienen la persiana casi subida, repartidas por las plantas
  const cand = END.winSpots.filter(o => o.ph <= 0.31 * 1.42 && !o.balcony);
  const pick = []; for (let f = 1; f <= 6; f++) pick.push(...cand.filter(o => o.f === f).slice(0, 2));
  END.wins = [];
  pick.forEach((s, i) => {
    const who = i % 4 === 3 ? 0 : (i % 2 ? 1 : -1);
    const m = boxMesh(ps1Mat(X.lit(who, i), { emissive: 0xffffff, fogK: 0.2 }), s.x0, s.x1, s.y0, s.y1, Z + 0.008, Z + 0.01, { faces: '+z', fit: [0, 0, 1, 1] });
    m.visible = false; scene.add(m); END.wins.push(m);
  });
  END.winLights = pick.filter((o, i) => i % 3 === 0).map((o) => { const L = addLight(o.cx, o.f * H + 1.4, Z + 1.2, 0xffc070, 4.5, { i: 0.9, group: 'street', on: false }); L.pri = 0.04; return L; });
}

/* ---------- sonidos: marcar el 091 y la sirena ---------- */
function dialTone() {
  if (!SND.ctx) return; const out = flat(0.35);
  const T0 = now(), dtmf = { 0: [941, 1336], 9: [852, 1477], 1: [697, 1209] };
  ['0', '9', '1'].forEach((d, i) => { for (const f of dtmf[d]) { const o = SND.ctx.createOscillator(); o.frequency.value = f; const g = gainNode(0); const t = T0 + 0.25 + i * 0.32; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.01); g.gain.setValueAtTime(0.18, t + 0.18); g.gain.linearRampToValueAtTime(0, t + 0.2); o.connect(g); g.connect(out.input); o.start(t); o.stop(t + 0.22); } });
  for (let r = 0; r < 2; r++) { const o = SND.ctx.createOscillator(); o.frequency.value = 425; const g = gainNode(0); const t = T0 + 1.5 + r * 1.6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.setValueAtTime(0.12, t + 1.0); g.gain.linearRampToValueAtTime(0, t + 1.02); o.connect(g); g.connect(out.input); o.start(t); o.stop(t + 1.05); }
}
function sirenStart() {
  if (!SND.ctx || END.siren) return;
  const out = flat(1, 0.3), o = SND.ctx.createOscillator(), lp = filt('lowpass', 1800), g = gainNode(0);
  o.type = 'square'; o.connect(lp); lp.connect(g); g.connect(out.input);
  const t = now(); for (let i = 0; i < 60; i++) o.frequency.setValueAtTime(i % 2 ? 660 : 880, t + i * 0.42);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 2.5); g.gain.exponentialRampToValueAtTime(0.16, t + 8);
  o.start(t); END.siren = { o, g };
}
function sirenStop() { const s = END.siren; if (!s) return; const t = now(); s.g.gain.cancelScheduledValues(t); s.g.gain.setTargetAtTime(0.0001, t, 0.25); s.o.stop(t + 1.5); END.siren = null; }

/* ---------- la patrulla ---------- */
function buildCar() {
  if (END.carModel) {   // modelo de verdad: de lado a lo largo de la calle, con el morro hacia el portal
    const g = new THREE.Group(), m = END.carModel;
    // materiales: los opacos al estilo del juego; los transparentes (cristales, matrícula, emblemas) con transparencia de verdad
    m.traverse(o => { if (!o.isMesh) return; o.material = [].concat(o.material).map(src => (src.transparent || src.alphaTest > 0)
      ? new THREE.MeshBasicMaterial({ map: src.map || null, color: src.map ? 0x707070 : 0x101820, transparent: true, opacity: src.opacity, depthWrite: false, side: THREE.DoubleSide })
      : ps1MatFrom(src, false, THREE.DoubleSide)); if (o.material.length === 1) o.material = o.material[0];
      // faros, pilotos e intermitentes encendidos; el cristal del puente de luces, para los destellos azules
      const nm = o.name + ' ' + (o.parent ? o.parent.name : '');
      const glow = /Headlights00|Brakelights|Blinkers/.test(nm) && !/Glass/.test(nm);
      if (glow) { o.userData.lamp = true; const col = /Headlights/.test(nm) ? 0xfff4dc : /Brakelights/.test(nm) ? 0xff2412 : 0xffa22a; o.material = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }); }
      if (/Headlights_Glass/.test(nm)) o.material = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
      if (/Taillight_Glass/.test(nm)) { const mp = [].concat(o.material)[0].map; o.material = new THREE.MeshBasicMaterial({ map: mp, color: 0xffc8c0, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }); }   // pilotos rojos encendidos
      if (/Lightbar_Glass/.test(nm)) { o.material = new THREE.MeshBasicMaterial({ color: 0x3a6aff, transparent: true, opacity: 0.95, side: THREE.DoubleSide }); END.barGlass = o.material; END.barMesh = o; }
    });
    m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new V3()), c = bb.getCenter(new V3());
    const k = 5.0 / Math.max(sz.x, sz.z);
    const holder = new THREE.Group(); holder.add(m); m.position.set(-c.x, -bb.min.y, -c.z); holder.scale.setScalar(k);
    holder.rotation.y = sz.z > sz.x ? END.carYaw || Math.PI / 2 : 0; g.add(holder);
    // puente de luces: el cristal se parte en mitad izquierda y derecha para que destellen por turnos,
    // con un halo pequeño justo encima de cada grupo de focos
    if (END.barMesh) {
      g.updateMatrixWorld(true); const gm = END.barMesh, bx = new THREE.Box3().setFromObject(gm), bc = bx.getCenter(new V3()), bs = bx.getSize(new V3());
      const across = bs.z >= bs.x, src = gm.geometry.index ? gm.geometry.toNonIndexed() : gm.geometry, P = src.attributes.position;
      const tris = [[], []], boxes = [new THREE.Box3(), new THREE.Box3()], w = [new V3(), new V3(), new V3()];
      for (let t = 0; t < P.count; t += 3) {
        for (let j = 0; j < 3; j++) w[j].fromBufferAttribute(P, t + j).applyMatrix4(gm.matrixWorld);
        const m = (w[0][across ? 'z' : 'x'] + w[1][across ? 'z' : 'x'] + w[2][across ? 'z' : 'x']) / 3, s = m > bc[across ? 'z' : 'x'] ? 1 : 0;
        tris[s].push(t); w.forEach(p => boxes[s].expandByPoint(p));
      }
      const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cx = cv.getContext('2d'), gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64); const tex = new THREE.CanvasTexture(cv);
      END.barMats = []; END.halos = []; END.barPos = [];
      [0, 1].forEach(s => {
        if (!tris[s].length) return;
        const gg = new THREE.BufferGeometry();
        for (const name of ['position', 'normal']) {
          const a = src.attributes[name]; if (!a) continue; const arr = new Float32Array(tris[s].length * 9); let k = 0;
          for (const t of tris[s]) for (let j = 0; j < 3; j++) { arr[k++] = a.getX(t + j); arr[k++] = a.getY(t + j); arr[k++] = a.getZ(t + j); }
          gg.setAttribute(name, new THREE.BufferAttribute(arr, 3));
        }
        const mt = new THREE.MeshBasicMaterial({ color: 0x1a2c80, side: THREE.DoubleSide }), mm = new THREE.Mesh(gg, mt);
        mm.position.copy(gm.position); mm.quaternion.copy(gm.quaternion); mm.scale.copy(gm.scale); mm.frustumCulled = false; mm.userData.lamp = true; gm.parent.add(mm);
        const hc = boxes[s].getCenter(new V3()), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0x5a7cff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
        sp.position.copy(hc); sp.scale.setScalar(0.9); sp.visible = false; sp.renderOrder = 5; g.add(sp); SHADOW_HIDE.push(sp);
        END.barMats[s] = mt; END.halos[s] = sp; END.barPos[s] = hc;
      });
      gm.visible = false; END.barGlass = null;
    }
    // como el resto de la calle: algo de luz propia de la noche de ciudad (si no, sale negro)
    g.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; if (!o.userData.lamp) for (const mt of [].concat(o.material)) if (mt.uniforms && mt.uniforms.emissive) { mt.uniforms.emissive.value.setHex(0x3c3c3a); if (mt.uniforms.fogK) mt.uniforms.fogK.value = 0.5; } });
    if (typeof ftfKeep === 'function') ftfKeep(g, 512);
    g.position.set(-46, 0, 11.2); scene.add(g); END.car = g;
    END.blue = addLight(-46, 1.6, 11.2, 0x3a5cff, 18, { i: 3.4, band: [-1, 9], group: 'street' }); END.blue.pri = 0.02;
    END.head = addLight(-44, 0.8, 11.2, 0xfff0d0, 11, { i: 1.6, band: [-1, 4], group: 'street' });
    END.tail = addLight(-49, 0.7, 11.2, 0xff2a1a, 3.2, { i: 0.9, band: [-1, 3], group: 'street' }); END.tail.pri = 0.03;
    return;
  }
  // un turismo de los 90 con la carrocería de perfil extruida (no cajas): capó, parabrisas inclinado, techo y maletero
  const g = new THREE.Group(), W2 = 0.83;
  const prof = [[-2.2, 0.32], [-2.22, 0.78], [-1.95, 0.9], [-1.25, 0.94], [-0.98, 1.36], [0.5, 1.39], [1.05, 0.98], [2.02, 0.86], [2.22, 0.68], [2.2, 0.32]];
  const sh = new THREE.Shape(); prof.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: W2 * 2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: 4 }); geo.translate(0, 0, -W2);
  const paint = makeTex(128, 128, (c, w, h) => {   // blanco sucio: polvo, churretes, golpes y algún arañazo
    c.fillStyle = '#cfcfc8'; c.fillRect(0, 0, w, h); noiseFill(c, w, h, 0, 14);
    stain(c, w, h, 'rgba(90,80,60,.22)', 10, 26); stain(c, w, h, 'rgba(255,255,250,.12)', 4, 30);
    for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(70,62,50,${0.08 + RNG() * 0.12})`; const x = RNG() * w; c.fillRect(x, RNG() * h, 1, 6 + RNG() * 22); }
    for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(60,60,60,.35)'; c.beginPath(); const x = RNG() * w, y = RNG() * h; c.moveTo(x, y); c.lineTo(x + 8 + RNG() * 14, y + RNG() * 4 - 2); c.stroke(); }
  });
  const Mbody = ps1Mat(paint, { tile: 0.9, emissive: 0x161614 });
  g.add(new THREE.Mesh(geo, Mbody));
  // laterales pintados (con la misma silueta que la carrocería): banda azul, POLICÍA, puertas, cristales, pasos de rueda
  const sideTex = (flip) => makeTex(512, 128, (c, w, h) => {
    const U = (x) => (flip ? (2.25 - x) : (x + 2.25)) / 4.5 * w, V = (y) => h - (y - 0.3) / 1.12 * h;
    c.fillStyle = '#d2d2cb'; c.fillRect(0, 0, w, h); noiseFill(c, w, h, 0, 12);
    const rf = c.createLinearGradient(0, V(1.0), 0, V(0.8)); rf.addColorStop(0, 'rgba(255,255,255,.18)'); rf.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = rf; c.fillRect(0, V(1.0), w, V(0.8) - V(1.0));   // reflejo del cielo en la línea de cintura
    c.fillStyle = '#1f3c8c'; c.fillRect(0, V(0.74), w, V(0.6) - V(0.74));                               // banda
    c.fillStyle = '#121a26'; c.beginPath(); c.moveTo(U(-1.0), V(0.96)); c.lineTo(U(-0.82), V(1.31)); c.lineTo(U(0.47), V(1.33)); c.lineTo(U(0.95), V(0.99)); c.closePath(); c.fill();   // ventanillas
    c.fillStyle = 'rgba(150,170,200,.25)'; c.beginPath(); c.moveTo(U(-0.5), V(0.97)); c.lineTo(U(-0.3), V(1.3)); c.lineTo(U(-0.1), V(1.3)); c.lineTo(U(-0.3), V(0.97)); c.fill();
    c.fillStyle = '#e8e8e4'; c.fillRect(U(0.0) - 2, V(1.33), 4, V(0.96) - V(1.33));                     // pilar central
    c.strokeStyle = 'rgba(40,40,40,.6)'; c.lineWidth = 2; c.beginPath(); for (const x of [-1.0, 0.02, 1.0]) { c.moveTo(U(x), V(0.95)); c.lineTo(U(x), V(0.42)); } c.stroke();   // puertas
    c.fillStyle = '#0c0c0c'; for (const x of [-1.35, 1.35]) { c.beginPath(); c.arc(U(x), V(0.3), 0.37 / 4.5 * w, Math.PI, 0); c.fill(); }   // pasos de rueda
    c.fillStyle = '#2a2a2a'; for (const x of [-0.6, 0.4]) c.fillRect(U(x) - 3, V(0.83), 7, 2);       // manetas
    c.fillStyle = '#f2f2ee'; c.font = 'bold 20px monospace'; c.textAlign = 'center'; c.fillText('POLICÍA', U(0.05), V(0.625));
    c.fillStyle = '#1a1a1a'; c.fillRect(0, V(0.53), w, 3);                                          // moldura de goma
    const dg = c.createLinearGradient(0, V(0.62), 0, h); dg.addColorStop(0, 'rgba(80,66,46,0)'); dg.addColorStop(1, 'rgba(70,58,40,.75)'); c.fillStyle = dg; c.fillRect(0, V(0.62), w, h - V(0.62));   // barro de la calzada
    for (const x of [-1.35, 1.35]) for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(60,48,32,${0.2 + RNG() * 0.4})`; const dx = (flip ? 1 : -1) * (0.35 + RNG() * 0.5); c.fillRect(U(x + dx), V(0.32 + RNG() * 0.35), 1 + RNG() * 3, 1 + RNG() * 2); }   // salpicaduras detrás de las ruedas
    for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(80,70,55,${0.08 + RNG() * 0.15})`; c.fillRect(RNG() * w, V(0.95), 1, 4 + RNG() * 18); }   // churretes bajo las ventanillas
    c.strokeStyle = 'rgba(40,40,40,.4)'; for (let i = 0; i < 4; i++) { c.beginPath(); const x = RNG() * w, y = V(0.45 + RNG() * 0.4); c.moveTo(x, y); c.lineTo(x + 6 + RNG() * 16, y + RNG() * 3); c.stroke(); }   // arañazos
    noiseFill(c, w, h, 0, 10);
  }, false);
  for (const sz of [1, -1]) {
    const sg = new THREE.ShapeGeometry(sh), pos = sg.attributes.position, uv = sg.attributes.uv;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); uv.setXY(i, (sz > 0 ? x + 2.25 : 2.25 - x) / 4.5, (y - 0.3) / 1.12); }
    sg.translate(0, 0, sz * (W2 + 0.056));
    g.add(new THREE.Mesh(sg, ps1Mat(sideTex(sz < 0), { emissive: 0x161614, side: THREE.DoubleSide })));
  }
  // parabrisas y luneta (inclinados, siguiendo el perfil)
  const Mgl = ps1Mat(T.white, { color: 0x101722, emissive: 0x080c12 });
  const glass = (xa, ya, xb, yb) => { const L = Math.hypot(xb - xa, yb - ya), m = boxMesh(Mgl, -L / 2, L / 2, -0.005, 0.005, -W2 + 0.08, W2 - 0.08); m.position.set((xa + xb) / 2, (ya + yb) / 2 + 0.012, 0); m.rotation.z = Math.atan2(yb - ya, xb - xa); g.add(m); };
  glass(0.52, 1.37, 1.03, 0.99); glass(-1.23, 0.95, -0.98, 1.34);
  // rueda: neumático y tapacubos
  const Mtire = ps1Mat(makeTex(32, 32, (c, w, h) => { c.fillStyle = '#1c1c1c'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) { c.fillStyle = '#121212'; c.fillRect(x, 0, 2, h); } noiseFill(c, w, h, 0, 12); }), { tile: 0.3 });
  const Mhub = ps1Mat(makeTex(32, 32, (c, w, h) => { c.fillStyle = '#6d7074'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a3c3e'; for (let a = 0; a < 6; a++) { c.beginPath(); c.arc(16 + Math.cos(a) * 8, 16 + Math.sin(a) * 8, 3, 0, 6.3); c.fill(); } c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(16, 16, 3, 0, 6.3); c.fill(); noiseFill(c, w, h, 0, 16); stain(c, w, h, 'rgba(60,45,30,.4)', 3, 10); }, false), { emissive: 0x0c0c0c });
  for (const [x, z] of [[-1.35, -1], [1.35, -1], [-1.35, 1], [1.35, 1]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.22, 14), Mtire); t.rotation.x = Math.PI / 2; t.position.set(x, 0.31, z * (W2 - 0.02)); g.add(t);
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 10), Mhub); hb.rotation.x = Math.PI / 2; hb.position.set(x, 0.31, z * (W2 + 0.1)); g.add(hb);
  }
  // paragolpes, faros, pilotos, matrícula
  const Mbump = ps1Mat(T.white, { color: 0x2a2a2a });
  g.add(boxMesh(Mbump, 2.18, 2.3, 0.3, 0.46, -W2 - 0.02, W2 + 0.02)); g.add(boxMesh(Mbump, -2.3, -2.18, 0.3, 0.46, -W2 - 0.02, W2 + 0.02));
  const Mhead = ps1Mat(T.white, { color: 0xfff6dc, emissive: 0xfff2d0 }), Mtail = ps1Mat(T.white, { color: 0xa01010, emissive: 0x700808 });
  for (const sz of [1, -1]) { g.add(boxMesh(Mhead, 2.2, 2.25, 0.6, 0.74, sz * 0.48, sz * 0.78)); g.add(boxMesh(Mtail, -2.25, -2.2, 0.62, 0.76, sz * 0.5, sz * 0.78)); }
  const plate = ps1Mat(signText(['M-4813-JK'], 64, 14, '#e8e6dc', '#141414', 'bold 10px monospace'), { emissive: 0x333333 });
  g.add(boxMesh(plate, 2.3, 2.31, 0.33, 0.44, -0.26, 0.26, { faces: '+x', fit: [0, 0, 1, 1] })); g.add(boxMesh(plate, -2.31, -2.3, 0.48, 0.59, -0.26, 0.26, { faces: '-x', fit: [1, 0, 0, 1] }));
  const Mgr = ps1Mat(makeTex(32, 16, (c, w, h) => { c.fillStyle = '#151515'; c.fillRect(0, 0, w, h); for (let y = 2; y < h; y += 3) { c.fillStyle = '#3a3a3a'; c.fillRect(2, y, w - 4, 1); } }, false), { emissive: 0x080808 });
  g.add(boxMesh(Mgr, 2.205, 2.24, 0.5, 0.74, -0.42, 0.42, { faces: '+x', fit: [0, 0, 1, 1] }));                  // calandra
  for (const sz of [1, -1]) { g.add(boxMesh(Mbump, 0.88, 0.98, 1.0, 1.1, sz * (W2 + 0.05), sz * (W2 + 0.2))); g.add(boxMesh(Mbump, -1.72, -1.66, 0.12, 0.42, sz * (W2 - 0.1), sz * (W2 + 0.02))); }   // retrovisores y faldillas
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.7, 4), Mbump); ant.position.set(-1.7, 1.25, -0.5); ant.rotation.z = 0.25; g.add(ant);
  // puente de luces: dos focos azules que se alternan
  g.add(boxMesh(Mbump, -0.42, 0.42, 1.43, 1.47, -0.5, 0.5));
  END.barA = ps1Mat(T.white, { color: 0x2a50ff, emissive: 0x2a50ff }); END.barB = ps1Mat(T.white, { color: 0x2a50ff, emissive: 0x2a50ff });
  g.add(boxMesh(END.barA, -0.4, 0.4, 1.47, 1.6, -0.48, -0.04)); g.add(boxMesh(END.barB, -0.4, 0.4, 1.47, 1.6, 0.04, 0.48));
  g.add(boxMesh(Mbump, -0.4, 0.4, 1.47, 1.6, -0.04, 0.04));
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  g.position.set(-46, 0, 11.2); scene.add(g); END.car = g;
  END.blue = addLight(-46, 1.6, 11.2, 0x3a5cff, 14, { i: 2.2, band: [-1, 9], group: 'street' }); END.blue.pri = 0.02;
  END.head = addLight(-44, 0.8, 11.2, 0xfff0d0, 9, { i: 1.2, band: [-1, 4], group: 'street' });
}

/* ---------- secuencia ---------- */
// el portal se abre con la foto: sales a la calle y Rosario se queda dentro
function endingExit(coal) {
  if (ST.outside) return; ST.outside = true; ST.escape = false;
  S.state = 'dormant'; S.g.visible = false; S.path = []; if (S.voice) S.voice.setMode('off');
  setTension(0, false); setRiser(0, true);
  const d = WORLD.frontDoor; setTimeout(() => { d.setOpen(false); d.locked = true; d.lockedText = 'Cerrado. Al otro lado del cristal no se ve a nadie.'; d.onTry = null; SFX.thump(d.pos.clone(), 1, 60); }, 700);
  setTimeout(() => sub(coal ? 'NICO: (tirado en la acera, tosiendo carbonilla) ...Fuera. Estoy fuera.' : 'NICO: (jadeando) ...Fuera. Estoy fuera.', 2.6), coal ? 5200 : 1300);
  setTimeout(() => { sub('NICO: La cabina. Pilar dijo que había una cabina en la esquina.', 3.4); setObjective('Llama a la policía desde la cabina de la esquina.'); }, coal ? 8200 : 4300);
  checkpoint();
}
function endingCall() {
  if (ST.called) return;
  dialTone();
  const g = new THREE.Group(); g.position.set(END.booth.x + 0.4, -0.02, END.booth.z); scene.add(g);
  NPC.police = { key: 'police', def: { who: '091', voice: { f: 320, v: 15, vol: 0.12, type: 'square', dur: 0.03, muffle: 1600 } }, g, body: new THREE.Group(), door: null, home: g.position.clone(), t: 0, anim: null };
  setTimeout(() => npcStart(NPC.police, { wait: 0.4 }), 3300);
  sub('Descuelgas. Marcas el 091. Da tono...', 3);
}
function endingAfterCall() {
  ST.called = true; END.t = 0; END.step = 0;
  setObjective('Espera a la patrulla junto a la cabina.');
  buildCar();
}
const END_STEPS = [
  [1.5, () => sub('NICO: (con la voz temblando) Vale... vale. Ya vienen.', 2.6)],
  [4.0, () => sirenStart()],
  [7.0, () => { END.drive = 0; }],
  [12.5, () => { sirenStop(); SFX.thump(END.car.position.clone().add(new V3(0, 1, -1)), 0.7, 120); }],
  [13.6, () => { sub('AGENTE: ¿Has llamado tú, chaval? ¿Dónde está ese sótano?', 3.2); MODE = 'cine'; UI.hud.classList.add('on', 'cine'); UI.prompt.innerHTML = ''; END.look = new V3(-9, 1.55, 4.0); END.camTo = new V3(-6.0, 0, 9.2); }],
  [16.5, () => { const d = WORLD.frontDoor; d.locked = false; d.setOpen(true); SFX.buzzer(d.pos.clone(), 1.0);
    END.pl = addLight(-9, 2.4, 3.3, 0xffd9a0, 6.5, { i: 1.8, band: [-0.5, 3.6], group: 'street' }); END.pl.pri = 0.03;   // la luz del portal le da por detrás
    porteraActivate(); setPorteraPos(new V3(-9, 0, 3.55)); S.state = 'scene'; S.yaw = 0; S.g.visible = true; if (S.voice) S.voice.setMode('off'); }],
  [18.0, () => sub('ROSARIO: (en bata, con el llavero en la mano) Buenas noches, agentes. Aquí no ha pasado nada. El chico estará confundido. Lleva toda la noche dando golpes por la escalera.', 5.4, { pos: new V3(-9, 1.6, 3.6) })],
  [24.0, () => sub('AGENTE: Ya. Vamos a echar un vistazo igualmente, señora. ¿Nos abre el sótano?', 3.6)],
  [28.2, () => sub('ROSARIO: (sonríe) Claro. Pasen, pasen. ...Aquí no tenemos nada que esconder. (Te mira) Y tú tampoco, hijo.', 4.6, { pos: new V3(-9, 1.6, 3.6) })],
  [33.5, () => { END.look = new V3(-0.8, 9.0, 4.1); END.camTo = new V3(-0.5, 0, 12.8); END.winT = 0; sub('Una a una, se encienden las ventanas del Bloque 13.', 3.6); }],
  [38.5, () => sub('En cada ventana hay un vecino mirando. En la del sexto B, nadie.', 4.2)],
  [43.0, () => { END.look = new V3(-9, 1.5, 4.0); sub('AGENTE 2: (saliendo del portal, con la linterna) Sargento... En el sótano no hay nadie. Unas sillas apiladas y olor a cera. Nada más.', 5.2); }],
  [48.6, () => sub('AGENTE: (te mira) ¿Estás seguro de lo que has visto, chaval?', 3.2)],
  [52.4, () => {
    END.look = ST.toldMarisa ? new V3(-6, 1.4, 6) : new V3(-1.5, 3 * H + 1.4, 4.1);
    if (ST.toldMarisa && NPC.marisa) { const m = NPC.marisa.g; m.visible = true; END.mar = 0; m.position.set(-9, 0, 3.9); }
    if (ST.toldMarisa) sub('Una agente sube al tercero B. Al rato baja con Marisa, envuelta en una manta. Al pasar a tu lado no dice nada. Solo te aprieta la mano.', 5.6);
    else sub('En la ventana del tercero B, alguien sopla una vela.', 3.6);
  }],
  [59.0, () => { END.look = new V3(-9, 1.55, 4.0); sub('ROSARIO: (desde el portal, sin dejar de sonreír) Buenas noches, hijo. Vuelve cuando quieras. ...Aquí siempre hay sitio.', 5.0, { pos: new V3(-9, 1.6, 3.6) }); }],
  [65.0, () => { const d = WORLD.frontDoor; d.setOpen(false); SFX.thump(d.pos.clone(), 0.9, 60); if (END.pl) END.pl.on = false; }],
  [66.2, () => { UI.fade.style.transition = 'opacity 2.4s'; UI.fade.style.opacity = 1; }],
  [69.2, () => { UI.fade.style.transition = ''; endGame(); }],
];
function endingTick(dt) {
  // salir por el portal (ya abierto) a la acera
  if (ST.photo && !ST.outside && WORLD.frontDoor && WORLD.frontDoor.open && P.pos.z > 4.35 && Math.abs(P.pos.y) < 0.5) endingExit();
  if (!ST.called) return;
  END.t += dt;
  while (END.step < END_STEPS.length && END.t >= END_STEPS[END.step][0]) END_STEPS[END.step++][1]();
  endingAnim(dt);
}
function endingAnim(dt) {
  const c = END.car;
  if (c && END.drive !== undefined && END.drive < 1) {
    END.drive = Math.min(1, END.drive + dt / 5.2); const e = 1 - Math.pow(1 - END.drive, 2.4);
    c.position.x = -46 + (2.5 + 46) * e; END.head.pos.set(c.position.x + 2.3, 0.8, 11.2);
  }
  if (c && END.blue) {
    // destello doble por cada lado, como las luces de verdad: izq-izq ... dcha-dcha ...
    const q = (END.flashT !== undefined ? END.flashT : END.t) % 0.9, fl = (a) => (q > a && q < a + 0.085) || (q > a + 0.15 && q < a + 0.235);
    const L = fl(0), R = fl(0.45), ph = R ? 1 : 0;
    if (END.halos && END.halos.length === 2) {
      [L, R].forEach((v, i) => { END.halos[i].visible = v; END.barMats[i].color.setHex(v ? 0xb4c8ff : 0x1a2c80); });
      const hp = END.barPos[R ? 1 : 0]; END.blue.pos.set(c.position.x + hp.x, hp.y + 0.15, c.position.z + hp.z);
    } else END.blue.pos.set(c.position.x, 1.7, 11.2 + (ph ? 0.4 : -0.4));
    END.blue.on = true; END.blue.i = (L || R) ? 4.5 : 0.35;
    const on = (m, v) => m && m.uniforms && m.uniforms.emissive && m.uniforms.emissive.value.setHex(v ? 0x4a70ff : 0x0a1440);
    on(END.barA, L); on(END.barB, R);
    if (END.barGlass) END.barGlass.color.setHex((L || R) ? 0x8aa8ff : 0x1a2c80);
    if (END.tail) END.tail.pos.set(c.position.x - 2.7, 0.7, 11.2);
  }
  if (END.mar !== undefined && END.mar < 1 && NPC.marisa) {   // Marisa sale del portal hacia la patrulla
    END.mar = Math.min(1, END.mar + dt / 7); const m = NPC.marisa.g, a = new V3(-9, 0, 3.9), b = new V3(1.2, 0, 10.0);
    m.position.lerpVectors(a, b, END.mar); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); m.position.y = Math.abs(Math.sin(END.mar * 40)) * 0.02;
  }
  if (END.winT !== undefined) { END.winT += dt; END.wins.forEach((w, i) => { if (END.winT > 0.35 + i * 0.33) w.visible = true; }); END.winLights.forEach((L, i) => { L.on = END.winT > 0.5 + i * 0.9; }); }
}
// modo cine: la cámara mira sola hacia donde pasa la escena
function updateCine(dt) {
  if (END.look) {
    const e = camera.position, L = END.look, dx = L.x - e.x, dz = L.z - e.z;
    const yT = Math.atan2(-dx, -dz), pT = Math.atan2(L.y - e.y, Math.hypot(dx, dz));
    P.yaw = angLerp(P.yaw, yT, Math.min(1, dt * 2.4)); P.pitch += (clamp(pT, -0.6, 0.75) - P.pitch) * Math.min(1, dt * 2.4);
  }
  if (END.camTo) { const k = Math.min(1, dt * 0.9); P.pos.x += (END.camTo.x - P.pos.x) * k; P.pos.z += (END.camTo.z - P.pos.z) * k; }   // a la acera de enfrente, para verlo todo
  placeCamera(dt, P.eyeH);
  if (S.state === 'scene') { S.moving = 0; animPortera(dt); }
  endingTick(dt);
}
