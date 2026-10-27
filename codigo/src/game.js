/* =====================================================================
   BLOQUE 13 — jugador, historia, interfaz y bucle principal.
   ===================================================================== */
const $ = (id) => document.getElementById(id);
const UI = {
  hud: $('hud'), obj: $('objText'), fuses: $('fuses'), prompt: $('prompt'), subs: $('subs'), dot: $('dot'),
  stam: $('stam').querySelector('b'), batt: $('batt').querySelector('b'), slats: $('slats'), note: $('note'), fade: $('fade'),
  flashc: $('flashc'), card: $('card'), menu: $('menu'), pause: $('pause'), dead: $('dead'), end: $('end'),
  deadTxt: $('deadTxt'), deadSub: $('deadSub'), endTxt: $('endTxt'),
};
const SET = { sens: 1, bright: 1 };
const P = { pos: new V3(-9, 0, 2.4), vel: new V3(), yaw: 0, pitch: 0, eyeH: 1.62, crouch: false, stam: 1, batt: 1, fl: false, flOn: true, bob: 0,
  stepAcc: 0, vy: 0, hidden: null, hiddenSeen: false, surf: 'stone', exhausted: false, breathT: 0, shake: 0 };
const KEYS = {};
const BREATH_ON = false;
let MODE = 'menu';
const AMBIENT_SFX = false;
const ST = { phase: 0, fuses: {}, fuseCount: 0, panelSeen: false, frontTried: false, pizzaLeft: false, noteRead: false, knocked: false,
  checkpoint: null, deaths: 0, chases: 0, playT: 0, fear: 0, hbT: 0, distantT: 14, dragT: 40, whisperT: 25, knockT: 40, stareArmed: false, stareT: 0,
  elevT: -1, mirrorDone: false, best: null, subT: 0, killT: 0, killKind: '', tvLoop: null, lostLines: 0 };

/* ---------------- utilidades de interfaz ---------------- */
// Subtítulos que se escriben letra a letra, con un "blip" por letra (como una radio).
// Cada voz tiene su tono: Nico, la voz tras la puerta (grave y apagada) y los avisos.
const VOICES = {
  NICO: { f: 330, v: 120, vol: 0.16, type: 'triangle', dur: 0.03 },
  VECINA: { f: 240, v: 40, vol: 0.16, type: 'triangle', dur: 0.04, muffle: 1300 },
  ROSARIO: { f: 175, v: 30, vol: 0.2, type: 'triangle', dur: 0.05, muffle: 1400 },
  PILAR: { f: 230, v: 45, vol: 0.17, type: 'triangle', dur: 0.04, muffle: 2400 },
  VOZ: { f: 190, v: 45, vol: 0.2, type: 'triangle', dur: 0.05, muffle: 900 },
  EMISORA: { f: 260, v: 70, vol: 0.16, type: 'square', dur: 0.03, muffle: 1500 },
  _: { f: 520, v: 60, vol: 0.08, type: 'sine', dur: 0.025 },
};
function escHtml(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function sub(text, dur, o = {}) {
  if (!text) return;
  clearTimeout(ST.typeTO);
  const m = /^([A-ZÁÉÍÓÚÑ ]+):\s*(.*)$/.exec(text);
  const who = m ? m[1] : null, body = m ? m[2] : text;
  const head = who ? `<span class="who">${who}:</span> ` : '';
  const vc = Object.assign({}, VOICES[who] || VOICES._, o.voice || {});
  const pos = o.pos || null;
  ST.subT = (dur || Math.max(2.6, text.length * 0.06)) + body.length * 0.035;
  let i = 0;
  const step = () => {
    i++;
    UI.subs.innerHTML = head + escHtml(body.slice(0, i)) + `<span style="visibility:hidden">${escHtml(body.slice(i))}</span>`;
    const ch = body[i - 1];
    if (ch && /[A-Za-z0-9ÁÉÍÓÚÑáéíóúñü¿¡]/.test(ch) && MODE !== 'pause') SFX.blip(vc, pos);
    if (i < body.length) ST.typeTO = setTimeout(step, /[.,…?!:]/.test(ch) && body[i] === ' ' ? 170 : 35);
  };
  step();
}
function setObjective(t) { UI.obj.textContent = t; UI.obj.parentElement.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 700 }); }
function fusesObjective() {
  const l = ['2A', '4D', '5C'].map(k => (ST.fuses[k] ? '✓ ' : '') + k.replace(/(\d)/, '$1º')).join(' · ');
  return ST.fuseCount >= 3 ? 'Vuelve al cuadro de CONTADORES, en el bajo.' : `Recupera los 3 fusibles: ${l}`;
}
function makeNoise(pos, radius) { hear(pos, radius); }
function flash(color, amt = 0.8) { POST.flashCol.value.set(color); POST.flash.value = amt; }

/* ---------------- sonidos propios del juego ---------------- */
function mumble(pos, dur = 2.4, pitch = 215) {
  if (!SND.ctx) return; const t0 = now(); const out = spatial(pos, { vol: 0.9, rev: 0.35, ref: 1.0 });
  const o = SND.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = pitch;
  const f1 = filt('bandpass', 700, 4), f2 = filt('bandpass', 1300, 6), lp = filt('lowpass', 1400); const g = gainNode(0);
  o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(lp); lp.connect(out.input);
  let t = t0;
  while (t < t0 + dur) {
    const d = rnd(0.09, 0.22);
    o.frequency.setValueAtTime(pitch * rnd(0.85, 1.2), t);
    f1.frequency.setValueAtTime(rnd(450, 900), t); f2.frequency.setValueAtTime(rnd(1000, 1900), t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(rnd(0.25, 0.6), t + d * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + d);
    t += d + (Math.random() < 0.2 ? rnd(0.1, 0.3) : 0.02);
  }
  o.start(t0); o.stop(t + 0.1);
}
function paper() { if (!SND.ctx) return; const t = now(); const out = flat(0.35, 0.05); const s = nsrc('white'); const bp = filt('bandpass', 3800, 0.7); const g = gainNode(0); for (let i = 0; i < 4; i++) { g.gain.setValueAtTime(0.0001, t + i * 0.07); g.gain.linearRampToValueAtTime(rnd(0.3, 0.7), t + i * 0.07 + 0.02); g.gain.linearRampToValueAtTime(0.0001, t + i * 0.07 + 0.06); } s.connect(bp); bp.connect(g); g.connect(out.input); s.start(t, Math.random(), 0.4); }

/* ---------------- la pizza (en la mano) ---------------- */
let pizzaVM = null, pizzaTable = null, note6B = null;
function buildViewmodel() {
  pizzaVM = new THREE.Group();
  const b = boxMesh(M.woodPlain, -0.18, 0.18, -0.03, 0.03, -0.18, 0.18, { fitFaces: { '+y': [0, 0, 1, 1] } });
  b.material = M.pizzaM;
  pizzaVM.add(b); pizzaVM.position.set(0.24, -0.36, -0.52); pizzaVM.rotation.set(0.35, -0.25, 0.05);
  pizzaVM.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  camera.add(pizzaVM); SHADOW_HIDE.push(pizzaVM);
}

/* ---------------- entrada ---------------- */
const keyTag = () => window.TOUCH && TOUCH.on ? '' : '<b>[E]</b> ';   // en el móvil se usa el botón USAR
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
const isLocked = () => document.pointerLockElement === canvas;
function lockPointer() { try { const r = canvas.requestPointerLock && canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { } }
let drag = null;
document.addEventListener('mousemove', (e) => {
  if (MODE !== 'play') return;
  let dx = 0, dy = 0;
  if (isLocked()) { dx = e.movementX; dy = e.movementY; }
  else if (drag) { dx = e.clientX - drag.x; dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; }
  else return;
  const k = 0.0022 * SET.sens;
  P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.35, 1.35);
});
canvas.addEventListener('mousedown', (e) => { if (MODE === 'play') { if (!isLocked()) lockPointer(); drag = { x: e.clientX, y: e.clientY }; } });
document.addEventListener('mouseup', () => { drag = null; });
document.addEventListener('pointerlockchange', () => { if (!isLocked() && MODE === 'play' && !ST.ignoreUnlock) pauseGame(); ST.ignoreUnlock = false; });
document.addEventListener('keydown', (e) => {
  KEYS[e.code] = true;
  if (MODE === 'lock') { lockKey(e); return; }
  if (MODE === 'dlg') { if (e.code === 'Escape') return; dlgKey(e); return; }
  if (e.code === 'Escape') { if (MODE === 'play' && !isLocked()) pauseGame(); else if (MODE === 'pause') resumeGame(); else if (MODE === 'note') closeNote(); return; }
  if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'Enter') {
    if (MODE === 'note') { closeNote(); return; }
    if (MODE !== 'play') return;
    if (P.hidden) { unhide(); return; }
    if (ST.best) ST.best.use();
  }
  if (MODE !== 'play') return;
  if (e.code === 'KeyF') { if (!ST.hasFL) { sub('NICO: No llevo linterna.', 1.8); return; } P.fl = !P.fl; SFX.click(null, 0.45); }
  if (e.code === 'KeyC' || e.code === 'ControlLeft') { P.crouch = !P.crouch; }
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
});
document.addEventListener('keyup', (e) => { KEYS[e.code] = false; });
window.addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; });

