/* =====================================================================
   BLOQUE 13 — el final: sales a la calle, llamas al 091 desde la cabina,
   llega la patrulla y Rosario baja a recibirla. Lo que hayas averiguado
   (Marisa, Lucía) cambia lo que le cuentas a la policía y el desenlace.
   ===================================================================== */
const END = { booth: new V3(9.0, 0, 5.55), car: null, lights: [], wins: [], t: 0, step: 0, look: null, siren: null };

function buildEnding() {
  const bx = END.booth.x, bz = END.booth.z;
  const Mfr = ps1Mat(T.white, { color: 0x8c949a }), Mpan = ps1Mat(T.white, { color: 0x5d6a72 });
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

  // ventanas de la fachada que se encenderán al final (una con alguien asomado en cada planta; la del 6ºB, nunca)
  const winTex = (who) => makeTex(32, 40, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f2c47a'); gr.addColorStop(1, '#c98a3c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(90,50,20,.35)'; g.fillRect(15, 0, 2, h); g.fillRect(0, 19, w, 2);
    if (who) { g.fillStyle = '#1a120c'; g.beginPath(); g.arc(16 + who * 3, 18, 6, 0, 6.3); g.fill(); g.fillRect(6 + who * 3, 24, 20, 16); }
  }, false);
  // encima de las ventanas pintadas en la textura de la fachada (rejilla de 4 m: x = 4k+0.875 / 4k+2.75, y = 4k+1.125 / 4k+3.0)
  const spots = [[-7.125, 5.125], [-3.125, 7.0], [2.75, 5.125], [6.75, 9.125], [-5.25, 11.0], [0.875, 11.0], [4.875, 13.125], [-1.25, 13.125], [-9.25, 15.0], [2.75, 15.0], [-3.125, 17.125], [8.875, 7.0]];
  for (const [x, y] of spots) {
    const who = Math.random() < 0.8 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    const m = boxMesh(ps1Mat(winTex(who), { emissive: 0xffffff, fogK: 0.25 }), x - 0.5, x + 0.5, y - 0.625, y + 0.625, 4.16, 4.17, { faces: '+z', fit: [0, 0, 1, 1] });
    m.visible = false; scene.add(m); END.wins.push(m);
  }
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
  const g = new THREE.Group();
  const Mb = ps1Mat(T.white, { color: 0xe6e6e2, emissive: 0x262626 }), Ms = ps1Mat(T.white, { color: 0x24408c }), Mbar = ps1Mat(T.white, { color: 0x4070ff, emissive: 0x3050ff });
  const Mtxt = ps1Mat(signText(['POLICÍA'], 128, 20, '#e6e6e2', '#24408c', 'bold 15px monospace'), { emissive: 0x333333 });
  g.add(boxMesh(Mb, -2.1, 2.1, 0.25, 0.85, -0.85, 0.85)); g.add(boxMesh(Mb, -1.2, 1.0, 0.85, 1.3, -0.78, 0.78));
  g.add(boxMesh(M.dark, -1.15, 0.95, 0.9, 1.25, -0.8, 0.8, { faces: '+z-z' })); g.add(boxMesh(M.dark, 0.95, 1.02, 0.9, 1.25, -0.72, 0.72, { faces: '+x' }));
  g.add(boxMesh(Ms, -2.1, 2.1, 0.5, 0.62, -0.86, 0.86, { faces: '+z-z' })); g.add(boxMesh(Mtxt, -0.9, 0.9, 0.6, 0.8, -0.861, 0.861, { faces: '+z-z', fit: [0, 0, 1, 1] }));
  g.add(boxMesh(Mbar, -0.35, 0.35, 1.3, 1.42, -0.5, 0.5));
  for (const [x, z] of [[-1.35, -0.86], [1.35, -0.86], [-1.35, 0.86], [1.35, 0.86]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), M.dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); g.add(w); }
  g.add(boxMesh(M.lampOn, 2.08, 2.11, 0.6, 0.72, -0.7, -0.45)); g.add(boxMesh(M.lampOn, 2.08, 2.11, 0.6, 0.72, 0.45, 0.7));
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  g.position.set(-46, 0, 11.2); scene.add(g); END.car = g;
  END.blue = addLight(-46, 1.6, 11.2, 0x3a5cff, 14, { i: 2.2, band: [-1, 9], group: 'street' }); END.blue.pri = 0.02;
  END.head = addLight(-44, 0.8, 11.2, 0xfff0d0, 9, { i: 1.2, band: [-1, 4], group: 'street' });
}

