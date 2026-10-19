/* =====================================================================
   BLOQUE 13 — vecinos: modelos PSX (Sketchfab, CC BY 4.0), conversaciones
   con respuestas a elegir y el susto de la puerta que se abre de golpe.
   ===================================================================== */
const NPC = {};
const NPC_DEFS = {
  // 2ºC: enfrente de la puerta de Ana. Sale de golpe cuando pasas por delante.
  julian: { door: '2C', home: [-8.5, 2 * H, -1.3], yaw: Math.PI, arms: { sh: [0.2, 1.40], hand: [0.55, 0.85], ang: 0.42, torso: 0.215 },
    voice: { f: 135, v: 30, vol: 0.2, type: 'sawtooth', dur: 0.045, muffle: 1700 } },
  // 1ºA: "se oye una radio muy bajita". Abre si llamas.
  manolo: { door: '1A', home: [-8.3, H, -4.75], yaw: 0, arms: { sh: [0.2, 1.42], hand: [0.37, 0.84], ang: 0.2, torso: 0.2 },
    voice: { f: 105, v: 18, vol: 0.2, type: 'sawtooth', dur: 0.055, muffle: 1100 } },
};

/* ---------------- carga de modelos ---------------- */
function npcBake(root, height) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), sz = box.getSize(new V3()), c = box.getCenter(new V3());
  const k = height / sz.y;
  const M0 = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
  const out = new THREE.Group();
  root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M0, o.matrixWorld));
    const m = new THREE.Mesh(g, o.material); m.frustumCulled = false; out.add(m);
  });
  return out;
}
// baja los brazos de un modelo en pose de "A": gira los vértices del brazo alrededor del hombro
function npcLowerArms(group, A) {
  const Sx = A.sh[0], Sy = A.sh[1], dx = A.hand[0] - Sx, dy = A.hand[1] - Sy, L = Math.hypot(dx, dy);
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  for (const m of group.children) {
    const p = m.geometry.attributes.position, nr = m.geometry.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), s = x >= 0 ? 1 : -1, ax = Math.abs(x);
      if (ax < A.torso || y < A.hand[1] - 0.2 || y > Sy + 0.15) continue;
      const rx = ax - Sx, ry = y - Sy;
      const t = (rx * dx + ry * dy) / (L * L), dist = Math.abs(rx * dy - ry * dx) / L;
      if (t < -0.25 || t > 1.35 || dist > 0.16) continue;
      const a = -A.ang * sm(-0.15, 0.15, t), ca = Math.cos(a), sa = Math.sin(a);
      p.setXY(i, s * (Sx + rx * ca - ry * sa), Sy + rx * sa + ry * ca);
      if (nr) { const nx = nr.getX(i) * s, ny = nr.getY(i); nr.setXY(i, s * (nx * ca - ny * sa), nx * sa + ny * ca); }
    }
    p.needsUpdate = true; if (nr) nr.needsUpdate = true; m.geometry.computeBoundingSphere();
  }
}
async function initNPCs() {
  if (typeof NPC_DATA === 'undefined' || !THREE.GLTFLoader) return;
  for (const key of Object.keys(NPC_DEFS)) {
    try {
      const def = NPC_DEFS[key];
      const gl = await new Promise((r, e) => new THREE.GLTFLoader().parse(b64ToBuf(NPC_DATA[key]), '', r, e));
      convertModel(gl.scene);
      const body = npcBake(gl.scene, key === 'manolo' ? 1.74 : 1.76);
      npcLowerArms(body, def.arms);
      const g = new THREE.Group(); g.add(body); g.position.set(def.home[0], def.home[1], def.home[2]); g.rotation.y = def.yaw; g.visible = false; scene.add(g);
      NPC[key] = { key, def, g, body, door: ROOMDOORS[def.door], home: new V3(def.home[0], def.home[1], def.home[2]), t: 0, anim: null };
    } catch (e) { console.warn('vecino', key, e); }
  }
  // 1ºA: la puerta se llama, no se abre
  const d1 = ROOMDOORS['1A'], man = NPC.manolo;
  if (d1 && man) {
    d1.verbFn = () => ST.npcManolo ? 'Abrir' : 'Llamar a la puerta';
    d1.onTry = (d) => { if (ST.npcManolo || MODE !== 'play') return false; npcKnock('manolo'); return true; };
  }
}