/* ---------------- jugador ---------------- */
function updateBreath(dt) {
  if (!BREATH_ON) return;     // jadeo desactivado de momento: se buscará uno mejor
  // jadeo: empieza cuando queda poco aliento y se va calmando mientras se recupera
  const B = P.exhausted ? 1 : clamp((0.6 - P.stam) / 0.45, 0, 1);
  if (B > 0.02) {
    P.breathT -= dt;
    if (P.breathT <= 0) {
      const vol = (P.hidden ? 0.16 : 0.26) + 0.4 * B;
      if (SND.rec && SND.rec.breathOut && SND.rec.breathOut.length) {     // tu jadeo grabado
        const hasIn = SND.rec.breathIn && SND.rec.breathIn.length;
        P.breathIn = hasIn ? !P.breathIn : false;
        const d = SFX.pant(P.breathIn ? 'recIn' : 'recOut', B, P.breathIn ? vol * 0.9 : vol) || 0.8;
        // tras coger aire se suelta casi enseguida; tras soltarlo, la pausa depende del cansancio
        P.breathT = P.breathIn ? d * 0.75 : d * 0.8 + lerp(1.0, 0.02, B) * (0.85 + Math.random() * 0.3);
        if (B > 0.6) makeNoise(P.pos, 1.5 + 1.5 * B);
        return;
      }
      const period = lerp(1.7, 0.62, B);
      P.breathIn = !P.breathIn;
      SFX.pant(P.breathIn ? 'in' : 'out', B, (P.hidden ? 0.08 : 0.12) + 0.22 * B);
      P.breathT = period * (P.breathIn ? 0.42 : 0.58) * (0.92 + Math.random() * 0.16);
      if (!P.breathIn && B > 0.6) makeNoise(P.pos, 1.5 + 1.5 * B);
    }
  } else P.breathT = 0;
}
function updatePlayer(dt) {
  const turn = ((KEYS.ArrowLeft ? 1 : 0) - (KEYS.ArrowRight ? 1 : 0)) * 2.1 * SET.sens;
  P.yaw += turn * dt;
  if (KEYS.ArrowUp && !KEYS.KeyW) P.pitch = clamp(P.pitch + dt * 1.2, -1.35, 1.35);
  if (P.hidden) {
    P.yaw = P.hidden.yaw + clamp(angDiff(P.yaw, P.hidden.yaw), -0.6, 0.6); P.pitch = clamp(P.pitch, -0.4, 0.3);
    P.pos.copy(P.hidden.inP); P.vel.set(0, 0, 0);
    P.stam = Math.min(1, P.stam + dt / 7); updateBreath(dt);
    placeCamera(dt, 1.52); return;
  }
  let fw = (KEYS.KeyW || KEYS.KeyZ ? 1 : 0) - (KEYS.KeyS ? 1 : 0), st = (KEYS.KeyD ? 1 : 0) - (KEYS.KeyA || KEYS.KeyQ ? 1 : 0);
  const tc = window.TOUCH && TOUCH.on && (TOUCH.mx || TOUCH.my);
  if (tc) { fw = TOUCH.my; st = TOUCH.mx; }   // joystick del móvil
  const moving = Math.abs(fw) > 0.06 || Math.abs(st) > 0.06;
  const wantRun = (KEYS.ShiftLeft || KEYS.ShiftRight || (window.TOUCH && TOUCH.run)) && fw > 0 && !P.exhausted;
  if (wantRun && P.crouch) P.crouch = false;
  const running = wantRun && moving;
  const speed = P.crouch ? 1.15 : running ? 4.0 : 2.15;
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  let wx = -sy * fw + cy * st, wz = -cy * fw - sy * st; const wl = Math.hypot(wx, wz) || 1;
  const amt = moving ? Math.min(1, Math.hypot(fw, st)) : 0; wx = wx / wl * speed * amt; wz = wz / wl * speed * amt;
  const k = Math.min(1, dt * 10); P.vel.x += (wx - P.vel.x) * k; P.vel.z += (wz - P.vel.z) * k;
  const np = new V3(P.pos.x + P.vel.x * dt, P.pos.y, P.pos.z + P.vel.z * dt);
  pushOut(np, 0.3, P.pos.y + 0.38, P.pos.y + P.eyeH + 0.1);
  const g = groundAt(np.x, np.z, P.pos.y);
  if (g.y > -1e8) {
    if (g.y >= P.pos.y - 0.4) { P.pos.y += (g.y - P.pos.y) * Math.min(1, dt * 16); if (Math.abs(g.y - P.pos.y) < 0.004) P.pos.y = g.y; P.vy = 0; }
    else { P.vy -= 20 * dt; P.pos.y = Math.max(g.y, P.pos.y + P.vy * dt); if (P.pos.y === g.y) P.vy = 0; }
    P.surf = g.surf;
  }
  P.pos.x = np.x; P.pos.z = np.z;
  // aliento
  P.stam = 1; P.exhausted = false;   // sin aguante: se puede correr siempre (como en Fears to Fathom)
  updateBreath(dt);
  // pasos
  const hs = Math.hypot(P.vel.x, P.vel.z);
  // un ciclo de balanceo por paso; el pie suena al llegar al punto bajo
  const stride = running ? 1.05 : P.crouch ? 0.55 : 0.78;
  const prevB = P.bob;
  if (hs > 0.15) P.bob += hs * dt / stride; else P.bob += (Math.round(P.bob) - P.bob) * Math.min(1, dt * 6);
  if (Math.floor(P.bob) > Math.floor(prevB) && hs > 0.3) {
    SFX.step(null, P.surf, running ? 0.5 : P.crouch ? 0.1 : 0.24, running);
    makeNoise(P.pos, running ? 9.5 : P.crouch ? 0.7 : 3.0);
  }
  P.eyeH = lerp(P.eyeH, P.crouch ? 1.02 : 1.62, Math.min(1, dt * 9));
  placeCamera(dt, P.eyeH, hs, running);
}
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function placeCamera(dt, eye, hs = 0, running = false) {
  const bobA = Math.min(1, hs / 2.0) * (running ? 0.022 : P.crouch ? 0.006 : 0.011);
  const by = -Math.abs(Math.sin(P.bob * Math.PI)) * bobA, bx = Math.sin(P.bob * Math.PI) * bobA * 0.35;
  camera.position.set(P.pos.x + Math.cos(P.yaw) * bx, P.pos.y + eye + by, P.pos.z - Math.sin(P.yaw) * bx);
  P.shake = Math.max(0, P.shake - dt * 1.5);
  const sh = P.shake * P.shake;
  camera.rotation.set(P.pitch + (Math.random() - 0.5) * sh * 0.08, P.yaw + (Math.random() - 0.5) * sh * 0.08, (Math.random() - 0.5) * sh * 0.05);
  if (pizzaVM) { pizzaVM.position.y = -0.36 + by * 0.6; pizzaVM.position.x = 0.24 + bx * 0.5; }
}
function updateFlashlight(dt, t) {
  P.batt = 1;   // la linterna no se gasta
  let on = ST.hasFL && P.fl && P.batt > 0;
  let k = 1;
  if (on) {
    if (P.batt < 0.15) k = Math.random() < 0.08 ? 0 : 0.55 + P.batt * 3;
  }
  P.flOn = on && k > 0.1;
  U.flOn.value = on ? k : 0;
  const fwd = new V3(0, 0, -1).applyQuaternion(camera.quaternion);
  const lagK = Math.min(1, dt * 14);
  U.flDir.value.lerp(fwd, lagK).normalize();
  const right = new V3(1, 0, 0).applyQuaternion(camera.quaternion);
  // la linterna va en la mano: abajo a la derecha, así las sombras se ven
  const fwdF = new V3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  U.flPos.value.copy(camera.position).addScaledVector(right, 0.24).addScaledVector(fwdF, 0.12).add(new V3(0, -0.32, 0));
  // hablando con un vecino: la linterna le apunta a la cara
  if (MODE === 'dlg' && ST.hasFL && typeof DLG !== 'undefined' && DLG.npc && DLG.npc.g.visible) { const fp = DLG.npc.g.position.clone().add(new V3(0, 1.5, 0)); U.flPos.value.copy(camera.position).addScaledVector(right, 0.12).add(new V3(0, -0.18, 0)); U.flDir.value.copy(fp.sub(U.flPos.value).normalize()); U.flOn.value *= 0.55; }
  // en el susto la luz le da de lleno en la cara
  if (MODE === 'kill' || MODE === 'dead') { U.flOn.value = P.batt > 0 ? 1 : 0.6; U.flDir.value.copy(fwd); U.flPos.value.copy(camera.position).addScaledVector(right, 0.06).add(new V3(0, -0.1, 0)); }
}

