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
    `</div><div class="lk">↑ ↓ cambiar · ← → mover · números · <b style="color:#e0a040;font-weight:normal">E</b> probar · ESC salir</div>`;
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
      sub('Faltan casi todas. Solo queda una, con una etiqueta: SÓTANO. Me la llevo.', 3.5); checkpoint(); return;
    }
    sub('Las del 2ºA, el 4ºD y el 5ºC no están. Las tendrá ella... en su casa.', 3.2);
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
    setTimeout(() => {   // alguien pasa por delante de la puerta de su casa y sube
      if (MODE !== 'play' && MODE !== 'note') return;
      SFX.keys(new V3(-1.5, 1, -3.6), 0.7);
      sub('Llaves en el portal. Pasan por delante de la puerta... y suben por la escalera.', 3.4);
    }, 6200);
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
    sub('Dentro del cajón, entre pañuelos: el fusible.', 2.2);
    setTimeout(() => { GAME.takeFuse('4D', new V3(-1.1, 4 * H + 0.7, 3.3)); setTimeout(() => { if (MODE === 'play') { SFX.keys(new V3(1, 4 * H + 1, -3), 0.5); sub('Unas llaves pasan por el rellano. Se paran. Se alejan.', 3.2); } }, 1500); }, 600);
  },
  // tras hablar con Pilar: Rosario sube al 6º a mirar quién ha llamado a su puerta
  rosarioUp6() {
    return;   // quitado: nada de esconderse desde el primer minuto
    if (MODE !== 'play' || S.state !== 'dormant' || ST.phase !== 1) return;
    rosarioComes(6, new V3(-1.5, 6 * H, -3.0), 'Alguien sube la escalera tarareando. Viene al sexto. ¡Apaga la linterna (F) y aléjate de la escalera!');
  },
  callElevator(f) {
    if (ST.phase !== 2) return false;
    if (f === 0 && !ST.elevCalled) { elevArrive(); return true; }
    sub(f === 0 ? 'Ya está aquí. Las puertas abiertas.' : 'El ascensor no viene. Está esperando en el bajo.'); return true;
  },
});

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
  updateRondas(dt, pf);
  if (ST.farVoice) ST.farVoice.update(dt);
  // la emisora de Rosario se calla cuando llega ella
  if (ST.radioHiss && S.state !== 'dormant' && S.pos.distanceTo(XW.radioPos) < 2.2) {
    ST.radioHiss.stop(); ST.radioHiss = null;
    SFX.click(XW.radioPos.clone(), 0.5); M.radioDial.uniforms.emissive.value.setHex(0x000000); XW.radioL.on = false;
  }
  // fase 2: si no llamas al ascensor, baja él solo
  if (ST.phase === 2 && !ST.elevCalled) { ST.elevAuto = (ST.elevAuto || 0) + dt; if (ST.elevAuto > 14) elevArrive(); }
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
function respawnExtras() {
  if (ST.phase === 3) {
    S.state = 'dormant'; S.g.visible = false; if (S.voice) S.voice.setMode('off');
    const d = WORLD.roofDoor; d.setOpen(false, true); d.locked = true; ST.roofChase = false; ST.roofT = 0;
    return true;
  }
  if (ST.phase === 2) {
    if (ST.elev === 'closing') ST.elev = 'open';
    if (ST.elevCalled && XW.cabs.bajo.target === 1) { S.state = 'dormant'; S.g.visible = false; ST.rosSpawnT = 3.0; } else { porteraActivate(); teleportFar(2); S.state = 'patrol'; S.cooldown = 20; }
    return true;
  }
  return false;
}