/* ---------------- conversaciones ---------------- */
const DLG = { npc: null, node: null, text: '', who: '', i: 0, tt: 0, typing: false, opts: [], sel: 0, wait: 0, endT: 0, tree: null };
const TREES = {
  julian: {
    start: { line: '¡¿Quién eres?! ¿Qué haces en mi rellano a estas horas? ...¿Te ha abierto ella?', opts: [['Soy el de las pizzas. Se ha ido la luz y no puedo salir.', 'n1'], ['¿Quién es «ella»?', 'n2'], ['(Apartarle de un empujón y salir corriendo)', 'run']] },
    n1: { line: '¿Pizzas? ...Aquí nadie pide nada desde octubre. Si quieres salir necesitas la luz. Y para la luz, los fusibles que nos quitó la portera.', opts: [['¿Dónde están los fusibles?', 'n3'], ['¿Qué portera?', 'n2'], ['Vale. Me voy.', 'ok']] },
    n2: { line: 'Rosario. Lleva la comunidad desde hace veinte años: las cuentas, las llaves, las reuniones del sótano... Aquí se hace lo que dice ella.', opts: [['¿Y los fusibles?', 'n3'], ['¿Qué reuniones?', 'n5'], ['Aquí pasa algo raro.', 'angry']] },
    n5: { line: '(Se le borra la sonrisa) De la comunidad. Cosas de vecinos. Tú no eres vecino.', opts: [['¿Y los fusibles?', 'n3'], ['Vale. Me voy.', 'ok']] },
    n3: { line: 'El de enfrente, el de la niña, lo metió en su baúl. La cría ponía de clave su cumpleaños... Lo tenía marcado en el calendario, la pobre.', opts: [['¿Y los otros dos?', 'n4'], ['Gracias.', 'ok']] },
    n4: { line: 'El del 4ºD, ni lo intentes sin llave. Rosario guarda copia de todas en su casa... y la de su casa, abajo, en el sótano. Ella nunca tira nada.', opts: [['Gracias. De verdad.', 'ok']] },
    ok: { line: 'Venga, chaval. Sin hacer ruido. Y si ves a Rosario, escóndete... por tu bien.', end: 'calm', betray: true },
    angry: { line: '¿Raro? ...Ya verás tú lo que es raro. ¡ROSARIO! ¡AQUÍ HAY UNO QUE NO ES DE LA CASA!', end: 'noise' },
    run: { line: '¡EH! ¡EEEH! ¡QUE SE ESCAPA!', end: 'noise', fast: true },
  },
  manolo: {
    start: { line: '...¿Sí? Yo no he pedido ninguna pizza.', opts: [['¿Ha visto a alguien en la escalera?', 'm1'], ['¿Sabe cómo salir del edificio?', 'm2'], ['Perdone, me he equivocado de puerta.', 'bye']] },
    m1: { line: 'A Rosario. Sube y baja toda la noche, mirando quién está en casa. A la mía ya no llama: aquí nunca ha faltado un pago.', opts: [['¿Y si alguien no paga?', 'm3'], ['Gracias.', 'bye']] },
    m2: { line: 'Por el portal no, chaval. Cuando se va la luz, el portal no abre. Y esta noche no se va a ir nadie, ya lo verás.', opts: [['¿Por qué esta noche?', 'm4'], ['¿Ha visto a alguien en la escalera?', 'm1'], ['Gracias.', 'bye']] },
    m3: { line: 'Pues que se le va la luz. Mi mujer también se quejaba, ¿sabe? Ahora baja conmigo a las reuniones del sótano y está mucho más tranquila.', opts: [['...Me tengo que ir.', 'bye']] },
    m4: { line: 'Es trece. Los trece hay reunión. (Sonríe) Puede venir, si quiere. A Rosario le gusta la gente nueva.', opts: [['...Me tengo que ir.', 'bye']] },
    bye: { line: 'Cierra al salir. Bueno... ya cierro yo.', end: 'calm' },
  },
};
function dlgShow(id) {
  const n = DLG.tree[id]; DLG.node = n; DLG.text = n.line; DLG.i = 0; DLG.tt = 0; DLG.typing = true; DLG.opts = []; DLG.sel = 0;
  if (n.act === 'battery' && !ST.npcBatt) { ST.npcBatt = true; setTimeout(() => GAME.addBattery(), 900); }
  if (n.betray) DLG.lastBetray = true;
  if (n.end && n.fast) { DLG.npc.g.position.lerp(DLG.npc.home, 0.3); }
  dlgRender();
}
function dlgRender() {
  const el = $('dlg'); el.style.display = 'block';
  const vis = DLG.text.slice(0, DLG.i), hid = DLG.text.slice(DLG.i);
  let h = `<div class="dl"><span class="who">VECINO:</span> ${escHtml(vis)}<span style="visibility:hidden">${escHtml(hid)}</span></div>`;
  if (!DLG.typing && DLG.node.opts) h += DLG.node.opts.map((o, i) => `<div class="op${i === DLG.sel ? ' on' : ''}"><b>${i + 1}.</b> ${escHtml(o[0])}</div>`).join('');
  el.innerHTML = h;
}
function dlgPick(i) {
  const n = DLG.node; if (!n.opts || i < 0 || i >= n.opts.length) return;
  SFX.click(null, 0.25); dlgShow(n.opts[i][1]);
}
function dlgKey(e) {
  const c = e.code; e.preventDefault();
  if (!DLG.node) return;
  if (DLG.typing) { if (c === 'KeyE' || c === 'Enter' || c === 'Space') { DLG.i = DLG.text.length; DLG.typing = false; dlgRender(); } return; }
  const n = DLG.node; if (!n.opts) return;
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(c);
  if (m) { dlgPick(+m[1] - 1); return; }
  if (c === 'ArrowUp' || c === 'KeyW') { DLG.sel = (DLG.sel + n.opts.length - 1) % n.opts.length; dlgRender(); }
  else if (c === 'ArrowDown' || c === 'KeyS') { DLG.sel = (DLG.sel + 1) % n.opts.length; dlgRender(); }
  else if (c === 'KeyE' || c === 'Enter') dlgPick(DLG.sel);
}
$('dlg').addEventListener('click', (e) => { const op = e.target.closest('.op'); if (!op || !DLG.node) return; dlgPick([...$('dlg').querySelectorAll('.op')].indexOf(op)); });