/* ---------------- interacción ---------------- */
function updateInteract() {
  ST.best = null;
  if (P.hidden) { UI.prompt.innerHTML = keyTag() + 'Salir del armario'; return; }
  const cam = camera.position, fwd = new V3(0, 0, -1).applyQuaternion(camera.quaternion);
  let best = null, bs = -1e9, bt = '';
  for (const it of INTER) {
    const d = cam.distanceTo(it.p); if (d > it.r) continue;
    const to = it.p.clone().sub(cam).divideScalar(d || 1);
    const dot = fwd.dot(to);
    if (dot < 0.8 && d > 0.75) continue;
    const text = it.text(); if (!text) continue;
    const sc = dot * 2 - d * 0.35;
    if (sc <= bs) continue;
    const end = cam.clone().lerp(it.p, Math.max(0, (d - 0.2) / d));
    if (segBlocked(cam, end, it.ignore)) continue;
    best = it; bs = sc; bt = text;
  }
  ST.best = best;
  UI.prompt.innerHTML = best ? `${keyTag()}${bt}` : '';
}

/* ---------------- GAME: acciones de la historia ---------------- */
const GAME = {
  hide(hd) {
    P.hidden = hd; P.hiddenSeen = S.state === 'chase' && S.losT < 0.9;
    P.yaw = hd.yaw; P.pitch = 0; P.crouch = false; UI.slats.classList.add('on');
    playRec('closetOpen', hd.outP.clone().add(new V3(0, 1, 0)), 0.5); makeNoise(hd.outP, 2.2);
    if (pizzaVM) pizzaVM.visible = false;
  },
  openNote(id, cb) {
    MODE = 'note'; ST.noteCb = cb || null; paper();
    UI.note.innerHTML = NOTES[id] + '<div class="close">' + (window.TOUCH && TOUCH.on ? 'Toca para cerrar' : '[E] cerrar') + '</div>'; UI.note.style.display = 'block'; UI.prompt.innerHTML = '';
  },
  tryFrontDoor(d) {
    if (ST.phase === 0) { sub('NICO: Primero la pizza. El 6ºB.'); return true; }
    if (ST.phase >= 2) {
      if (!ST.photo) { SFX.click(d.pos.clone(), 0.5); sub('NICO: Ya abre... Pero sin pruebas no me va a creer nadie. Primero, la foto.', 3.4); return true; }
      // con la foto: el portal abre y sales a la calle
      d.locked = false; d.setOpen(true); SFX.buzzer(d.pos.clone(), 1.2); P.shake = 0.3;
      if (!ST.exitSaid) { ST.exitSaid = true; setTimeout(() => sub('NICO: ¡Abre! ¡Fuera, fuera!', 1.8), 300); }
      return true;
    }
    if (ST.phase === 1) {
      SFX.click(d.pos.clone(), 0.6); makeNoise(d.pos, 3.5);
      sub('La cerradura es eléctrica. Sin luz no abre.');
      if (!ST.frontTried) { ST.frontTried = true; setObjective(ST.panelSeen ? fusesObjective() : 'Busca el cuadro de la luz: cuarto de CONTADORES, en el bajo.'); }
      return true;
    }
    d.locked = false; return false;
  },
  panelText() { if (ST.phase === 2) return null; return ST.phase === 1 && ST.fuseCount >= 3 ? 'Poner los fusibles' : 'Mirar el cuadro de la luz'; },
  usePanel() {
    if (ST.phase === 0) { sub('NICO: El cuadro de la luz. Mejor no tocar nada.'); return; }
    if (ST.fuseCount < 3) { GAME.openNote('panel', () => { if (!ST.panelSeen) { ST.panelSeen = true; checkpoint(); } setObjective(fusesObjective()); }); return; }
    powerOn();
  },
  knock6B(d) {
    if (ST.knocked) return d.locked;
    ST.knocked = true; SFX.knock(d.pos.clone(), 1); makeNoise(d.pos, 4);
    const vp = d.pos.clone().add(new V3(0, 0, -1.4));
    if (typeof NPC !== 'undefined' && NPC.pilar) {   // Pilar abre y te habla en persona
      setTimeout(() => sub('VOZ: ...¿Quién es?', 2.2, { pos: vp }), 1400);
      setTimeout(() => sub('NICO: ¡Pizza! Para el sexto B.', 2.2), 3000);
      setTimeout(() => { if (MODE === 'play') npcDoorTalk('pilar', 0.5, 1.5); else setTimeout(() => npcDoorTalk('pilar', 0.5, 1.5), 1500); }, 4800);
      return true;
    }
    setTimeout(() => { sub('VOZ: Pase, hijo, pase... Está abierto. Deje la pizza en la mesa.', 3.5, { pos: vp }); }, 1500);
    setTimeout(() => { d.locked = false; d.ajar(); playRec('doorOpen', d.pos.clone(), 0.6, 0.85); setObjective('Entra en el 6ºB y deja la pizza en la mesa.'); }, 4300);
    return true;
  },
  table6BText() { if (!ST.knocked || (typeof NPC !== 'undefined' && NPC.pilar)) return null; if (!ST.pizzaLeft) return 'Dejar la pizza'; if (!ST.noteRead) return 'Leer la nota'; return null; },
  useTable6B() {
    if (!ST.pizzaLeft) {
      ST.pizzaLeft = true; if (pizzaVM) { camera.remove(pizzaVM); pizzaVM = null; }
      const tp = WORLD.table6B;
      pizzaTable = boxMesh(M.pizzaM, -0.18, 0.18, 0, 0.06, -0.18, 0.18, { fitFaces: { '+y': [0, 0, 1, 1] } }); pizzaTable.position.set(tp.x + 0.25, tp.y, tp.z); pizzaTable.rotation.y = 0.3; scene.add(pizzaTable);
      note6B = boxMesh(M.noteM, -0.11, 0.11, 0, 0.012, -0.15, 0.15, { fit: [0, 0, 1, 1] }); note6B.position.set(tp.x - 0.35, tp.y, tp.z + 0.05); note6B.rotation.y = -0.2; scene.add(note6B);
      SFX.thump(tp.clone(), 0.3, 160);
      setTimeout(() => sub('NICO: ¿Hola? ¿Señora? ...Aquí hay una nota.'), 600);
      setObjective('Lee la nota de la mesa.');
      return;
    }
    if (!ST.noteRead) { ST.noteRead = true; GAME.openNote('6B', blackout); }
  },
  takeFuse(id, pos) {
    ST.fuses[id] = true; ST.fuseCount++; SFX.pickup(); makeNoise(pos, 2);
    sub(`Fusible (${ST.fuseCount}/3).`, 2.2);
    setObjective(fusesObjective()); checkpoint();
  },
  addBattery() { P.batt = Math.min(1, P.batt + 0.55); SFX.pickup(); sub('Pilas nuevas para la linterna.', 2.2); },
  onChaseStart() { ST.chases++; P.shake = 0.6; if (ST.visit) setTimeout(() => GAME.kill('casa'), 250); },
  onChaseLost() { if (ST.lostLines++ % 2 === 0) setTimeout(() => sub(pick(['NICO: (jadea) ...Se ha ido. Creo.', 'NICO: No me ha visto. No me ha visto.', 'NICO: Silencio. Silencio...'])), 1200); },
  kill(kind) {
    if (MODE !== 'play') return;
    MODE = 'kill'; ST.killT = 0; ST.killKind = kind; ST.deaths++; ST.killStage = 0;
    if (P.hidden) { const hd = P.hidden; P.hidden = null; UI.slats.classList.remove('on'); P.pos.copy(hd.outP); P.yaw = hd.yaw; if (pizzaVM) pizzaVM.visible = true; }
    S.state = 'kill';
    // la cámara se gira de golpe hacia ella
    let dx = S.pos.x - P.pos.x, dz = S.pos.z - P.pos.z;
    if (Math.hypot(dx, dz) < 0.05) { dx = -Math.sin(P.yaw); dz = -Math.cos(P.yaw); }
    ST.killYaw0 = P.yaw; ST.killYaw1 = P.yaw + angDiff(Math.atan2(-dx, -dz), P.yaw); ST.killPitch0 = P.pitch;
    const pr = S.parts; pr.root.rotation.set(-0.05, 0, 0); pr.headP.rotation.set(0, 0, 0);
    pr.arms.forEach((a, i) => { a.sh.rotation.set(-1.5, 0, (i ? 1 : -1) * 0.75); a.el.rotation.x = -0.2; });
    ST.killD0 = 1.9; ST.killD1 = 0.85; ST.fov0 = camera.fov; ST.swellDone = false; ST.killMax = 0;
    { // que no se meta en una pared al echarse hacia atrás
      P.yaw = ST.killYaw1; placeCamera(0, P.eyeH); const fw = new V3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); let free = 2.4;
      for (let d = 2.7; d >= 0.9; d -= 0.1) { const e = camera.position.clone().addScaledVector(fw, d); if (!segBlocked(camera.position, e) && !segBlocked(camera.position, e.clone().add(new V3(0, -1.2, 0)))) { free = d - 0.3; break; } free = 0.85; }
      ST.killMax = Math.max(0.85, free); P.yaw = ST.killYaw0;
    }
    placeKillPortera(ST.killD0);
    if (S.model) {
      S.model.rotation.set(0, 0, 0); animPortera(0.0001);
      if (!S.headBone) S.model.traverse(o => { if (o.isBone && o.name === 'Head') S.headBone = o; });
      if (S.headBone) ST.headQ0 = S.headBone.quaternion.clone();
      ST.limbQ0 = S.bones ? ['LeftArm', 'RightArm', 'Spine02'].filter(k => S.bones[k]).map(k => ({ b: S.bones[k], q: S.bones[k].quaternion.clone(), k })) : [];
    }
    ST.killSide = -1.1; ST.killRoll = 0;   // entra siempre por la izquierda, desde abajo
    // un instante de silencio absoluto antes del golpe
    duckWorld(true, 0.012); setRiser(0, true); if (S.voice) S.voice.setMode('off');
    P.shake = 0; POST.tunnel.value = 0.5; ST.glOn = false; ST.glT = 0;
    if (pizzaVM) pizzaVM.visible = false; UI.hud.classList.remove('on'); clearTimeout(ST.typeTO); UI.subs.innerHTML = '';
    UI.prompt.innerHTML = ''; UI.slats.classList.remove('on');
  },
};
function closeNote() {
  UI.note.style.display = 'none'; MODE = 'play'; paper();
  const cb = ST.noteCb; ST.noteCb = null; if (cb) cb();
}
function unhide() {
  const hd = P.hidden; P.hidden = null; P.hiddenSeen = false; UI.slats.classList.remove('on');
  if (pizzaVM) pizzaVM.visible = true;
  P.pos.copy(hd.outP); playRec('closetClose', hd.outP.clone().add(new V3(0, 1, 0)), 0.5); makeNoise(hd.outP, 3.2);
}
function checkpoint() { ST.checkpoint = { pos: P.hidden ? P.hidden.outP.clone() : P.pos.clone(), yaw: P.yaw }; }

