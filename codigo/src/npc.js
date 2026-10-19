/* =====================================================================
   BLOQUE 13 — vecinos: modelos PSX (Sketchfab, CC BY 4.0), conversaciones
   con respuestas a elegir y el susto de la puerta que se abre de golpe.
   ===================================================================== */
const NPC = {};
const NPC_DEFS = {
  // 2ºC: enfrente de la puerta de Ana. Sale de golpe cuando pasas por delante.
  julian: { door: '2C', home: [-8.5, 2 * H, -1.3], yaw: Math.PI, arms: { sh: [0.2, 1.40], hand: [0.55, 0.85], ang: 0.42, torso: 0.215 },
    who: 'VECINO', voice: { f: 135, v: 30, vol: 0.2, type: 'sawtooth', dur: 0.045, muffle: 1700 } },
  // 1ºA: "se oye una radio muy bajita". Abre si llamas.
  manolo: { door: '1A', home: [-8.3, H, -4.75], yaw: 0, arms: { sh: [0.2, 1.42], hand: [0.37, 0.84], ang: 0.2, torso: 0.2 },
    who: 'VECINO', voice: { f: 105, v: 18, vol: 0.2, type: 'sawtooth', dur: 0.055, muffle: 1100 } },
  // 6ºB: Pilar, la que pidió la pizza. Abre con la cadena puesta y te cuenta lo que pasa.
  pilar: { door: '6B', home: [-1.3, 6 * H, -4.72], yaw: 0, h: 1.62, pose: 0, arms: 'auto', who: 'PILAR',
    voice: { f: 230, v: 45, vol: 0.17, type: 'triangle', dur: 0.04, muffle: 2400 } },
  // rellano del 2º: un vecino mayor que te espera a oscuras al subir y te sonsaca
  ramiro: { door: null, home: [3.25, 2 * H, -3.05], yaw: Math.PI / 2, h: 1.7, pose: 0.4, headUp: 0.9, who: 'VECINO', stay: true,
    voice: { f: 118, v: 22, vol: 0.2, type: 'sawtooth', dur: 0.05, muffle: 1300 } },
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
// pose fija sacada de la animación (para modelos con esqueleto): hornea los vértices ya deformados
function npcPose(gl, t, headUp) {
  if (gl.animations && gl.animations.length) { const mixer = new THREE.AnimationMixer(gl.scene); mixer.clipAction(gl.animations[0]).play(); mixer.update(t); }
  if (headUp) gl.scene.traverse(o => { if (o.isBone && /Neck_|Head_0/.test(o.name)) o.rotateX(-headUp * (/Neck/.test(o.name) ? 0.5 : 0.5)); });
  gl.scene.updateMatrixWorld(true);
  const out = new THREE.Group(), v = new V3();
  gl.scene.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(), p = g.attributes.position;
    if (o.isSkinnedMesh) { for (let i = 0; i < p.count; i++) { o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); p.setXYZ(i, v.x, v.y, v.z); } }
    else g.applyMatrix4(o.matrixWorld);
    if (g.attributes.skinIndex) g.deleteAttribute('skinIndex'); if (g.attributes.skinWeight) g.deleteAttribute('skinWeight');
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    out.add(new THREE.Mesh(g, o.material));
  });
  out.updateMatrixWorld(true); return out;
}
// calcula hombro y mano de un modelo en pose de "A" para bajarle los brazos
function npcAutoArms(group) {
  let top = 0, hx = 0, hy = 0;
  for (const m of group.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i)); }
  for (const m of group.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = Math.abs(p.getX(i)); if (y < top * 0.78 && y > top * 0.35 && x > hx) { hx = x; hy = y; } } }
  const sx = top * 0.115, sy = top * 0.815;
  return { sh: [sx, sy], hand: [hx, hy], ang: Math.max(0, Math.atan2(hx - sx, sy - hy) - 0.06), torso: sx + 0.015 };
}
let NPC_FILL = null;
async function initNPCs() {
  if (typeof NPC_DATA === 'undefined' || !THREE.GLTFLoader) return;
  NPC_FILL = addLight(0, -50, 0, 0xffd2a0, 2.6, { i: 0.75, group: 'misc', on: false });
  for (const key of Object.keys(NPC_DEFS)) {
    try {
      const def = NPC_DEFS[key];
      const gl = await new Promise((r, e) => new THREE.GLTFLoader().parse(b64ToBuf(NPC_DATA[key]), '', r, e));
      let src = gl.scene;
      if (def.pose !== undefined) src = npcPose(gl, def.pose, def.headUp);
      convertModel(src);
      const body = npcBake(src, def.h || (key === 'manolo' ? 1.74 : 1.76));
      if (def.arms === 'auto') def.arms = npcAutoArms(body);
      if (def.arms) npcLowerArms(body, def.arms);
      const g = new THREE.Group(); g.add(body); g.position.set(def.home[0], def.home[1], def.home[2]); g.rotation.y = def.yaw; g.visible = false; scene.add(g);
      NPC[key] = { key, def, g, body, door: def.door ? ROOMDOORS[def.door] : null, home: new V3(def.home[0], def.home[1], def.home[2]), t: 0, anim: null };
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
  ramiro: {
    start: { line: '¿Esa pizza es para mí? ...Huele a pizza. Yo no he pedido ninguna pizza.', opts: [['No, es para otro piso.', 'r1'], ['¿Usted vive aquí?', 'r2'], ['(No contestar y seguir subiendo)', 'rq']] },
    rq: { line: '(Te agarra de la manga) Eh. Eh. Que te he hecho una pregunta, chaval. ...¿A qué piso vas?', opts: [['Al sexto B. Suélteme.', 'r6b'], ['A ninguno. Suélteme.', 'r4']] },
    r1: { line: '¿Para qué piso? Aquí ya no pide nadie. Dímelo, hombre, que yo conozco a todos.', opts: [['Para el sexto B.', 'r6b'], ['No sé, lo pone en el ticket.', 'r3'], ['Eso no es asunto suyo.', 'r4']] },
    r2: { line: 'Desde el sesenta y ocho. Conozco a todo el mundo. Y a todo el que entra. (Te mira la caja) ¿A qué piso vas?', opts: [['Al sexto B.', 'r6b'], ['A uno de arriba.', 'r3']] },
    r3: { line: '(Te mira la gorra, la caja, las manos) Ya. A uno de arriba. (Sonríe) ¿Te ha abierto Rosario? ¿Sabe Rosario que estás aquí?', opts: [['No he visto a ninguna Rosario.', 'r5'], ['Me tengo que ir.', 'rbye']] },
    r4: { line: 'Todo lo de este edificio es asunto mío. (Se acerca un poco más) Todo. ...Venga. ¿A qué piso?', opts: [['...Al sexto. Me voy.', 'r6b'], ['Me tengo que ir.', 'rbye']] },
    r6b: { line: '(Deja de sonreír) Al sexto B. Donde Pilar. ...Pilar no come pizza. Pilar ya casi no come nada, la pobre.', set: 'told6B', opts: [['¿Le pasa algo?', 'r7'], ['Bueno, me voy.', 'rbye']] },
    r7: { line: 'Cosas de familia. Su hija se fue. A veces la gente se va, y es mejor no preguntar. Tú sube, sube. Pero baja rápido, ¿eh? Que esta noche es trece.', opts: [['¿Qué pasa el trece?', 'r8'], ['Vale. Buenas noches.', 'rbye']] },
    r8: { line: '(Se ríe por la nariz) Reunión de vecinos. ...Rosario va a estar encantada de conocerte.', end: 'calm' },
    r5: { line: 'Ya la verás. Ella ve a todo el mundo. Sube, sube. Yo me quedo aquí.', end: 'calm' },
    rbye: { line: 'Sube, sube. Yo me quedo aquí. Mirando.', end: 'calm' },
  },
  pilar: {
    start: { line: '(Abre la puerta despacio, lo justo para asomarse. Mira hacia la escalera antes de mirarte a ti.) ¿Te ha visto alguien subir? ¿Te ha preguntado alguien a qué piso venías?', opts: [
      ['Un vecino en el segundo. Le he dicho que venía aquí.', 'p_seen', () => ST.told6B], ['Un vecino en el segundo, pero no le he dicho nada.', 'p_seen2', () => ST.npc_ramiro && !ST.told6B],
      ['Nadie. ¿Por qué?', 'p_noone', () => !ST.npc_ramiro], ['Señora, la pizza. Son mil ochocientas pesetas.', 'p_pizza'], ['¿Está usted bien?', 'p_ok']] },
    p_seen: { line: '(Cierra los ojos) Entonces ella ya lo sabe. Aquí todo llega a Rosario. ...No hay tiempo. Escúchame bien.', opts: [['¿Quién es Rosario?', 'p_ros'], ['Yo solo traigo una pizza.', 'p_pizza']] },
    p_seen2: { line: 'Ramiro. Si te ha visto Ramiro, lo sabrá ella antes de que bajes. ...Escúchame bien.', opts: [['¿Quién es «ella»?', 'p_ros'], ['Yo solo traigo una pizza.', 'p_pizza']] },
    p_noone: { line: 'Porque en este edificio nunca es nadie. Siempre hay alguien mirando. ...Escúchame bien.', opts: [['¿Mirando quién?', 'p_ros'], ['Yo solo traigo una pizza.', 'p_pizza']] },
    p_ok: { line: 'No. Hace un mes que no estoy bien. (Baja la voz) Y tú tampoco vas a estar bien si te quedas mucho aquí.', opts: [['¿Qué ha pasado?', 'p_ros'], ['Le doy la pizza y me voy.', 'p_pizza']] },
    p_pizza: { line: '(Coge la caja sin mirarla) No quiero la pizza, hijo. Necesitaba que entrara alguien de fuera. A mí no me dejan salir del portal desde octubre.', act: 'pizza', opts: [['¿Quién no la deja salir?', 'p_ros'], ['Mire, esto no es asunto mío.', 'p_go']] },
    p_go: { line: 'Ya lo es. Has subido seis pisos con una pizza para el sexto B. (Mira detrás de ti) Ya saben a qué has venido.', opts: [['¿Quién lo sabe?', 'p_ros']] },
    p_ros: { line: 'Rosario, la portera. Hace «reuniones» en el sótano y baja todo el bloque. Todos. El mes pasado se llevaron a mi hija, a Lucía. Dicen que fue «elegida». Que es un honor.', act: 'pizza', opts: [['¿Elegida para qué?', 'p_luc'], ['Hay que llamar a la policía.', 'p_poli']] },
    p_luc: { line: '(Se le quiebra la voz) No lo sé. Nadie me lo dice. Su cuarto sigue como lo dejó. Y los vecinos me sonríen en la escalera... como si no hubiera pasado nada.', opts: [['Hay que llamar a la policía.', 'p_poli'], ['¿Por qué no se va usted?', 'p_why']] },
    p_why: { line: 'Porque si me voy, Lucía se queda sola con ellos. Y porque no me dejarían llegar ni al portal.', opts: [['Hay que llamar a la policía.', 'p_poli']] },
    p_poli: { line: 'Mi teléfono lo escuchan. Tienes que salir tú y llamar desde fuera. Y no te fíes de nadie de este edificio. De nadie. Por muy amables que sean contigo.', opts: [['¿Y usted qué va a hacer?', 'p_end'], ['Vale. Me voy ya.', 'p_end']] },
    p_end: { line: 'Yo me encierro y espero. (Rebusca en el mueble del recibidor y te pone algo frío en la mano) Toma. Era de Lucía. Ahí abajo vas a necesitar una linterna. Baja despacio y, si la oyes tararear, escón...', end: 'pilar' },
  },
};
function dlgShow(id) {
  const n = DLG.tree[id]; DLG.node = n; DLG.text = n.line; DLG.i = 0; DLG.tt = 0; DLG.typing = true; DLG.sel = 0;
  DLG.opts = (n.opts || []).filter(o => !o[2] || o[2]());
  if (n.set) ST[n.set] = true;
  if (n.act === 'pizza') npcTakePizza();
  if (n.act === 'battery' && !ST.npcBatt) { ST.npcBatt = true; setTimeout(() => GAME.addBattery(), 900); }
  if (n.betray) DLG.lastBetray = true;
  if (n.end && n.fast) { DLG.npc.g.position.lerp(DLG.npc.home, 0.3); }
  dlgRender();
}
function dlgRender() {
  const el = $('dlg'); el.style.display = 'block';
  const vis = DLG.text.slice(0, DLG.i), hid = DLG.text.slice(DLG.i);
  let h = `<div class="dl"><span class="who">${(DLG.npc && DLG.npc.def.who) || 'VECINO'}:</span> ${escHtml(vis)}<span style="visibility:hidden">${escHtml(hid)}</span></div>`;
  if (!DLG.typing && DLG.node.opts) h += DLG.opts.map((o, i) => `<div class="op${i === DLG.sel ? ' on' : ''}"><b>${i + 1}.</b> ${escHtml(o[0])}</div>`).join('');
  el.innerHTML = h;
}
function dlgPick(i) {
  const n = DLG.node; if (!n.opts || i < 0 || i >= DLG.opts.length) return;
  SFX.click(null, 0.25); dlgShow(DLG.opts[i][1]);
}
function dlgKey(e) {
  const c = e.code; e.preventDefault();
  if (!DLG.node) return;
  if (DLG.typing) { if (c === 'KeyE' || c === 'Enter' || c === 'Space') { DLG.i = DLG.text.length; DLG.typing = false; dlgRender(); } return; }
  const n = DLG.node; if (!n.opts) return;
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(c), L = DLG.opts.length;
  if (m) { dlgPick(+m[1] - 1); return; }
  if (c === 'ArrowUp' || c === 'KeyW') { DLG.sel = (DLG.sel + L - 1) % L; dlgRender(); }
  else if (c === 'ArrowDown' || c === 'KeyS') { DLG.sel = (DLG.sel + 1) % L; dlgRender(); }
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
  npcDoorTalk(key, 1.9, 3.4);
}
// la puerta se abre despacio y el vecino se asoma a hablar
function npcDoorTalk(key, openDelay, wait) {
  const n = NPC[key], d = n.door; ST['npc_' + key] = true;
  npcStart(n, { wait }); n.g.visible = false; n.anim = { kind: 'wait', t: 0 };
  setTimeout(() => { d.locked = false; d.target = 1.45; d.open = true; d.col.on = false; playRec('doorOpen', d.pos.clone(), 0.6, 0.8); n.g.visible = true; n.g.position.copy(n.home); npcFace(n); }, openDelay * 1000);
}
// rellano: está ahí, a oscuras, cuando subes. Da un paso hacia ti y empieza a preguntar.
function npcAppear(key) {
  const n = NPC[key]; ST['npc_' + key] = true;
  SFX.sting(0.9); P.shake = 0.45;
  if (WORLD.power === 'pre') { SFX.button(n.home.clone().add(new V3(0.4, 1.2, 0)), 0.6); WORLD.stairTimer = Math.max(WORLD.stairTimer, 40); }   // ha sido él quien ha encendido la luz
  const dir = n.home.clone().sub(P.pos); dir.y = 0; const dl = dir.length(); dir.normalize();
  const tgt = P.pos.clone().addScaledVector(dir, Math.min(dl, 0.78)); tgt.y = n.home.y;
  n.g.position.copy(n.home); npcFace(n); n.anim = { kind: 'lunge', t: 0, from: n.home.clone(), to: tgt, dur: 0.35 };
  npcStart(n, { wait: 0.9 });
}
// Pilar coge la caja de la pizza
function npcTakePizza() {
  if (pizzaVM) { camera.remove(pizzaVM); pizzaVM = null; SFX.thump(null, 0.25, 160); }
  ST.pizzaLeft = true;
}
const NPC_CLOSED = {
  julian: 'No abre. Al otro lado, alguien respira pegado a la puerta.',
  manolo: 'Ya no contesta. Al otro lado, la radio sigue sonando muy bajito.',
  pilar: 'Pilar no abre. Al otro lado la oyes llorar muy bajito.',
};
function npcEnd(kind) {
  const n = DLG.npc; $('dlg').style.display = 'none'; DLG.node = null;
  n.anim = { kind: 'back', t: 0, from: n.g.position.clone() };
  if (kind === 'pilar') {
    // se va la luz en mitad de la frase: Rosario ya lo sabe
    npcTakePizza(); n.anim = { kind: 'hold', t: 0, dur: 2.2 };
    blackout(true);
    setTimeout(() => sub('PILAR: (en un susurro) ...Ya lo sabe. Ha cortado la luz. Y el teléfono.', 3.2), 700);
    setTimeout(() => sub('PILAR: (desde dentro, echando el cerrojo) Enciéndela. Y no hagas ruido.', 3.2), 3600);
    setTimeout(() => { if (MODE === 'play') sub('NICO: (enciende la linterna) Vale... Para abajo y a la calle.'); }, 7600);
  }
  // Julián parece ayudarte... y en cuanto cierra, avisa a Rosario por la emisora
  if (DLG.lastBetray) { DLG.lastBetray = false; const dp = n.door.pos.clone(); setTimeout(() => { if (MODE === 'play') sub('VOZ: (al otro lado de la puerta, muy bajo) ...Rosario. Ha entrado uno. Va a por los fusibles, al segundo A. Cambio.', 5, { pos: dp }); }, 2600); }
  if (kind === 'noise') { SFX.sting(0.5); setTimeout(() => { makeNoise(P.pos.clone(), 60); if (S.state !== 'dormant' && S.state !== 'chase') { S.state = 'investigate'; S.investigateP = P.pos.clone(); planTo(P.pos.clone()); S.voice && S.voice.setMode('near'); } }, 400); }
}
function updateDialogue(dt) {
  const n = DLG.npc; if (!n) { MODE = 'play'; return; }
  n.t += dt;
  const a = n.anim;
  if (a && a.kind === 'hold') {
    a.t += dt; if (a.t > a.dur) n.anim = { kind: 'back', t: 0, from: n.g.position.clone() };
  } else if (a && a.kind === 'lunge') {
    a.t += dt; const u = Math.min(1, a.t / (a.dur || 0.16)), e = 1 - Math.pow(1 - u, 3);
    n.g.position.lerpVectors(a.from, a.to, e); npcFace(n);
    if (u >= 1) n.anim = null;
  } else if (a && a.kind === 'back') {
    a.t += dt; const u = Math.min(1, a.t / 0.7);
    n.g.position.lerpVectors(a.from, n.home, u * u); n.g.rotation.y = angLerp(n.g.rotation.y, n.def.yaw, dt * 4);
    if (u >= 1 && !a.closed && n.door) { a.closed = true; const d = n.door; d.setOpen(false); d.locked = true; d.lockedText = NPC_CLOSED[n.key] || 'No abre.'; d.onTry = null; if (n.key === 'pilar') d.verbFn = null; }
    if (a.t > 1.3) { if (NPC_FILL) NPC_FILL.on = false; if (n.def.stay) n.watch = true; else n.g.visible = false; n.anim = null; DLG.npc = null; MODE = 'play'; lockPointer(); return; }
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
  // sin linterna, una luz tenue le da en la cara para que se le vea bien
  if (NPC_FILL) { const on = !ST.hasFL && n.g.visible; NPC_FILL.on = on; if (on) { const p = n.g.position; NPC_FILL.pos.set((p.x + P.pos.x) / 2, p.y + 1.75, (p.z + P.pos.z) / 2); } }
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
  // el vecino del 2º: al llegar a su rellano antes de la entrega
  const r = NPC.ramiro;
  if (r && !ST.npc_ramiro && ST.phase === 0 && !ST.knocked && MODE === 'play' && Math.abs(P.pos.y - 2 * H) < 0.35 && P.pos.x > 4.15 && P.pos.x < 8 && P.pos.z < -1.95 && P.pos.z > -4.1) npcAppear('ramiro');
  // se queda en el rellano mirándote... hasta que se va la luz
  for (const k in NPC) {
    const n = NPC[k]; if (!n.watch) continue;
    if (ST.phase >= 1) { n.watch = false; n.g.visible = false; continue; }
    const p = n.g.position; n.g.rotation.y = angLerp(n.g.rotation.y, Math.atan2(P.pos.x - p.x, P.pos.z - p.z), dt * 2.5);
  }
  const j = NPC.julian;
  if (j && !ST.npc_julian && ST.phase === 1 && pf === 2 && MODE === 'play' && !P.hidden &&
    P.pos.x < -6.9 && P.pos.x > -10.2 && P.pos.z > -4.0 && P.pos.z < -2.0 && S.state !== 'chase') {
    if (S.state !== 'dormant' && S.pos.distanceTo(P.pos) < 8) { teleportFar(2); S.state = 'patrol'; S.path = []; }   // que Rosario no estropee la escena
    npcBurst('julian');
  }
}
