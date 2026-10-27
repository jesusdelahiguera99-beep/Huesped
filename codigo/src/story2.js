/* =====================================================================
   BLOQUE 13 — historia ampliada: candados, llaves, la emisora de Rosario,
   el ascensor que maneja alguien desde arriba y la huida por la azotea.
   ===================================================================== */

/* ---------------- candado de números ---------------- */
const LOCK = { o: null, cur: [0, 0, 0, 0], sel: 0 };
function lockRender() {
  const el = $('lock'), o = LOCK.o;
  el.innerHTML = `<div class="lt">${o.title}</div><div class="lh">${o.hint}</div><div class="dials">` +
    LOCK.cur.map((v, i) => `<div class="dial${i === LOCK.sel ? ' on' : ''}" data-i="${i}"><i data-d="1">▲</i><b>${v}</b><i data-d="-1">▼</i></div>`).join('') +
    `</div><div class="lb"><span data-a="try">PROBAR</span><span data-a="exit">SALIR</span></div>` + (window.TOUCH && TOUCH.on ? '' : `<div class="lk">↑ ↓ cambiar · ← → mover · números · <b style="color:#e0a040;font-weight:normal">E</b> probar · ESC salir</div>`);
}
function lockSpin(i, d) { LOCK.sel = i; LOCK.cur[i] = (LOCK.cur[i] + d + 10) % 10; SFX.click(null, 0.18); lockRender(); }
function lockTry() {
  const o = LOCK.o;
  if (LOCK.cur.join('') === o.code) { closeLock(); o.ok(); return; }
  SFX.click(null, 0.5); const el = $('lock'); el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad');
}
function closeLock() {
  $('lock').style.display = 'none'; MODE = 'play'; LOCK.o = null; lockPointer();
}
function lockKey(e) {
  const c = e.code;
  if (c === 'Escape') { closeLock(); return; }
  if (e.repeat && !['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(c)) return;
  if (c === 'ArrowUp' || c === 'KeyW') lockSpin(LOCK.sel, 1);
  else if (c === 'ArrowDown' || c === 'KeyS') lockSpin(LOCK.sel, -1);
  else if (c === 'ArrowLeft' || c === 'KeyA') { LOCK.sel = (LOCK.sel + 3) % 4; lockRender(); }
  else if (c === 'ArrowRight' || c === 'KeyD') { LOCK.sel = (LOCK.sel + 1) % 4; lockRender(); }
  else if (/^(Digit|Numpad)[0-9]$/.test(c)) { LOCK.cur[LOCK.sel] = +c.slice(-1); SFX.click(null, 0.18); LOCK.sel = Math.min(3, LOCK.sel + 1); lockRender(); }
  else if (c === 'KeyE' || c === 'Enter' || c === 'NumpadEnter') lockTry();
  e.preventDefault();
}
$('lock').addEventListener('click', (e) => {
  const act = e.target.closest('[data-a]'); if (act) { if (act.dataset.a === 'try') lockTry(); else closeLock(); return; }
  const dial = e.target.closest('.dial'); if (!dial) return;
  const i = +dial.dataset.i, d = e.target.dataset.d ? +e.target.dataset.d : 1; lockSpin(i, d);
});
$('lock').addEventListener('wheel', (e) => { const dial = e.target.closest('.dial'); if (!dial) return; lockSpin(+dial.dataset.i, e.deltaY < 0 ? 1 : -1); e.preventDefault(); }, { passive: false });

/* ---------------- sonidos de esta parte ---------------- */
function elevMotor(pos, dur) {
  if (!SND.ctx) return; const t = now(); const out = spatial(pos, { vol: 0.9, rev: 0.5, ref: 2 });
  const o = SND.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 46; const lp = filt('lowpass', 210); const g = gainNode(0);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.55, t + 0.7); g.gain.setValueAtTime(0.55, t + dur - 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(lp); lp.connect(g); g.connect(out.input); o.start(t); o.stop(t + dur + 0.1);
  const n = nsrc('brown', true); const nb = filt('bandpass', 140, 0.8); const ng = gainNode(0); ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.35, t + 0.8); ng.gain.setValueAtTime(0.35, t + dur - 0.6); ng.gain.linearRampToValueAtTime(0.0001, t + dur);
  n.connect(nb); nb.connect(ng); ng.connect(out.input); n.start(t); n.stop(t + dur + 0.1);
}
function ding(pos) {
  if (!SND.ctx) return; const t = now(); const out = spatial(pos, { vol: 0.8, rev: 0.4 });
  for (const [f, d] of [[880, 0], [660, 0.35]]) { const b = SND.ctx.createOscillator(); b.frequency.value = f; const bg = gainNode(0); envAD(bg, t + d, 0.005, 0.9, 0.3); b.connect(bg); bg.connect(out.input); b.start(t + d); b.stop(t + d + 1); }
}

/* ---------------- acciones nuevas ---------------- */
Object.assign(GAME, {
  openLock(o) {
    LOCK.o = o; LOCK.cur = [0, 0, 0, 0]; LOCK.sel = 0; lockRender();
    $('lock').style.display = 'block'; MODE = 'lock'; UI.prompt.innerHTML = ''; for (const k in KEYS) KEYS[k] = false;
    if (isLocked()) { ST.ignoreUnlock = true; document.exitPointerLock(); }
  },
  keyBoard() {
    if (ST.phase === 0) { sub('El tablero de las llaves de la portera. Mejor no tocar nada.'); return; }
    if (!ITEMS.sotano) {
      ITEMS.sotano = true; SFX.keys(new V3(-0.2, 1.45, -0.55), 0.6); makeNoise(new V3(-0.2, 1, -0.55), 2);
      if (M.keyBoard.uniforms) M.keyBoard.uniforms.map.value = keysTex2(false);
      sub('Faltan casi todas. Solo queda una, con una etiqueta: SÓTANO. Me la llevo. Ahí abajo están los trasteros.', 3.8); checkpoint(); return;
    }
    sub(ITEMS.casa ? 'Las del 2ºA, el 4ºD y el 5ºC no están. Las tendrá ella... en su casa.' : 'Las del 2ºA, el 4ºD y el 5ºC no están: las tendrá en su casa. Y la de su casa tampoco está aquí... ¿En su trastero del sótano?', 4.2);
  },
  takeHouseKey() {
    ITEMS.casa = true; XW.houseKey.forEach(m => m.visible = false); SFX.keys(new V3(-9.08, -1.5, -2.9), 0.5);
    sub('Una llave grande con una cinta negra. En la etiqueta, a lápiz: «CASA».', 3.2); checkpoint();
    setTimeout(() => {   // arriba, en el portal, alguien se para junto a la puerta del sótano... y se va
      if (MODE !== 'play') return;
      const p0 = new V3(-8.5, 0.1, -3.6);
      for (let i = 0; i < 6; i++) setTimeout(() => SFX.step(p0.clone().add(new V3(i * 0.5, 0, 0)), 'stone', 0.9, false, 0.82), i * 650);
      SFX.keys(p0.clone().add(new V3(0, 1, 0)), 0.7);
      sub('Arriba, en el portal: pasos. Se paran junto a la puerta del sótano... y se alejan.', 3.6);
    }, 4200);
  },
  openRosDrawer() {
    ST.drawerRos = true; ITEMS.llave4D = true; SFX.keys(new V3(0.8, 0.6, -6.4), 0.6); makeNoise(new V3(0.8, 0.6, -6.4), 2.5);
    sub('El llavero de la portería. Una llave por piso, cada una con su etiqueta... 4ºD. Aquí está.', 3.5); checkpoint();
    setTimeout(() => {
      if (MODE !== 'play' && MODE !== 'note') return;
      M.radioDial.uniforms.emissive.value.setHex(0xc89040); XW.radioL.on = true;
      ST.radioHiss = loopNoise(XW.radioPos, 'white', 2400, 0.7, 0.12); SFX.staticBurst(0.2, 0.25);
      sub('EMISORA: (crepita) ...Rosario. Rosario, contesta. Julián dice que hay luz en tu casa. Cambio.', 4.5, { pos: XW.radioPos.clone() });
    }, 1600);
    setTimeout(() => GAME.rosVisit(), 6400);   // ¡vuelve a casa!
  },
  // Rosario vuelve a su casa: escondido en el armario hasta que se vaya
  rosVisit() {
    if (ST.visitDone || ST.visit || ST.phase !== 1 || MODE === 'kill' || MODE === 'dead') return;
    if (MODE !== 'play') { setTimeout(() => GAME.rosVisit(), 1000); return; }
    ST.visit = true; ST.visitArrived = false;
    SFX.keys(new V3(-1.5, 1.0, -3.7), 1.0); SFX.click(new V3(-1.5, 1.0, -3.9), 0.6);
    sub('Llaves en la puerta de la portería. ¡Viene a casa! ¡Al armario del dormitorio, rápido!', 4.5);
    setObjective('¡Escóndete en el armario del dormitorio!');
    setTimeout(() => {
      if (!ST.visit || ST.phase !== 1 || MODE === 'kill' || MODE === 'dead') { ST.visit = false; return; }
      ST.visitArrived = true;
      const d = ROOMDOORS['0B']; d.locked = false; if (!d.open) d.setOpen(true);
      porteraActivate(); setPorteraPos(WORLD.floorNodes[0].c[-1.5].p); S.yaw = Math.PI; S.seeAcc = 0;
      S.state = 'investigate'; S.investigateP = new V3(0.25, 0, -6.6); planTo(S.investigateP.clone()); if (S.voice) S.voice.setMode('hum');   // va a la emisora, al lado del armario

    }, 5500);
  },
  tvChannel() {
    ST.tvChan = (ST.tvChan + 1) % 2; SFX.click(WORLD.tvPos.clone(), 0.4); SFX.staticBurst(0.12, 0.25);
    const o = XW.tvOver;
    if (ST.tvChan === 0) { o.visible = false; sub('Nieve.', 1.6); }
    else { o.material = M.tvCard; o.visible = true; sub('La carta de ajuste. En el recuadro de la hora, unos números: 4 7 1 9.', 3.6); }
  },
  after5C() {   // la caja de caudales hace ruido: alguien sube a mirar
    if (S.state === 'chase' || MODE === 'kill' || MODE === 'dead') return;
    SFX.keys(new V3(-8.5, 4 * H + 1, -3), 0.7);
    sub('Llaves en la escalera. Alguien sube tarareando... y pasa de largo.', 3.2);
    farHum(4, 9);
  },
  openDrawer4D() {
    ST.drawer4D = true; SFX.click(new V3(-1.1, 4 * H + 0.7, 3.3), 0.5);
    ITEMS.camara = true;
    sub('Dentro del cajón, entre pañuelos: el fusible... y una cámara de usar y tirar. Quedan tres fotos.', 3.6);
    setTimeout(() => { GAME.takeFuse('4D', new V3(-1.1, 4 * H + 0.7, 3.3)); setTimeout(() => { if (MODE === 'play') { SFX.keys(new V3(1, 4 * H + 1, -3), 0.5); sub('Unas llaves pasan por el rellano. Se paran. Se alejan.', 3.2); } }, 1500); }, 600);
  },
  // tras hablar con Pilar: Rosario sube al 6º a mirar quién ha llamado a su puerta
  rosarioUp6() {
    return;   // quitado: nada de esconderse desde el primer minuto
    if (MODE !== 'play' || S.state !== 'dormant' || ST.phase !== 1) return;
    rosarioComes(6, new V3(-1.5, 6 * H, -3.0), 'Alguien sube la escalera tarareando. Viene al sexto. ¡Apaga la linterna (F) y aléjate de la escalera!');
  },
  callElevator(f) {
    return false;   // el final ya no es por el ascensor
    if (ST.phase !== 2) return false;
    if (f === 0 && !ST.elevCalled) { elevArrive(); return true; }
    sub(f === 0 ? 'Ya está aquí. Las puertas abiertas.' : 'El ascensor no viene. Está esperando en el bajo.'); return true;
  },
});

/* ---------------- la reunión del trece: espiar, la foto y la huida ---------------- */
const RIT_LINES = [
  ['ROSARIO', 'Esta noche la comunidad recibe a uno de fuera.'], ['TODOS', 'Uno de fuera.'],
  ['ROSARIO', 'Como recibimos a Lucía. Como recibiremos a Marisa.'], ['TODOS', 'Como a Lucía.'],
  ['ROSARIO', 'Nadie se va del Bloque 13.'], ['TODOS', 'Nadie se va.'],
  ['ROSARIO', 'Cuando baje el chico, que se siente en su silla. Y que no tenga miedo.'], ['TODOS', 'Que no tenga miedo.'],
];
function ritualPlaceRosario() {
  const R = XW.ritual; porteraActivate(); setPorteraPos(R.ros); S.state = 'cameo'; S.moving = 0; S.g.visible = true;
  S.yaw = Math.atan2(R.cx - R.ros.x, R.cz - R.ros.z); if (S.voice) S.voice.setMode('off');
  if (XW.s3bNode) { S.cur = XW.s3bNode.id; S.path = []; S.finalP = null; }
}
function npcCandle(g) {
  const c = new THREE.Group(); c.add(boxMesh(M.white, -0.02, 0.02, 0, 0.15, -0.02, 0.02)); const f = boxMesh(M.flame, -0.014, 0.014, 0.15, 0.2, -0.014, 0.014); c.add(f);
  c.position.set(0.12, 0.98, 0.26); c.traverse(o => o.frustumCulled = false); g.add(c); return f;
}
Object.assign(GAME, {
  startRitual() {
    const R = XW.ritual; if (!R || ST.ritual) return;
    ST.ritual = true; ST.ritT = 0; ST.ritLine = 0; ST.ritNext = 2;
    R.flames.forEach(f => f.visible = true); R.lights.forEach(L => L.on = true);
    ritualPlaceRosario();
    // la puerta de la sala, cerrada; la del trastero del 6ºB, entornada (desde ahí se ve todo)
    const ds = XW.cellDoors.S3; ds.setOpen(false, true); ds.locked = true; ds.aiBlock = false; ds.lockedText = 'Cerrada por dentro. Al otro lado, muchas voces tarareando.';
    const d2 = XW.cellDoors.S2; d2.locked = false; d2.ajar();
    // los vecinos, de pie en corro, mirando a la silla vacía, cada uno con su vela
    const R2 = R; ST.ritNPC = [];
    const put = (g, p, face) => { g.position.copy(p); g.rotation.set(0, Math.atan2(face.x - p.x, face.z - p.z), 0); g.visible = true; ST.ritNPC.push({ g, flame: npcCandle(g), delay: rnd(0.1, 0.9) }); };
    const ctr = new V3(R2.cx, R2.y, R2.cz), keys = ['julian', 'manolo', 'ramiro', 'ernesto'];
    let si = 0;
    for (const k of keys) { const n = NPC[k]; if (!n) continue; n.watch = false; put(n.g, R2.spots[si++], ctr); }
    for (const k of ['julian', 'manolo']) { const n = NPC[k]; if (!n || si >= R2.spots.length) continue; const c = n.g.clone(); c.scale.setScalar(k === 'julian' ? 0.96 : 1.03); scene.add(c); put(c, R2.spots[si++], ctr); }
    if (NPC.marisa) { const m = NPC.marisa.g; m.position.set(R2.cx + 0.05, R2.y, R2.cz + 0.6); m.rotation.set(0, Math.atan2(R2.ros.x - m.position.x, R2.ros.z - m.position.z), 0); m.visible = true; ST.ritNPC.push({ g: m, delay: rnd(0.1, 0.5) }); }
    // el coro: la copla de Rosario, tarareada por muchos a la vez
    ST.chorus = [];
    if (SND.ctx) for (let i = 0; i < 4; i++) { const v = makeVoice(); if (!v) continue; v.o.detune.value = [-30, -8, 12, 34][i]; v.setPos(R2.spots[i].clone().add(new V3(0, 1.5, 0))); v.setMode('hum'); ST.chorus.push(v); }
    // la foto: desde el trastero, por los listones
    if (!ST.photoInter) {
      ST.photoInter = true;
      for (const dz of [-1.6, -0.5, 0.6, 1.6]) interact(new V3(-5.42, R2.y + 1.55, R2.cz + dz), 1.7, () => ST.ritual && !ST.photo && ITEMS.camara && P.pos.x < -5.42 ? 'Hacer una foto' : null, () => GAME.takePhoto());
    }
  },
  takePhoto() {
    if (ST.photo) return;
    ST.photo = true; checkpoint();
    SFX.click(null, 1.0); setTimeout(() => SFX.click(null, 0.6), 90);
    flash(0xffffff, 1.0); P.shake = 0.25;
    if (!XW.flashL) { XW.flashL = addLight(0, -50, 0, 0xffffff, 9, { i: 2.5, group: 'misc', on: false }); XW.flashL.pri = 0.001; }
    XW.flashL.pos.copy(camera.position); XW.flashL.on = true; setTimeout(() => { XW.flashL.on = false; }, 160);
    // se callan de golpe; un instante después se giran TODOS a la vez hacia ti, con un golpe de sonido... y silencio
    for (const v of ST.chorus || []) v.setMode('off');
    ST.fearHold = 0; clearTimeout(ST.typeTO); UI.subs.innerHTML = '';
    setTimeout(() => {
      for (const o of ST.ritNPC || []) { const p = o.g.position; o.g.rotation.y = Math.atan2(P.pos.x - p.x, P.pos.z - p.z); }
      S.yaw = Math.atan2(P.pos.x - S.pos.x, P.pos.z - S.pos.z); S.g.rotation.y = S.yaw;
      SFX.stinger(1.0); SFX.thump(null, 1, 42); P.shake = 0.9; flash(0x000000, 0.35);
      ST.silenceT = 2.6; setRiser(0, true);   // después del golpe, silencio total (sin coro, sin drone, sin latidos)
    }, 380);
    setTimeout(() => { ST.fearHold = 30; }, 2600);
    setTimeout(() => { if (MODE === 'play') sub('NICO: (casi sin voz) ...Mierda.', 2); }, 2300);
    setTimeout(() => { if (MODE === 'play') sub('ROSARIO: (sin levantar la voz) ...Hijo. Baja esa cámara.', 2.6, { pos: S.pos.clone().add(new V3(0, 1.5, 0)) }); }, 3500);
    setTimeout(() => { if (MODE === 'play') { sub('ROSARIO: ¡Que no salga del edificio!', 2.4, { pos: S.pos.clone().add(new V3(0, 1.5, 0)) }); GAME.ritualChase(false); } }, 5600);
  },
  ritualChase(again) {
    ST.escape = true;
    const ds = XW.cellDoors.S3; ds.locked = false;
    if (again) { porteraActivate(); setPorteraPos(XW.ritual.ros.clone()); }
    if (XW.s3bNode) { S.cur = XW.s3bNode.id; S.path = []; S.finalP = null; }
    S.g.visible = true; startChase(); S.windup = again ? 0.9 : 0.25; S.knowT = 30; S.lastSeen.copy(P.pos);
    ST.coalHits = 0; ST.coalBusy = false;
    setObjective(ST.stairLocked ? '¡Han cerrado la escalera! Sal por la carbonera, en el cuarto de la caldera.' : '¡CORRE! ¡Sal del sótano!');
    setTimeout(() => { if (MODE === 'play') sub(ST.stairLocked ? 'NICO: ¡La carbonera! ¡Corre!' : 'NICO: ¡CORRE! ¡A la escalera!'); }, 300);
  },
  // la carbonera: la trampilla está atascada; hay que empujarla tres veces mientras ella se acerca
  coalChute() {
    if (!ST.escape) { sub('Una rampa de chapa sube hasta una trampilla de hierro en el techo. Da a la acera: por aquí echaban el carbón desde la calle.', 4.5); return; }
    if (ST.coalBusy || ST.outside) return;
    const hp = new V3(2.6, -0.4, 3.6), tn = performance.now();
    if (tn - (ST.coalLast || 0) < 550) return; ST.coalLast = tn;
    ST.coalHits = (ST.coalHits || 0) + 1; P.shake = 0.35; SFX.thump(hp, 0.9, 70 + ST.coalHits * 12); makeNoise(hp, 8);
    if (ST.coalHits === 1) { sub('NICO: (trepando por la chapa) La trampilla... ¡está atascada! ¡Empuja!', 2.6); setObjective('¡Empuja la trampilla! (E)'); return; }
    if (ST.coalHits === 2) { sub('Cede un poco. Entra aire frío de la calle.', 2.0); XW.coalL.i = 1.4; return; }
    ST.coalBusy = true; SFX.thump(hp, 1.0, 50); flash(0x000000, 0.9);
    setTimeout(() => {
      if (MODE !== 'play' || S.state === 'kill') { ST.coalBusy = false; return; }
      P.pos.set(2.6, 0, 4.85); P.vel.set(0, 0, 0); P.vy = 0; P.yaw = Math.PI * 0.62; P.pitch = -0.15; P.crouch = false;
      S.state = 'dormant'; S.g.visible = false; S.path = []; if (S.voice) S.voice.setMode('off');
      endingExit(true);
      setTimeout(() => { sub('ROSARIO: (desde abajo, por la trampilla, sin prisa) ...Hijo. ¿Adónde vas a ir?', 3.4, { pos: new V3(2.6, -0.5, 4.4) }); }, 900);
      setTimeout(() => SFX.thump(new V3(2.6, 0, 4.4), 0.8, 55), 4200);
    }, 450);
  },
});
function updateRitual(dt, pf) {
  if (!ST.ritual) return;
  const R = XW.ritual;
  for (const v of ST.chorus || []) v.update(dt);
  for (const o of ST.ritNPC || []) if (o.flame) o.flame.scale.y = 0.8 + Math.random() * 0.5;
  if (S.state === 'cameo' && !ST.cam) { S.g.position.copy(S.pos); S.g.rotation.y = S.yaw; animPortera(dt); }
  const inBase = P.pos.y < -1.5, dc = Math.hypot(P.pos.x - R.cx, P.pos.z - R.cz);
  // lo primero que piensa Nico al ver el corro
  if (!ST.photo && inBase && P.pos.x > -7.85 && P.pos.x < -5.42 && P.pos.z > -3.05 && P.pos.z < 2.3 && !ST.ritSeen) { ST.ritSeen = true; setTimeout(() => { if (MODE === 'play' && !ST.photo) sub('NICO: (susurrando) Están todos... hasta Marisa. Y esa silla vacía es para mí. La cámara. Ahora.', 4.5); }, 1200); }
  // lo que dice Rosario (solo se entiende de cerca)
  if (!ST.photo && inBase && dc < 9 && MODE === 'play') {
    ST.ritNext -= dt;
    if (ST.ritNext <= 0) {
      const [who, txt] = RIT_LINES[ST.ritLine % RIT_LINES.length]; ST.ritLine++;
      sub(`${who}: ${txt}`, 3.2, { pos: who === 'ROSARIO' ? S.pos.clone().add(new V3(0, 1.5, 0)) : new V3(R.cx, R.y + 1.5, R.cz) });
      ST.ritNext = who === 'ROSARIO' ? 3.6 : 4.8;
      if (who === 'TODOS') for (const v of ST.chorus || []) { v.hum.gain.setTargetAtTime(0.05, now(), 0.1); setTimeout(() => v.mode === 'hum' && v.hum.gain.setTargetAtTime(0.32, now(), 0.3), 1800); }
    }
  }
  // tras el flash: siguen mirándote mientras te mueves
  if (ST.photo && ST.ritNPC && S.state !== 'kill') {
    for (const o of ST.ritNPC) { const p = o.g.position; o.g.rotation.y = angLerp(o.g.rotation.y, Math.atan2(P.pos.x - p.x, P.pos.z - p.z), Math.min(1, dt * 3)); }
    if (S.state === 'cameo') S.yaw = angLerp(S.yaw, Math.atan2(P.pos.x - S.pos.x, P.pos.z - S.pos.z), dt * 3);
  }
}

/* ---------------- Rosario hace la ronda (escenas preparadas, con aviso) ---------------- */
// sube (o baja) por la escalera hasta tu planta tarareando, mira donde le ha parecido oír algo y se va
// primero se la oye (aviso), y unos segundos después aparece en el rellano
function rosarioComes(f, target, warn, delay = 4.0) {
  const lp = WORLD.floorNodes[f].La.p.clone().add(new V3(0, 1, 0));
  SFX.keys(lp, 0.8); if (warn) sub(warn, 4);
  ST.rosPend = { f, target: target.clone(), t: delay, k: 1.6 };
  ST.rondaT = rnd(80, 110);
}
// su tarareo, lejos, en otra planta (no aparece)
function farHum(f, dur) {
  if (!SND.ctx) return;
  if (!ST.farVoice) ST.farVoice = makeVoice(); const v = ST.farVoice; if (!v) return;
  v.setPos(new V3(rnd(-9, 6), f * H + 1.5, -3)); v.setMode('hum');
  clearTimeout(ST.farTO); ST.farTO = setTimeout(() => v.setMode('off'), dur * 1000);
}
function rosarioArrive(p) {
  porteraActivate(); setPorteraPos(WORLD.floorNodes[p.f].La.p); S.state = 'investigate'; S.investigateP = p.target.clone(); S.seeAcc = 0;
  planTo(p.target.clone()); if (S.voice) S.voice.setMode('hum');
}
function updateRondas(dt, pf) {
  if (MODE !== 'play') return;
  const pd = ST.rosPend;
  if (pd) {
    pd.t -= dt; pd.k -= dt;
    if (pd.k <= 0) { pd.k = 1.4; SFX.keys(WORLD.floorNodes[pd.f].La.p.clone().add(new V3(0, 1, 0)), 0.6); }
    if (pd.t <= 0) { ST.rosPend = null; if (S.state === 'dormant' && ST.phase === 1) rosarioArrive(pd); }
    return;
  }
  if (ST.phase !== 1) return;
  // durante el apagón ya no viene a buscarte: solo se la oye tararear lejos, en otra planta
  ST.humT = (ST.humT === undefined ? 50 : ST.humT) - dt;
  if (ST.humT <= 0) { ST.humT = rnd(55, 90); const f = clamp(pf + pick([-2, 2, 3, -3]), 0, TOP); if (f !== pf) farHum(f, rnd(7, 11)); }
  return;
  if (S.state !== 'dormant') { ST.rondaT = Math.max(ST.rondaT || 0, 45); return; }
  if (ST.rondaT === undefined) ST.rondaT = 70;
  ST.rondaT -= dt;
  if (ST.rondaT > 0) return;
  // solo en las plantas normales (no en el sótano ni en casa de Rosario) y si no estás ya en una escena
  if (pf < 1 || pf > TOP || P.pos.y < -0.5) { ST.rondaT = 10; return; }
  const tgt = new V3(clamp(P.pos.x + rnd(-2.5, 2.5), -11, 3.2), pf * H, P.pos.x < 3.6 ? -3.0 : P.pos.z);
  const up = Math.random() < 0.5;
  rosarioComes(pf, tgt, pick(up ? ['Llaves en la escalera. Alguien sube tarareando. Viene a tu planta.', 'Un tarareo sube por el hueco de la escalera. Se acerca.']
    : ['Pasos bajando la escalera, despacio. Y esa copla. Viene a tu planta.', 'Arriba, una puerta. Llaves. Alguien baja tarareando.']));
}

/* ---------------- el final: ascensor y azotea ---------------- */
function elevArrive() {
  if (ST.elevCalled) return; ST.elevCalled = true;
  const cab = XW.cabs.bajo, pos = new V3(2.5, 1.2, -4.8);
  elevMotor(pos, 4.0);
  setTimeout(() => sub('NICO: ...¿El ascensor? ¿Ahora funciona?'), 1500);
  setTimeout(() => {
    ding(pos); setCabLight(cab, true); cab.target = 1; ST.elev = 'open';
    setObjective('El portal está encadenado. Alguien ha bajado el ascensor. Está abierto.');
  }, 4300);
  ST.rosSpawnT = 7.5;   // sube del sótano (ver storyExtras)
}
// sale del sótano de un portazo y va a por ti (si no estás pegado a esa puerta)
function finaleSpawn() {
  const sp = new V3(-8.5, 0, -4.4);
  if (Math.hypot(P.pos.x - sp.x, P.pos.z - sp.z) < 5 && Math.abs(P.pos.y) < 1) return false;
  const d = ROOMDOORS['0A']; d.locked = false; if (!d.open) d.setOpen(true); SFX.thump(d.pos.clone(), 1, 55); P.shake = 0.3;
  porteraActivate(); S.g.visible = true; setPorteraPos(sp); startChase(); S.windup = 1.4; S.lastSeen.copy(P.pos); S.knowT = 10;
  setTimeout(() => sub('NICO: ¡La puerta del sótano! ¡Al ascensor, YA!'), 500);
  return true;
}
function startRoof() {
  ST.phase = 3; ST.elev = 'roof'; ST.roofT = 0; ST.roofChase = false;
  buildRoofNodes();
  setObjective('La azotea. Busca otra forma de bajar.');
  setTimeout(() => sub('NICO: La azotea... Tiene que haber otra forma de bajar.'), 1200);
  checkpoint();
}
function storyExtras(dt, pf) {
  npcStory(dt, pf);
  endingTick(dt);
  updateRondas(dt, pf);
  updateDoorSteps(dt);
  updateRitual(dt, pf);
  updateCameo(dt, pf);
  // en su casa: coge la emisora y la oyes hablar de ti desde el armario
  if (ST.visit && ST.visitArrived && S.state === 'search' && !ST.visitTalk) {
    ST.visitTalk = true; S.searchT = 21; if (S.voice) S.voice.setMode('off');
    const rp = () => S.pos.clone().add(new V3(0, 1.5, 0)), ep = XW.radioPos.clone();
    const say = (t, txt, pos, d) => setTimeout(() => { if (ST.visit && MODE === 'play') { sub(txt, d, pos ? { pos: typeof pos === 'function' ? pos() : pos } : {}); } }, t * 1000);
    setTimeout(() => { if (ST.visit) SFX.staticBurst(0.25, 0.25); }, 300);
    say(0.6, 'ROSARIO: (a la emisora) Aquí Rosario. Cambio.', rp, 2.6);
    say(3.6, 'EMISORA: (crepita) ...¿Lo tenéis ya? Cambio.', ep, 2.8);
    say(6.8, 'ROSARIO: Todavía no. Está dentro y no puede salir. Al chico de la pizza hay que convencerle por las buenas, que baje él solito a la reunión.', rp, 4.8);
    say(12.2, 'ROSARIO: Y si no quiere... lo llevamos nosotros. Cambio y corto.', rp, 3.4);
    setTimeout(() => { if (ST.visit) { SFX.click(XW.radioPos.clone(), 0.5); ST.fearHold = 9; } }, 15000);
    say(16.0, 'NICO: (pensando) ¿Llevarme? ¿Adónde...? ¿Al sótano?', null, 3.4);
  }
  // la visita a su casa termina cuando se va
  if (ST.visit && ST.visitArrived && S.state === 'dormant' && MODE === 'play') {
    ST.visit = false; ST.visitDone = true;
    setTimeout(() => { if (MODE === 'play') sub('NICO: (sin aliento) ...Se ha ido. Se ha ido.'); }, 800);
    setObjective(fusesObjective()); checkpoint();
  }
  if (ST.farVoice) ST.farVoice.update(dt);
  // la huida: al acercarte a la escalera del sótano, alguien la cierra con llave desde arriba
  if (ST.escape && !ST.stairLocked && !ST.outside && MODE === 'play' && P.pos.y < -1.5 && ((P.pos.x < -9.8 && P.pos.z < -5.2) || (P.pos.z < -8.6 && P.pos.x < -4.5))) {
    ST.stairLocked = true; const d = ROOMDOORS['0A'];
    if (d.open) d.setOpen(false); d.locked = true; d.onTry = null; d.lockedText = 'Cerrada con llave desde arriba. Al otro lado alguien se ríe bajito.';
    SFX.thump(d.pos.clone(), 1.0, 55); setTimeout(() => SFX.keys(d.pos.clone(), 0.9), 500); P.shake = 0.3;
    sub('Arriba, al final de la escalera: un portazo. Una llave que gira dos veces.', 3.2);
    setTimeout(() => { if (MODE === 'play' && !ST.outside) { sub('NICO: ¡Me han encerrado! ...La carbonera. En el cuarto de la caldera hay una trampilla a la calle.', 4.2); setObjective('¡Han cerrado la escalera! Sal por la carbonera, en el cuarto de la caldera.'); } }, 3300);
  }
  // en el sótano, sin la llave de su casa: pista del trastero de la PORTERÍA y destello de la llave
  if (ITEMS.sotano && !ITEMS.casa && !ST.bsHint && P.pos.y < -1.5 && MODE === 'play') { ST.bsHint = true; setTimeout(() => { if (MODE === 'play' && !ITEMS.casa) sub('NICO: (pensando) Un trastero por piso... Si Rosario guarda aquí abajo la llave de su casa, estará en el suyo: el que pone PORTERÍA.', 5); }, 1800); }
  if (XW.keyGlint && !ITEMS.casa) { const q = (performance.now() / 1000) % 2.2; XW.keyGlint.material.opacity = q < 0.35 ? Math.sin(q / 0.35 * Math.PI) : 0; XW.keyGlint.material.rotation = q * 2; }
  // la emisora de Rosario se calla cuando llega ella
  if (ST.radioHiss && S.state !== 'dormant' && S.pos.distanceTo(XW.radioPos) < 2.2) {
    ST.radioHiss.stop(); ST.radioHiss = null;
    SFX.click(XW.radioPos.clone(), 0.5); M.radioDial.uniforms.emissive.value.setHex(0x000000); XW.radioL.on = false;
  }
  // fase 2: si no llamas al ascensor, baja él solo
  if (ST.rosSpawnT > 0) { ST.rosSpawnT -= dt; if (ST.rosSpawnT <= 0) { if (ST.elev !== 'open' && ST.elev !== undefined) ST.rosSpawnT = 0; else if (!finaleSpawn()) ST.rosSpawnT = 0.5; } }
  const cab = XW.cabs.bajo, rcab = XW.cabs.roof;
  const inCab = (y) => Math.abs(P.pos.y - y) < 0.5 && P.pos.x > 2.05 && P.pos.x < 2.95 && P.pos.z < -4.3 && P.pos.z > -5.45;
  if (ST.elev === 'open' && inCab(0)) { ST.elev = 'closing'; ST.elT = 0; cab.target = 0; SFX.click(new V3(2.5, 1.2, -4.2), 0.4); }
  if (ST.elev === 'closing') {
    ST.elT += dt;
    if (!inCab(0)) { ST.elev = 'open'; cab.target = 1; }
    else if (ST.elT > 1.0) {
      ST.elev = 'ride'; ST.elT = 0; ST.rideStep = 0;
      S.state = 'dormant'; S.g.visible = false; if (S.voice) S.voice.setMode('off'); setRiser(0, true);
      elevMotor(new V3(2.5, P.pos.y + 1.2, -4.8), 7.0);
    }
  }
  if (ST.elev === 'ride') {
    ST.elT += dt; P.shake = Math.max(P.shake, 0.1);
    const st = ST.rideStep;
    if (st === 0 && ST.elT > 1.2) { ST.rideStep = 1; sub('NICO: ¡¿Qué hace?! ¡Yo no he pulsado nada!'); }
    if (st === 1 && ST.elT > 3.8) { ST.rideStep = 2; sub('NICO: Lo está moviendo alguien desde arriba... ¡Me sube a la azotea!'); }
    if (st >= 2 && st < 3 && ST.elT > 4.6) cab.light.on = Math.random() > 0.35;
    if (st === 2 && ST.elT > 6.2) { ST.rideStep = 3; setCabLight(cab, false); }
    if (st === 3 && ST.elT > 6.8) { ST.rideStep = 4; P.pos.y += (TOP + 1) * H; P.vy = 0; setCabLight(rcab, false); }
    if (st === 4 && ST.elT > 7.4) { ST.rideStep = 5; setCabLight(rcab, true); ding(new V3(2.5, P.pos.y + 1.2, -4.8)); }
    if (st === 5 && ST.elT > 7.9) { ST.rideStep = 6; rcab.target = 1; startRoof(); }
  }
  // ---- azotea ----
  if (ST.phase === 3) {
    ST.roofT += dt;
    const yR = (TOP + 1) * H;
    if (!ST.roofChase && rcab.open > 0.9 && (ST.roofT > 15 || Math.hypot(P.pos.x - 2.5, P.pos.z + 4.6) > 6.5)) {
      ST.roofChase = true; const d = WORLD.roofDoor; d.locked = false; d.setOpen(true); SFX.thump(d.pos.clone(), 1, 60);
      porteraActivate(); S.g.visible = true; setPorteraPos(new V3(6, yR, -4.9)); S.yaw = Math.PI; startChase(); S.windup = 1.0; S.lastSeen.copy(P.pos); S.knowT = 9;
      setTimeout(() => sub('NICO: ¡No! ¡NO! ¡Por la escalera!'), 400);
    }
    const onNb = P.pos.x < -12.2 && P.pos.y < yR - 0.05;
    if (ST.roofChase) {
      if (S.pos.x < -11.7 && S.state !== 'dormant') { S.pos.x = -11.7; S.g.position.copy(S.pos); }
      if (onNb && S.state === 'chase' && (S.pos.x < -10.6 || Math.hypot(S.pos.x + 11.5, S.pos.z + 7.5) < 1.6)) {
        S.state = 'edge'; S.path = []; S.moving = 0;
        if (!ST.edgeSaid) { ST.edgeSaid = true; setTimeout(() => sub('Se ha parado en el borde. No se atreve con el tablón.', 3.5), 600); setObjective('Cruza el tablón. La caseta del edificio de al lado tiene la puerta abierta.'); }
      }
      if (S.state === 'edge') {
        S.yaw = angLerp(S.yaw, Math.atan2(P.pos.x - S.pos.x, P.pos.z - S.pos.z), dt * 3);
        if (!onNb && P.pos.x > -11.9) startChase();
      }
    }
    const E = XW.exitBox;
    if (E && P.pos.x > E.x0 && P.pos.x < E.x1 && P.pos.z > E.z0 && P.pos.z < E.z1 && Math.abs(P.pos.y - E.y) < 0.6) endGame();
  }
}

/* ---------------- volver tras morir en esta parte ---------------- */
// pasos que se paran justo al otro lado de la puerta del piso donde estás
const DOORSTEPS = [{ k: '2A', f: 2, north: true }, { k: '5C', f: 5, north: false }];
function updateDoorSteps(dt) {
  if (ST.phase !== 1 || MODE !== 'play' || ST.dsBusy || S.state !== 'dormant') return;
  for (const o of DOORSTEPS) {
    if (ST['ds_' + o.k]) continue;
    const inside = Math.abs(P.pos.y - o.f * H) < 0.6 && P.pos.x > -11.9 && P.pos.x < -6.1 && (o.north ? P.pos.z < -4.7 : P.pos.z > -1.3);
    ST['dsT_' + o.k] = inside ? (ST['dsT_' + o.k] || 0) + dt : 0;
    if (ST['dsT_' + o.k] > 6) { ST['ds_' + o.k] = true; doorSteps(o); return; }
  }
}
function doorSteps(o) {
  ST.dsBusy = true;
  const d = ROOMDOORS[o.k], y = o.f * H, zc = -3.0, dx = d.pos.x;
  const ok = () => MODE === 'play' || MODE === 'note' || MODE === 'lock';
  const walk = (x0, x1, n, t0, dur) => { for (let i = 0; i < n; i++) setTimeout(() => { if (ok()) SFX.step(new V3(x0 + (x1 - x0) * i / (n - 1), y + 0.1, zc), 'stone', 1.0, false, 0.82); }, (t0 + dur * i / n) * 1000); };
  SFX.keys(new V3(3.2, y + 1, zc), 0.7); sub('Pasos en el pasillo. Despacio. Se acercan.', 3.5);
  walk(3.0, dx + 0.4, 9, 0.6, 5.2);
  setTimeout(() => {
    if (!ok()) { ST.dsBusy = false; return; }
    if (d.open) d.setOpen(false);
    d.locked = true; ST.dsLockText = d.lockedText; d.lockedText = 'Alguien sujeta el picaporte desde fuera.';
    SFX.click(d.pos.clone(), 0.8); setTimeout(() => SFX.click(d.pos.clone(), 0.6), 450);
    sub('Se han parado. Justo detrás de la puerta.', 4); ST.fearHold = 7;
  }, 6200);
  setTimeout(() => {
    d.locked = false; d.lockedText = ST.dsLockText || d.lockedText;
    if (!ok()) { ST.dsBusy = false; return; }
    walk(dx + 0.4, 3.0, 9, 0.2, 5.0); sub('...Se alejan.', 2.5);
  }, 13200);
  setTimeout(() => { ST.dsBusy = false; if (MODE === 'play') sub('NICO: (susurrando) ...¿Por qué no ha entrado?'); }, 19000);
}
// la oyes hablar en voz baja con una vecina en la puerta de un piso, de espaldas; en cuanto te acercas, se mete y cierra
function updateCameo(dt, pf) {
  const c = ST.cam;
  if (!c) {
    if (ST.cameoDone || ST.phase !== 1 || ST.fuseCount < 1 || MODE !== 'play' || S.state !== 'dormant' || ST.dsBusy || ST.visit) return;
    if (![3, 4, 6].includes(pf) || Math.abs(P.pos.y - pf * H) > 0.3 || P.pos.x > 3.5 || P.pos.x < -1.0 || P.pos.z < -4.0 || P.pos.z > -2.0) return;
    ST.cameoDone = true;
    const door = ROOMDOORS[pf + 'A'], y = pf * H;
    door.locked = false; door.target = 1.1; door.open = true; door.col.on = false;
    porteraActivate(); setPorteraPos(new V3(-8.5, y, -3.25)); S.state = 'cameo'; S.moving = 0; S.yaw = Math.PI;   // de espaldas al pasillo, mirando a la puerta
    if (S.voice) S.voice.setMode('off');
    if (!XW.camL) { XW.camL = addLight(0, -50, 0, 0xffb878, 3.2, { i: 0.9, group: 'misc', on: false, flick: 0.15 }); XW.camL.pri = 0.05; }
    XW.camL.pos.set(-8.5, y + 1.3, -5.2); XW.camL.on = true;   // luz de velas dentro del piso de la vecina
    ST.cam = { t: 0, st: 0, line: 0, f: pf, door, cut: false };
    return;
  }
  if (MODE !== 'play' && MODE !== 'note' && MODE !== 'lock') return;
  c.t += dt;
  const y = c.f * H, vp = new V3(-8.5, y + 1.5, -4.6), rp = S.pos.clone().add(new V3(0, 1.5, 0));
  const near = Math.hypot(P.pos.x - S.pos.x, P.pos.z - S.pos.z) < 4.5 && Math.abs(P.pos.y - y) < 1;
  const L = [
    [0.8, 'VECINA: (en voz baja, desde dentro) ...¿Y si se esconde en algún piso?', vp],
    [4.6, 'ROSARIO: Que se esconda. Del edificio no sale. Tú vigila la escalera.', rp],
    [8.6, 'VECINA: ¿Y Pilar? ¿No dirá nada?', vp],
    [12.0, 'ROSARIO: Pilar ya ha hecho su parte. ...A las doce y media, todos abajo. Y que el chico baje tranquilo, ¿eh? Por las buenas.', rp],
  ];
  if (c.st === 0) {
    S.moving = 0;
    if (near && !c.cut) { c.cut = true; c.st = 1; c.t = 0; sub('Rosario se calla de golpe. Sin girarse, entra en el piso.', 3); }
    else if (c.line < L.length && c.t > L[c.line][0]) { const l = L[c.line]; sub(l[1], 3.6, { pos: l[2] }); c.line++; }
    else if (c.line >= L.length && c.t > 17.5) { c.st = 1; c.t = 0; }
  } else if (c.st === 1) {   // entra
    const sp = c.cut ? 1.6 : 1.0;
    if (c.t > 0.3) { S.pos.z -= sp * dt; S.moving = sp; }
    if (S.pos.z < -4.9) { c.st = 2; c.t = 0; S.moving = 0; S.g.visible = false; c.door.setOpen(false); c.door.locked = true; c.door.lockedText = 'Cerrada. Al otro lado, alguien sopla una vela.'; }
  } else if (c.st === 2) {
    if (c.t > 0.6) { ST.cam = null; S.state = 'dormant'; XW.camL.on = false; setTimeout(() => { if (MODE === 'play') sub(c.cut ? 'NICO: ...No me ha mirado. Pero sabía que estaba ahí.' : 'NICO: (susurrando) «Que el chico baje tranquilo»... ¿Bajar adónde?'); }, 500); }
  }
  S.g.position.copy(S.pos); S.g.rotation.y = S.yaw; animPortera(dt);
}
function respawnExtras() {
  ST.cam = null; if (XW.camL) XW.camL.on = false;
  if (ST.visit && !ST.visitDone) { ST.visit = false; ST.visitArrived = false; ST.visitTalk = false; setTimeout(() => GAME.rosVisit(), 2500); }
  if (ST.phase === 3) {
    S.state = 'dormant'; S.g.visible = false; if (S.voice) S.voice.setMode('off');
    const d = WORLD.roofDoor; d.setOpen(false, true); d.locked = true; ST.roofChase = false; ST.roofT = 0;
    return true;
  }
  if (ST.phase === 2) {   // la reunión: antes de la foto ella sigue en el corro; después, vuelve a por ti
    if (ST.escape) { S.state = 'dormant'; S.g.visible = false; setTimeout(() => { if (MODE === 'play' && ST.escape) GAME.ritualChase(true); }, 1800); }
    else ritualPlaceRosario();
    return true;
    if (ST.elev === 'closing') ST.elev = 'open';
    if (ST.elevCalled && XW.cabs.bajo.target === 1) { S.state = 'dormant'; S.g.visible = false; ST.rosSpawnT = 3.0; } else { porteraActivate(); teleportFar(2); S.state = 'patrol'; S.cooldown = 20; }
    return true;
  }
  return false;
}