/* ---------------- secuencias ---------------- */
function blackout(silent) {
  ST.phase = 1; WORLD.power = 'off'; WORLD.stairTimer = 0;
  if (M.shade6B) M.shade6B.uniforms.emissive.value.setHex(0x080604); if (WORLD.bulb6B) WORLD.bulb6B.material = M.dark;
  SFX.blackout(); flash(0x000000, 1); P.shake = 0.3;
  if (SND.loops.amb) SND.loops.amb.hum.gain.setTargetAtTime(0, now(), 0.2);
  if (!silent) {
    setTimeout(() => sub('NICO: No, no, no... ¿Se ha ido la luz?'), 1200);
    setTimeout(() => sub('NICO: Vale. Linterna. Para abajo y a la calle.'), 4300);
  }
  setObjective('Sal del edificio. Baja al portal sin hacer ruido.');
  ST.hasFL = true; P.fl = true;   // la linterna te la da Pilar justo antes del apagón
  // el edificio cambia
  for (const k of ['2A', '5C']) { const d = ROOMDOORS[k]; d.locked = false; }   // abiertas pero CERRADAS: hay que encontrarlas (el 4ºD sigue con llave)
  WORLD.tvOn = true; WORLD.tvLight.on = true; ST.tvLoop = loopNoise(WORLD.tvPos, 'white', 2600, 0.6, 0.35);
  for (const fl of WORLD.candles) fl.visible = true; WORLD.candleLight.on = true;
  checkpoint();
}
function powerOn() {
  ST.phase = 2; WORLD.power = 'on';
  SFX.powerOn(); flash(0xffffff, 0.5);
  if (SND.loops.amb) SND.loops.amb.hum.gain.setTargetAtTime(0.035, now(), 0.5);
  sub('NICO: ¡Luz! El portal ya abrirá...', 3);
  setTimeout(() => sub('NICO: ...Pero, ¿quién me va a creer? ¿Una portera y un bloque entero? Me tomarán por loco.'), 3600);
  setTimeout(() => sub('Abajo, en el sótano, empiezan a tararear. Muchas voces a la vez. La misma copla.', 4), 8400);
  setTimeout(() => { sub('NICO: Están todos abajo. Necesito una prueba. Una foto.'); setObjective('Baja al sótano y haz una foto de la reunión.'); }, 13000);
  setObjective('La luz ha vuelto.');
  WORLD.tvOn = false; WORLD.tvLight.on = false; if (ST.tvLoop) ST.tvLoop.stop();
  for (const fl of WORLD.candles) fl.visible = false; WORLD.candleLight.on = false;
  const fd = WORLD.frontDoor;
  setTimeout(() => SFX.buzzer(fd.pos.clone(), 2.2), 1200);
  // todos bajan a la reunión
  GAME.startRitual();
  checkpoint();
}
function endGame() {
  MODE = 'end'; UI.hud.classList.remove('on', 'cine'); UI.prompt.innerHTML = '';
  if (isLocked()) { ST.ignoreUnlock = true; document.exitPointerLock(); }
  const mins = Math.floor(ST.playT / 60), secs = Math.floor(ST.playT % 60);
  const hh = String(1 + Math.floor((13 + mins) / 60)).padStart(2, '0'), mm = String((13 + mins) % 60).padStart(2, '0');
  const P_ = [];
  if (ST.called) {
    P_.push(`Nico llamó al 091 desde la cabina de la esquina a ${hh === '01' ? 'la' : 'las'} ${hh}:${mm}. La patrulla estuvo dentro del Bloque 13 cuarenta minutos.`);
    P_.push('En el sótano encontraron sillas, velas apagadas y un tocadiscos. «Una reunión de vecinos», firmó Rosario en el acta. Nadie más quiso declarar.');
    P_.push(ST.toldMarisa ? 'Marisa durmió esa noche en comisaría. Fue la primera vecina en salir del Bloque 13 en dieciséis años. Al día siguiente se fue a casa de su hermana, en otro barrio, sin volver a por sus cosas.'
      : 'Nadie preguntó por la chica del tercero B. Nadie sabía que existía. A la semana, en su buzón ya ponía otro nombre.');
    P_.push(ST.toldLucia ? 'El grupo de menores reabrió el caso de Lucía. En comisaría había una denuncia de hacía un mes: «fuga voluntaria», firmada por la madre. La firma no era de Pilar.'
      : 'De Lucía no se habló esa noche. En el sexto B la luz no se encendió.');
  } else {
    P_.push(`Nico salió por el portal a ${hh === '01' ? 'la' : 'las'} ${hh}:${mm} y no paró de correr hasta la cabina de la esquina.`);
  }
  P_.push('La foto del sótano tardaría una semana en revelarse. Hasta entonces Nico no se fijó en lo que había en la pared, detrás de Rosario: una foto suya con la gorra de la pizzería, hecha desde la acera de enfrente. Era de hacía un mes.');
  P_.push('A la mañana siguiente, en la pizzería, el pedido seguía clavado en el tablón: «Bloque 13, 6ºB. Que lo suba el chico nuevo».');
  UI.endTxt.innerHTML = P_.map(t => `<p>${t}</p>`).join('') +
    `<p style="color:#8a8378;font-size:20px">Tiempo: ${mins} min ${secs} s · Veces atrapado: ${ST.deaths} · Persecuciones: ${ST.chases}${ST.called ? ' · Lo que contaste: ' + ((ST.toldMarisa ? 1 : 0) + (ST.toldLucia ? 1 : 0)) + ' de 2' : ''}</p>
  <p style="color:#a3121b">Capítulo 2: EL REVELADO</p>`;
  UI.end.classList.add('on'); UI.fade.style.opacity = 0;
  setTension(0, false); setRiser(0, true); POST.tunnel.value = 0; POST.glitch.value = 0; if (S.voice) S.voice.setMode('off');
}
function respawn() {
  UI.dead.classList.remove('on');
  POST.glitch.value = 0; POST.blackA.value = 0; POST.tunnel.value = 0; POST.flash.value = 0;
  ST.near = 0; setRiser(0, true); duckWorld(false, 0.3);
  if (ST.fov0) { camera.fov = ST.fov0; camera.updateProjectionMatrix(); }
  if (S.model) S.model.rotation.set(0, 0, 0);
  if (S.headBone && ST.headQ0) S.headBone.quaternion.copy(ST.headQ0);
  if (pizzaVM) pizzaVM.visible = true;
  const cp = ST.checkpoint || { pos: new V3(-9, 0, 2.4), yaw: 0 };
  P.pos.copy(cp.pos); P.yaw = cp.yaw; P.pitch = 0; P.vel.set(0, 0, 0); P.stam = 1; P.exhausted = false; P.hidden = null; P.crouch = false;
    if (respawnExtras()) { }
  else { S.state = 'dormant'; S.g.visible = false; S.path = []; S.seeAcc = 0; }
  S.voice && S.state !== 'dormant' && S.voice.setMode('hum');
  UI.fade.style.transition = 'none'; UI.fade.style.opacity = 1;
  requestAnimationFrame(() => { UI.fade.style.transition = 'opacity 1.2s'; UI.fade.style.opacity = 0; });
  MODE = 'play'; lockPointer();
}