/* ---------- secuencia ---------- */
// el portal se abre con la foto: sales a la calle y Rosario se queda dentro
function endingExit() {
  if (ST.outside) return; ST.outside = true; ST.escape = false;
  S.state = 'dormant'; S.g.visible = false; S.path = []; if (S.voice) S.voice.setMode('off');
  setTension(0, false); setRiser(0, true);
  const d = WORLD.frontDoor; setTimeout(() => { d.setOpen(false); d.locked = true; d.lockedText = 'Cerrado. Al otro lado del cristal no se ve a nadie.'; d.onTry = null; SFX.thump(d.pos.clone(), 1, 60); }, 700);
  setTimeout(() => sub('NICO: (jadeando) ...Fuera. Estoy fuera.', 2.6), 1300);
  setTimeout(() => { sub('NICO: La cabina. Pilar dijo que había una cabina en la esquina.', 3.4); setObjective('Llama a la policía desde la cabina de la esquina.'); }, 4300);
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
  [13.6, () => { sub('AGENTE: ¿Has llamado tú, chaval? ¿Dónde está ese sótano?', 3.2); MODE = 'cine'; UI.hud.classList.remove('on'); UI.prompt.innerHTML = ''; END.look = new V3(-9, 1.55, 4.0); END.camTo = new V3(-6.0, 0, 9.2); }],
  [16.5, () => { const d = WORLD.frontDoor; d.locked = false; d.setOpen(true); SFX.buzzer(d.pos.clone(), 1.0);
    END.pl = addLight(-9, 2.4, 3.3, 0xffd9a0, 6.5, { i: 1.8, band: [-0.5, 3.6], group: 'street' }); END.pl.pri = 0.03;   // la luz del portal le da por detrás
    porteraActivate(); setPorteraPos(new V3(-9, 0, 3.55)); S.state = 'scene'; S.yaw = 0; S.g.visible = true; if (S.voice) S.voice.setMode('off'); }],
  [18.0, () => sub('ROSARIO: (en bata, con el llavero en la mano) Buenas noches, agentes. Aquí no ha pasado nada. El chico estará confundido. Lleva toda la noche dando golpes por la escalera.', 5.4, { pos: new V3(-9, 1.6, 3.6) })],
  [24.0, () => sub('AGENTE: Ya. Vamos a echar un vistazo igualmente, señora. ¿Nos abre el sótano?', 3.6)],
  [28.2, () => sub('ROSARIO: (sonríe) Claro. Pasen, pasen. ...Aquí no tenemos nada que esconder. (Te mira) Y tú tampoco, hijo.', 4.6, { pos: new V3(-9, 1.6, 3.6) })],
  [33.5, () => { END.look = new V3(-0.8, 9.0, 4.1); END.camTo = new V3(-0.5, 0, 12.8); END.winT = 0; sub('Una a una, se encienden las ventanas del Bloque 13.', 3.6); }],
  [38.5, () => sub('En cada ventana hay un vecino mirando. En la del sexto B, nadie.', 4.2)],
  [43.5, () => {
    END.look = ST.toldMarisa ? new V3(-6, 1.4, 6) : new V3(-1.5, 3 * H + 1.4, 4.1);
    if (ST.toldMarisa && NPC.marisa) { const m = NPC.marisa.g; m.visible = true; END.mar = 0; m.position.set(-9, 0, 3.9); }
    if (ST.toldMarisa) sub('Una agente sube al tercero B. Al rato baja con Marisa, envuelta en una manta. Al pasar a tu lado no dice nada. Solo te aprieta la mano.', 5.6);
    else sub('En la ventana del tercero B, alguien sopla una vela.', 3.6);
  }],
  [50.0, () => { UI.fade.style.transition = 'opacity 2.4s'; UI.fade.style.opacity = 1; }],
  [53.0, () => { UI.fade.style.transition = ''; endGame(); }],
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
  if (c && END.blue) { END.blue.pos.set(c.position.x, 1.7, 11.2); END.blue.on = (Math.floor(END.t * 5) % 2) === 0; }
  if (END.mar !== undefined && END.mar < 1 && NPC.marisa) {   // Marisa sale del portal hacia la patrulla
    END.mar = Math.min(1, END.mar + dt / 7); const m = NPC.marisa.g, a = new V3(-9, 0, 3.9), b = new V3(1.2, 0, 10.0);
    m.position.lerpVectors(a, b, END.mar); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); m.position.y = Math.abs(Math.sin(END.mar * 40)) * 0.02;
  }
  if (END.winT !== undefined) { END.winT += dt; END.wins.forEach((w, i) => { if (END.winT > 0.35 + i * 0.33) w.visible = true; }); }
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