/* ---------------- escenas ---------------- */
function npcFace(n) { const p = n.g.position; n.g.rotation.y = Math.atan2(P.pos.x - p.x, P.pos.z - p.z); }
function npcStart(n, opts) {
  MODE = 'dlg'; UI.prompt.innerHTML = ''; for (const k in KEYS) KEYS[k] = false;
  DLG.npc = n; DLG.tree = TREES[n.key]; DLG.node = null; DLG.wait = opts.wait; DLG.endT = 0;
  n.g.visible = true; n.t = 0;
}
// 2ºC: la puerta se abre de golpe y se te echa encima
function npcBurst(key) {
  const n = NPC[key], d = n.door; ST['npc_' + key] = true;
  d.locked = false; d.angle = 1.2; d.target = 1.45; d.open = true; d.col.on = false; d.g.rotation.y = d.base + d.openSign * d.angle;
  SFX.thump(d.pos.clone(), 1, 55); SFX.sting(1.0); P.shake = 0.7;
  const dir = n.home.clone().sub(P.pos); dir.y = 0; dir.normalize();
  const tgt = P.pos.clone().addScaledVector(dir, 0.62); tgt.y = n.home.y;
  n.g.position.copy(n.home); n.anim = { kind: 'lunge', t: 0, from: n.home.clone(), to: tgt };
  npcStart(n, { wait: 1.0 });
}
// 1ºA: llamas, tarda, y abre despacio
function npcKnock(key) {
  const n = NPC[key], d = n.door; ST.npcManolo = true;
  SFX.knock(d.pos.clone(), 0.8); makeNoise(d.pos, 3.5);
  npcStart(n, { wait: 3.4 }); n.g.visible = false; n.anim = { kind: 'wait', t: 0 };
  setTimeout(() => { d.locked = false; d.target = 1.45; d.open = true; d.col.on = false; playRec('doorOpen', d.pos.clone(), 0.6, 0.8); n.g.visible = true; n.g.position.copy(n.home); npcFace(n); }, 1900);
}
function npcEnd(kind) {
  const n = DLG.npc; $('dlg').style.display = 'none'; DLG.node = null;
  n.anim = { kind: 'back', t: 0, from: n.g.position.clone() };
  // Julián parece ayudarte... y en cuanto cierra, avisa a Rosario por la emisora
  if (DLG.lastBetray) { DLG.lastBetray = false; const dp = n.door.pos.clone(); setTimeout(() => { if (MODE === 'play') sub('VOZ: (al otro lado de la puerta, muy bajo) ...Rosario. Ha entrado uno. Va a por los fusibles, al segundo A. Cambio.', 5, { pos: dp }); }, 2600); }
  if (kind === 'noise') { SFX.sting(0.5); setTimeout(() => { makeNoise(P.pos.clone(), 60); if (S.state !== 'dormant' && S.state !== 'chase') { S.state = 'investigate'; S.investigateP = P.pos.clone(); planTo(P.pos.clone()); S.voice && S.voice.setMode('near'); } }, 400); }
}
function updateDialogue(dt) {
  const n = DLG.npc; if (!n) { MODE = 'play'; return; }
  n.t += dt;
  const a = n.anim;
  if (a && a.kind === 'lunge') {
    a.t += dt; const u = Math.min(1, a.t / 0.16), e = 1 - Math.pow(1 - u, 3);
    n.g.position.lerpVectors(a.from, a.to, e); npcFace(n);
    if (u >= 1) n.anim = null;
  } else if (a && a.kind === 'back') {
    a.t += dt; const u = Math.min(1, a.t / 0.7);
    n.g.position.lerpVectors(a.from, n.home, u * u); n.g.rotation.y = angLerp(n.g.rotation.y, n.def.yaw, dt * 4);
    if (u >= 1 && !a.closed) { a.closed = true; const d = n.door; d.setOpen(false); d.locked = true; d.lockedText = n.key === 'julian' ? 'No abre. Al otro lado, alguien respira pegado a la puerta.' : 'Ya no contesta. Al otro lado, la radio sigue sonando muy bajito.'; }
    if (a.t > 1.3) { n.g.visible = false; n.anim = null; DLG.npc = null; MODE = 'play'; lockPointer(); return; }
  } else if (n.g.visible) {
    n.g.rotation.z = Math.sin(n.t * 1.1) * 0.012; n.body.position.y = Math.sin(n.t * 2.0) * 0.004;
  }
  // la cámara le mira a la cara
  if (n.g.visible) {
    const p = n.g.position, yT = Math.atan2(-(p.x - P.pos.x), -(p.z - P.pos.z));
    const dh = Math.hypot(p.x - P.pos.x, p.z - P.pos.z), pT = Math.atan2(p.y + 1.58 - (P.pos.y + P.eyeH), Math.max(0.4, dh));
    const k = Math.min(1, dt * (a && a.kind === 'lunge' ? 30 : 6));
    P.yaw = angLerp(P.yaw, yT, k); P.pitch += (pT - P.pitch) * k;
  }
  placeCamera(dt, P.eyeH);
  // texto
  if (DLG.wait > 0) { DLG.wait -= dt; if (DLG.wait <= 0) dlgShow('start'); return; }
  if (!DLG.node) return;
  if (DLG.typing) {
    DLG.tt -= dt;
    while (DLG.tt <= 0 && DLG.typing) {
      const ch = DLG.text[DLG.i]; DLG.i++;
      if (ch && /[A-Za-z0-9ÁÉÍÓÚÑáéíóúñü¿¡]/.test(ch)) SFX.blip(n.def.voice, n.g.position.clone().add(new V3(0, 1.6, 0)));
      DLG.tt += /[.,…?!:]/.test(ch) && DLG.text[DLG.i] === ' ' ? 0.17 : 0.034;
      if (DLG.i >= DLG.text.length) DLG.typing = false;
    }
    dlgRender();
  } else if (DLG.node.end) {
    DLG.endT += dt; if (DLG.endT > (DLG.node.fast ? 0.6 : 1.6)) npcEnd(DLG.node.end);
  }
}

/* ---------------- disparadores ---------------- */
function npcStory(dt, pf) {
  const j = NPC.julian;
  if (j && !ST.npc_julian && ST.phase === 1 && pf === 2 && MODE === 'play' && !P.hidden &&
    P.pos.x < -6.9 && P.pos.x > -10.2 && P.pos.z > -4.0 && P.pos.z < -2.0 && S.state !== 'chase') {
    if (S.state !== 'dormant' && S.pos.distanceTo(P.pos) < 8) { teleportFar(2); S.state = 'patrol'; S.path = []; }   // que Rosario no estropee la escena
    npcBurst('julian');
  }
}