/* ---------------- historia por fotograma ---------------- */
function updateStory(dt) {
  ST.playT += dt;
  const pf = Math.round((P.pos.y + 0.4) / H);
  // sonidos del edificio
  // mueble arrastrado en el piso de arriba (grabación)
  ST.dragT -= dt;
  if (ST.dragT < 0) { ST.dragT = ST.pizzaLeft ? rnd(30, 55) : rnd(55, 95); if (pf < 6) playRec('drag', new V3(rnd(-8, 2.5), (pf + 1) * H + 0.3, rnd(-7, 4)), 1.0, 1); }
  // sonidos ambiente sintetizados: desactivados hasta tener las grabaciones nuevas aprobadas
  if (AMBIENT_SFX) ST.distantT -= dt; if (ST.distantT < 0) { const intense = ST.pizzaLeft; ST.distantT = intense ? rnd(5, 12) : rnd(9, 20); SFX.distant(intense); }
  if (AMBIENT_SFX && ST.phase === 1) {
    ST.knockT -= dt;
    if (ST.knockT < 0) {
      ST.knockT = rnd(35, 70);
      const doors = DOORS.filter(d => d.locked && d.floor === pf && d.pos.distanceTo(P.pos) < 9 && d !== WORLD.frontDoor);
      if (doors.length) { const d = pick(doors); SFX.knock(d.pos.clone(), 0.7); }
    }
    if (S.state !== 'dormant' && S.state !== 'chase' && S.pos.distanceTo(P.pos) < 6) { ST.whisperT -= dt; if (ST.whisperT < 0) { ST.whisperT = rnd(14, 30); SFX.whisper(0.3); } }
  }
  storyExtras(dt, pf);
  // muerte: animación
}
// coloca a la portera a una distancia de la cara, mirando a la cámara
function placeKillPortera(dist) {
  const fwd = new V3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
  placeCamera(0, P.eyeH);
  if (ST.killMax) dist = Math.min(dist, ST.killMax);
  S.pos.set(camera.position.x + fwd.x * dist, camera.position.y - (S.headH || 2.16) - (S.model ? 0.06 : 0), camera.position.z + fwd.z * dist);
  S.yaw = Math.atan2(-fwd.x, -fwd.z);
}
// Te pilla (≈2 s): giro + silencio → se te echa encima con el ruido fuerte → golpe → negro y pitido
const K_LUNGE = 0.16, K_HIT = 0.29, K_BLACK = K_HIT + 0.42, K_DEAD = K_HIT + 1.8;
function updateKill(dt) {
  const k = ST.killT += dt;
  // giro de cámara hacia ella (muy rápido) y mirada a su cara
  const sn = Math.min(1, k / 0.11), se = 1 - Math.pow(1 - sn, 3);
  P.yaw = lerp(ST.killYaw0, ST.killYaw1, se); P.pitch = lerp(ST.killPitch0, 0.02, se);
  // distancia: quieta mirándote → se abalanza acelerando
  let dist = ST.killD0;
  if (k > K_LUNGE) { const u = Math.min(1, (k - K_LUNGE) / (K_HIT - K_LUNGE)); dist = lerp(ST.killD0, ST.killD1, u * u); }
  if (k > K_HIT) dist = ST.killD1 - Math.min(0.08, (k - K_HIT) * 0.25);
  const zu = k < K_LUNGE ? 0 : Math.min(1, (k - K_LUNGE) / (K_HIT - K_LUNGE));
  const fov = lerp(ST.fov0, 40, zu * zu) - (k > K_HIT ? Math.min(3, (k - K_HIT) * 6) : 0);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  // el ruido fuerte arranca justo cuando se lanza
  if (ST.killStage === 0 && k >= K_LUNGE) { ST.killStage = 1; SFX.jumpscare(1); P.shake = 0.8; flash(0xffffff, 0.25); }
  // te agarra: golpe seco, la cámara se va a un lado
  if (ST.killStage === 1 && k >= K_HIT) { ST.killStage = 2; P.shake = 1.2; SFX.thump(null, 1, 55); ST.killRoll = -Math.sign(ST.killSide) * 0.3; }
  let black = 0;
  if (k < K_LUNGE) black = 0.1;
  else if (k >= K_BLACK) {
    black = 1;
    if (ST.killStage < 6) { ST.killStage = 6; SFX.thump(null, 1, 40); SFX.earRing(0.045, 3.6); POST.flash.value = 0; }
  }
  POST.glitch.value = 0; POST.blackA.value = black;
  POST.tunnel.value = k < K_BLACK ? 0.5 + Math.min(0.5, k) : 1;
  placeKillPortera(dist);
  // entra un poco desde la izquierda y desde abajo, y acaba justo delante
  if (k > K_LUNGE) { const u = Math.min(1, (k - K_LUNGE) / (K_HIT - K_LUNGE)), off = ST.killSide * (1 - u) * (1 - u); S.pos.x += Math.cos(P.yaw) * off; S.pos.z -= Math.sin(P.yaw) * off; S.pos.y -= 0.35 * (1 - u) * (1 - u); S.g.position.copy(S.pos); }
  placeCamera(dt, P.eyeH);
  ST.killRoll *= Math.pow(0.02, dt); camera.rotation.z += ST.killRoll;
  POST.flash.value = Math.max(0, POST.flash.value - dt * 3);
  animPortera(dt * 0.3);
  // se abalanza con los brazos hacia ti
  if (S.model && k > K_LUNGE) {
    S.model.rotation.set(0.05, 0, 0);
    const ar = Math.min(1, (k - K_LUNGE) / 0.12);
    for (const l of ST.limbQ0 || []) { l.b.quaternion.copy(l.q); if (l.k !== 'Spine02') l.b.rotateX(1.0 * ar); }
  }
  if (k > K_DEAD && MODE === 'kill') {
    MODE = 'dead';
    UI.deadTxt.textContent = ST.killKind === 'armario' || ST.killKind === 'casa' ? 'TE HA VISTO' : 'TE HA PILLADO';
    UI.deadSub.textContent = ST.killKind === 'armario' ? 'Te vio meterte en el armario.' : ST.killKind === 'casa' ? 'Te ha encontrado en su casa. Escóndete antes de que entre.' : pick(['Rosario nunca olvida una cara.', 'En este edificio nadie se va sin que ella lo sepa.', 'Corriendo se oye todo.']);
    UI.dead.classList.add('on'); UI.hud.classList.remove('on');
    if (isLocked()) { ST.ignoreUnlock = true; document.exitPointerLock(); }
    setTension(0, false);
  }
}

/* ---------------- audio de tensión ---------------- */
function updateAudio(dt) {
  if (!SND.ctx) return;
  updateListener(camera);
  let target = 0;
  if (MODE === 'play' && S.state !== 'dormant') {
    const d = S.pos.distanceTo(P.pos) + Math.abs(S.pos.y - P.pos.y) * 1.5;
    target = S.state === 'chase' || S.state === 'rush' ? 1 : S.state === 'stare' ? 0.75 : clamp(1 - d / 15, 0, 1) * 0.85;
    if (P.hidden && S.state !== 'chase') target *= 0.8;
  }
  if (ST.fearHold > 0) { ST.fearHold -= dt; if (MODE === 'play') target = Math.max(target, 0.78); }
  if (ST.silenceT > 0) { ST.silenceT -= dt; target = 0; ST.fear = 0; }
  // en cuanto dejas la pizza, el edificio ya no está tranquilo: oleadas de tensión de vez en cuando (no un fondo constante)
  if (MODE === 'play' && ST.pizzaLeft && ST.phase < 2) {
    if (ST.swT === undefined) { ST.swT = 0; ST.swAge = 0; ST.swDur = 14; }
    if (ST.swT > 0) ST.swT -= dt;
    else { ST.swAge += dt; const u = ST.swAge / ST.swDur; if (u >= 1) { ST.swT = rnd(55, 105); ST.swAge = 0; ST.swDur = rnd(10, 16); } else target = Math.max(target, Math.sin(Math.PI * u) * (ST.phase === 0 ? 0.34 : 0.26)); }
  }
  ST.fear += (target - ST.fear) * Math.min(1, dt * (target > ST.fear ? 2.5 : 0.6));
  POST.fear.value = ST.fear * 0.85;
  setTension(ST.fear, S.state === 'chase');
  // música: la reunión del sótano (antes de la foto) y las persecuciones
  {
    let mm = 'off';
    if ((MODE === 'play' || MODE === 'note' || MODE === 'lock') && !(ST.silenceT > 0)) {
      if (S.state === 'chase' || S.state === 'rush' || (ST.escape && ST.photo && S.state !== 'dormant')) mm = 'chase';
      else if (ST.ritual && !ST.photo && P.pos.y < -1.5) mm = 'ritual';
    }
    if (MODE === 'kill' || MODE === 'dead' || MODE === 'pause') mm = MODE === 'pause' ? MUS.mode : 'off';
    musSet(mm);
  }
  // "te va a pillar": cuanto más cerca en la persecución, más sube el ruido y se cierra la vista
  if (MODE === 'play') {
    let nt = 0;
    if (S.state !== 'dormant' && S.state !== 'kill') {
      const dh = Math.hypot(S.pos.x - P.pos.x, S.pos.z - P.pos.z) + Math.abs(S.pos.y - P.pos.y) * 1.5;
      const r = clamp(1 - (dh - 0.9) / 5.0, 0, 1);
      if (S.state === 'chase') nt = r;
      else if (S.state === 'investigate' || S.state === 'search') nt = r * (P.hidden ? 0.55 : 0.4);
    }
    ST.near = (ST.near || 0) + (nt - (ST.near || 0)) * Math.min(1, dt * (nt > (ST.near || 0) ? 4 : 1.5));
    setRiser(ST.near);
    POST.tunnel.value = ST.near * 0.7;
    POST.glitch.value = 0;
  }
  const hbFear = Math.max(ST.fear, (ST.near || 0) * 1.1);
  if (hbFear > 0.42 && MODE === 'play' && !(ST.silenceT > 0)) { ST.hbT -= dt; if (ST.hbT <= 0) { ST.hbT = lerp(1.0, 0.3, clamp((hbFear - 0.42) / 0.68, 0, 1)); SFX.heartbeat(0.25 + Math.min(1, hbFear) * 0.55); } }
}

/* ---------------- interfaz ---------------- */
function updateHUD(dt) {
  ST.subT -= dt; if (ST.subT <= 0 && UI.subs.innerHTML) UI.subs.innerHTML = '';
  UI.subs.style.visibility = MODE === 'dlg' ? 'hidden' : 'visible';
  UI.stam.style.width = (P.stam * 100).toFixed(0) + '%';
  UI.batt.style.width = (P.batt * 100).toFixed(0) + '%';
  const keys = [ITEMS.sotano && 'SÓTANO', ITEMS.casa && 'CASA', ITEMS.llave4D && '4ºD'].filter(Boolean);
  UI.fuses.textContent = ST.phase === 1 ? 'FUSIBLES ' + ['2A', '4D', '5C'].map(k => ST.fuses[k] ? '■' : '□').join(' ') + (keys.length ? '   LLAVES: ' + keys.join(' · ') : '') : '';
  UI.dot.style.display = P.hidden ? 'none' : 'block';
}
function pauseGame() { if (MODE !== 'play') return; MODE = 'pause'; UI.pause.classList.add('on'); for (const k in KEYS) KEYS[k] = false; if (SND.ctx) SND.ctx.suspend(); }
function resumeGame() { if (MODE !== 'pause') return; UI.pause.classList.remove('on'); MODE = 'play'; if (SND.ctx) SND.ctx.resume(); lockPointer(); }

/* ---------------- inicio ---------------- */
function readSettings() {
  SET.sens = parseFloat($('sens').value); SET.bright = parseFloat($('bright').value);
  POST.gamma.value = SET.bright; setVolume(parseFloat($('vol').value));
}
for (const id of ['sens', 'bright', 'vol']) $(id).addEventListener('input', readSettings);
async function startGame() {
  audioInit(); readSettings(); startAmbience();
  if (SND.loops.amb) SND.loops.amb.hum.gain.value = 0.035;
  UI.menu.classList.remove('on'); MODE = 'intro';
  P.pos.set(-9, 0, 2.4); P.yaw = 0; P.pitch = -0.05; P.fl = false; ST.hasFL = false;
  lockPointer();
  const lines = ['Madrid. Noviembre de 1998.', '00:47 — Pizzería Bella Napoli.', 'Último pedido de la noche:<br>Bloque 13, sexto B.'];
  UI.card.innerHTML = lines.map(l => `<p>${l}</p>`).join(''); UI.card.classList.add('on');
  const ps = UI.card.querySelectorAll('p');
  for (let i = 0; i < ps.length; i++) { await wait(400); ps[i].classList.add('on'); await wait(1700); }
  await wait(1100);
  for (const p of ps) p.classList.remove('on');
  await wait(900);
  UI.card.classList.remove('on'); UI.fade.style.opacity = 0;
  SFX.thump(new V3(-9, 1, 4), 0.8, 90);           // el portal se cierra detrás
  MODE = 'play'; UI.hud.classList.add('on'); WORLD.stairTimer = 45;
  setObjective('Entrega la pizza en el 6ºB.');
  setTimeout(() => sub('NICO: Sexto piso, y el ascensor averiado. Cómo no.'), 900);
  setTimeout(() => sub('Pulsa los botones naranjas para encender la luz de la escalera.', 4), 5200);
  checkpoint();
}
const wait = (ms) => new Promise(r => setTimeout(r, ms));
$('startBtn').addEventListener('click', startGame);
$('resumeBtn').addEventListener('click', resumeGame);
$('restartBtn').addEventListener('click', () => { UI.pause.classList.remove('on'); if (SND.ctx) SND.ctx.resume(); MODE = 'play'; respawn(); });
$('retryBtn').addEventListener('click', () => { UI.hud.classList.add('on'); respawn(); });
$('againBtn').addEventListener('click', () => location.reload());

NOTES['6B'] = `<p>Perdóneme, hijo. Me obligaron a pedir la pizza y a pedir que la subiera «el chico nuevo».</p><p>Rosario necesita a alguien de fuera para la reunión del trece. Me prometieron devolverme a mi Lucía. No puedo hacerle esto a nadie.</p><p>Van a cortar la luz y el teléfono. Baje sin hacer ruido, no se fíe de ningún vecino y llame a la policía desde fuera.</p><p class="close">— Pilar, 6ºB</p>`;
NOTES['panel'] = `<p><b>AVISO DE LA PORTERÍA</b></p><p>Esta noche no hace falta luz. Fusibles GENERALES retirados por la portería.</p><p>Están a buen recaudo, uno en cada piso de los que se marcharon sin pagar:</p><p style="font-size:30px;letter-spacing:3px">2ºA · 4ºD · 5ºC</p><p>Nadie toque el cuadro. Las llaves de los pisos las guardo yo.</p><p class="close">— Rosario</p>`;

/* ---------------- estilo Fears to Fathom: texturas pequeñas, limpias y pixeladas ----------------
   Resolución de pantalla normal; las texturas se reducen (promediando, sin ruido) a 128 px las que se repiten
   (suelos, paredes...) y a 256 px las que llevan letras o dibujos (carteles, calendarios). */
const FTF_TEX = 128, FTF_DECAL = 256;
// las caras de los personajes necesitan más resolución: su textura lleva el cuerpo entero y a 256 px la cara se queda en un borrón
function ftfKeep(obj, lim = 512) {
  if (!obj) return;
  obj.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) for (const t of [m.uniforms && m.uniforms.map && m.uniforms.map.value, m.map]) if (t && t.isTexture) { if (!t.userData) t.userData = {}; t.userData.ftfLim = lim; } });
}
// luz de personaje: envolvente (sin la mitad de la cara negra) y la linterna algo más suave para que la ropa clara no se queme
function charLight(obj, wrap = 0.6, fk = 0.72) {
  if (!obj) return;
  obj.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) if (m.uniforms && m.uniforms.wrapL) { m.uniforms.wrapL.value = wrap; m.uniforms.flK.value = fk; } });
}
function applyFtfStyle() {
  const seen = new Set();
  const doTex = (t) => {
    if (!t || !t.isTexture || t.isRenderTargetTexture || seen.has(t) || t === T.tvs) return; seen.add(t);
    if (!t.userData) t.userData = {};
    if (t.userData.ftf) return;
    const im = t.image; if (!im) return; const w = im.width || 0, h = im.height || 0; if (!w || !h) return;
    const lim = t.userData.ftfLim || (t.wrapS === THREE.RepeatWrapping ? FTF_TEX : FTF_DECAL);
    t.userData.ftf = true;
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.anisotropy = 1;
    if (Math.max(w, h) <= lim) { t.needsUpdate = true; return; }
    const s = lim / Math.max(w, h), W = Math.max(4, Math.round(w * s)), Hh = Math.max(4, Math.round(h * s));
    let src = im, cw = w, ch = h;
    while (cw / 2 >= W && ch / 2 >= 2) { const c = document.createElement('canvas'); c.width = Math.round(cw / 2); c.height = Math.round(ch / 2); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); src = c; cw = c.width; ch = c.height; }
    const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, Hh);
    try { const d = g.getImageData(0, 0, W, Hh); for (let i = 0; i < d.data.length; i += 4) for (let k = 0; k < 3; k++) d.data[i + k] = Math.round(d.data[i + k] / 10) * 10; g.putImageData(d, 0, 0); } catch (e) { }
    t.image = c; t.needsUpdate = true;
  };
  scene.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) { if (m.uniforms && m.uniforms.map) doTex(m.uniforms.map.value); if (m.map) doTex(m.map); } });
}
async function init() {
  buildTextures();
  try { await loadAssets(); } catch (e) { console.warn('recursos', e); }
  buildMaterials(); applyTileOverrides(); buildWorldMaterials();
  buildBuilding();
  buildPizzeria();
  buildEnding();
  const tris = flushBatches(scene);
  buildPortera(); buildViewmodel(); initNPCs();
  setGfx('ps2'); ftfKeep(S.g); charLight(S.g, 0.45, 0.85); applyFtfStyle();
  ROOMDOORS['6B'].verbFn = () => ST.knocked ? 'Abrir' : 'Llamar a la puerta';
  window.__b13 = { P, S, ST, GAME, WORLD, NODES, DOORS, INTER, setMode: (m) => { MODE = m; }, tris, blackout, powerOn, setPorteraPos, porteraActivate, startChase, updateStory };
  requestAnimationFrame(loop);
}
let last = performance.now();
function loop(nowT) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0.001, (nowT - last) / 1000)); last = nowT;
  const t = nowT / 1000;
  U.uTime.value = t; POST.time.value = t;
  if (MODE === 'play') { updatePlayer(dt); porteraUpdate(dt); updateStory(dt); updateInteract(); }
  else if (MODE === 'dlg') updateDialogue(dt);
  else if (MODE === 'cine') updateCine(dt);
  else if (MODE === 'kill' || MODE === 'dead') { if (MODE === 'kill') updateKill(dt); else placeCamera(dt, P.eyeH); }
  else if (MODE === 'menu' || MODE === 'intro') {
    camera.position.set(-9.2 + Math.sin(t * 0.13) * 0.4, 1.6, 2.6); camera.rotation.set(-0.05, Math.sin(t * 0.08) * 0.5 + 0.15, 0);
    WORLD.stairTimer = 45;
  } else if (MODE === 'note' || MODE === 'pause' || MODE === 'lock') { placeCamera(0, P.hidden ? 1.52 : P.eyeH); }
  updateWorld(dt, t);
  updateLights(t, camera.position);
  updateFlashlight(dt, t);
  updateAudio(dt);
  if (MODE !== 'kill') POST.flash.value = Math.max(0, POST.flash.value - dt * 1.2);
  updateHUD(dt);
  renderFrame();
}
init();
