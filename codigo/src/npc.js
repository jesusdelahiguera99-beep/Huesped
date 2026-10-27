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
  // 3ºB: Marisa, inquilina nueva. Habla con la cadena puesta, con una vela (solo tras el apagón)
  marisa: { door: '3B', home: [-1.3, 3 * H, -4.72], yaw: 0, h: 1.66, pose: 0, arms: 'auto', who: 'VECINA', knock: 1,
    voice: { f: 250, v: 50, vol: 0.16, type: 'triangle', dur: 0.038, muffle: 2600 } },
  // 5ºB: Ernesto, conductor de autobús. Muy simpático. Demasiado.
  ernesto: { door: '5B', home: [-1.3, 5 * H, -4.72], yaw: 0, h: 1.8, arms: 'autoT', who: 'VECINO', knock: 1,
    voice: { f: 125, v: 28, vol: 0.2, type: 'sawtooth', dur: 0.045, muffle: 1500 } },
  // rellano del 2º: un vecino mayor que te espera a oscuras al subir y te sonsaca
  ramiro: { door: null, home: [3.25, 2 * H, -3.05], yaw: Math.PI / 2, h: 1.71, arms: 'autoT', skel: true, who: 'VECINO', stay: true,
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
// cambia la forma de la cabeza (mismo modelo, otra cara): ancho, mandíbula, nariz, altura del cráneo y cuello
function npcMorphHead(group, M) {
  let top = 0, zf = -1e9;
  for (const m of group.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i)); }
  const chin = top * 0.872, nose = top * 0.928, neck0 = top * 0.83;
  for (const m of group.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > nose - 0.03 && y < nose + 0.03 && Math.abs(p.getX(i)) < 0.03) zf = Math.max(zf, p.getZ(i)); } }
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  for (const m of group.children) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const hw = sm(chin - 0.04, chin + 0.01, y);                       // 0 en el cuello, 1 en la cabeza
      const nw = sm(neck0 - 0.05, neck0, y) * (1 - sm(chin - 0.02, chin + 0.02, y));   // cuello
      const jw = hw * (1 - sm(chin + 0.02, nose, y));                  // mandíbula (de la barbilla a la nariz)
      const sx = 1 + (M.w - 1) * hw + (M.jaw - 1) * jw + (M.neck - 1) * nw, sz = 1 + (M.d - 1) * hw + (M.neck - 1) * nw * 0.8;
      x *= sx; z *= sz;
      if (hw > 0) y = chin + (y - chin) * (1 + (M.hy - 1) * hw);       // cráneo más alto o más bajo
      if (M.nose && Math.abs(x) < 0.03 && Math.abs(p.getY(i) - nose) < 0.028 && z > zf - 0.04) z += M.nose * (1 - Math.abs(x) / 0.03) * (1 - Math.abs(p.getY(i) - nose) / 0.028);
      if (M.chin) { const cw = hw * (1 - sm(chin, chin + 0.04, p.getY(i))); y -= M.chin * cw; z += M.chin * 0.5 * cw * (z > 0 ? 1 : 0); }
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere();
  }
}
// calcula hombro y mano de un modelo en pose de "A" para bajarle los brazos
function npcAutoArms(group, tpose) {
  let top = 0, hx = 0, hy = 0;
  for (const m of group.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i)); }
  for (const m of group.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = Math.abs(p.getX(i)); if ((tpose ? y < top * 0.95 && y > top * 0.6 : y < top * 0.78 && y > top * 0.35) && x > hx) { hx = x; hy = y; } } }
  const sx = top * 0.115, sy = top * 0.815;
  if (tpose) return { sh: [sx + 0.03, sy], hand: [hx, hy], ang: Math.max(0, Math.atan2(hx - sx, sy - hy) - 0.12), torso: sx + 0.02 };
  return { sh: [sx, sy], hand: [hx, hy], ang: Math.max(0, Math.atan2(hx - sx, sy - hy) - 0.06), torso: sx + 0.015 };
}
/* ---------------- vecinos con esqueleto (animaciones de Mixamo) ---------------- */
const npcBoneKey = n => n.replace(/^mixamorig\d*:?/, '').replace(/_\d+$/, '');
function npcClip(name, bones) {
  const a = NPC_ANIM[name], tracks = [];
  const hip = a.tracks.find(t => t[0] === 'Hips' && t[1] === 'position');
  const k = hip && bones.Hips ? bones.Hips.position.y / hip[2][1] : 1;   // misma altura de cadera que el modelo
  for (const [b, prop, v] of a.tracks) {
    const bn = bones[b]; if (!bn) continue;
    const st = prop === 'quaternion' ? 4 : 3, cnt = v.length / st, times = [];
    for (let i = 0; i < cnt; i++) times.push(i / a.fps);
    const vals = prop === 'position' ? v.map(x => x * k) : v;
    tracks.push(new (prop === 'quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(bn.name + '.' + prop, times, vals));
  }
  return new THREE.AnimationClip(name, a.dur, tracks);
}
function npcSkel(key, def, gl) {
  const model = gl.scene; convertModel(model);
  const bones = {}; model.traverse(o => { if (o.isBone) { const k = npcBoneKey(o.name); if (!bones[k]) bones[k] = o; } });   // el primero: el FBX repite huesos por dentro
  // los FBX de Mixamo con varias mallas traen huesos repetidos: cada malla se ata al hueso «bueno» (el que anima el clip)
  model.updateMatrixWorld(true);
  const M1 = new THREE.Matrix4();
  model.traverse(o => { if (!o.isSkinnedMesh) return; const sk = o.skeleton;
    sk.bones.forEach((b, i) => { const c = bones[npcBoneKey(b.name)]; if (!c || c === b) return;
      M1.copy(c.matrixWorld).invert().multiply(b.matrixWorld).multiply(sk.boneInverses[i]); sk.boneInverses[i].copy(M1); sk.bones[i] = c; });
    sk.boneMatrices.fill(0); sk.update(); });
  const body = new THREE.Group(); body.add(model);
  const g = new THREE.Group(); g.add(body); g.position.set(def.home[0], def.home[1], def.home[2]); g.rotation.y = def.yaw; g.visible = false; scene.add(g);
  const mixer = new THREE.AnimationMixer(model);
  const idle = mixer.clipAction(npcClip(def.idle || 'idle', bones)), walk = mixer.clipAction(npcClip(def.walk || 'walk', bones));
  idle.play(); walk.play(); walk.setEffectiveWeight(0); idle.time = Math.random() * 3; mixer.update(0);
  // tamaño: de pie, por los huesos
  g.updateMatrixWorld(true); const gp = g.position.clone(), bb = new THREE.Box3();
  const v = new V3();   // la malla ya deformada (los huesos solos se quedan cortos: falta la cabeza y la suela)
  model.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.boneTransform(i, v); v.applyMatrix4(o.matrixWorld); bb.expandByPoint(v.sub(gp)); } });
  const sc = (def.h || 1.72) / Math.max(1e-3, bb.max.y - bb.min.y);
  body.scale.setScalar(sc); body.position.y = -bb.min.y * sc;
  NPC[key] = { key, def, g, body, door: def.door ? ROOMDOORS[def.door] : null, home: new V3(def.home[0], def.home[1], def.home[2]), t: 0, anim: null,
    skel: { mixer, idle, walk, w: 0, last: g.position.clone(), head: bones.Head } };
}
// avanza la animación: anda si se está moviendo, respira si está quieto
function npcAnimTick(dt) {
  for (const k in NPC) {
    const n = NPC[k], s = n.skel; if (!s || !n.g.visible) continue;
    const p = n.g.position, sp = Math.hypot(p.x - s.last.x, p.z - s.last.z) / Math.max(dt, 1e-3); s.last.copy(p);
    s.w += ((sp > 0.25 ? 1 : 0) - s.w) * Math.min(1, dt * 6);
    s.walk.setEffectiveWeight(s.w); s.idle.setEffectiveWeight(1 - s.w);
    s.walk.timeScale = clamp(sp / 1.0, 0.6, 1.4);
    s.mixer.update(dt);
  }
}
let NPC_FILL = null;
async function initNPCs() {
  if (typeof NPC_DATA === 'undefined' || !THREE.GLTFLoader) return;
  NPC_FILL = addLight(0, -50, 0, 0xffd2a0, 2.6, { i: 0.75, group: 'misc', on: false });
  for (const key of Object.keys(NPC_DEFS)) {
    try {
      const def = NPC_DEFS[key];
      const gl = await new Promise((r, e) => new THREE.GLTFLoader().parse(b64ToBuf(NPC_DATA[key]), '', r, e));
      if (def.skel && typeof NPC_ANIM !== 'undefined') { npcSkel(key, def, gl); continue; }
      let src = gl.scene;
      if (def.pose !== undefined) src = npcPose(gl, def.pose, def.headUp);
      convertModel(src);
      const body = npcBake(src, def.h || (key === 'manolo' ? 1.74 : 1.76));
      if (def.arms === 'auto' || def.arms === 'autoT') def.arms = npcAutoArms(body, def.arms === 'autoT');
      if (def.arms) npcLowerArms(body, def.arms);
      if (def.head) npcMorphHead(body, def.head);
      if (def.wide) body.scale.set(def.wide, 1, def.wide * 1.04);   // más ancho: otra complexión con el mismo cuerpo
      const g = new THREE.Group(); g.add(body); g.position.set(def.home[0], def.home[1], def.home[2]); g.rotation.y = def.yaw; g.visible = false; scene.add(g);
      NPC[key] = { key, def, g, body, door: def.door ? ROOMDOORS[def.door] : null, home: new V3(def.home[0], def.home[1], def.home[2]), t: 0, anim: null };
    } catch (e) { console.warn('vecino', key, e); }
  }
  if (typeof ftfKeep === 'function') for (const k in NPC) ftfKeep(NPC[k].g);
  if (typeof charLight === 'function') for (const k in NPC) charLight(NPC[k].g);
  if (typeof applyFtfStyle === 'function') applyFtfStyle();   // los vecinos también, con el mismo estilo
  // 1ºA: la puerta se llama, no se abre
  const d1 = ROOMDOORS['1A'], man = NPC.manolo;
  if (d1 && man) {
    d1.verbFn = () => ST.npcManolo ? 'Abrir' : 'Llamar a la puerta';
    d1.onTry = (d) => { if (ST.npcManolo || MODE !== 'play') return false; npcKnock('manolo'); return true; };
  }
  // vecinos a los que se puede llamar a partir del apagón
  for (const k in NPC) {
    const n = NPC[k]; if (!n.def.knock || !n.door) continue;
    n.door.verbFn = () => ST['npc_' + k] ? 'Abrir' : 'Llamar a la puerta';
    n.door.onTry = (d) => {
      if (ST['npc_' + k] || MODE !== 'play') return false;
      if (ST.phase < n.def.knock) { SFX.knock(d.pos.clone(), 0.7); sub(pick(['Llamas. Nadie contesta... pero la mirilla se oscurece un momento.', 'Llamas. Al otro lado, alguien deja de moverse.']), 3); return true; }
      npcKnock(k); return true;
    };
  }
}

// al llegar a su rellano, se entreabre la puerta y te llaman (así se sabe que se puede hablar con ellos)
const NPC_CALLS = {
  manolo: { floor: 1, phase: 0, line: 'VECINO: (desde el fondo del pasillo, entreabriendo la puerta del 1ºA) ¿Quién anda ahí? ...Ven un momento, chaval.' },
  marisa: { floor: 3, phase: 1, light: true, line: 'VECINA: (asomada a la puerta del 3ºB, con una vela) Psst... ¡Chico! Aquí. Pero no hagas ruido.' },
  ernesto: { floor: 5, phase: 1, line: 'VECINO: (desde la puerta del 5ºB, en voz muy alta) ¡Eh, chaval! ¡El de la pizza! ¡Ven, ven, no te quedes ahí!' },
};
/* ---------------- conversaciones ---------------- */
const DLG = { npc: null, node: null, text: '', who: '', i: 0, tt: 0, typing: false, opts: [], sel: 0, wait: 0, endT: 0, tree: null };
const TREES = {
  // 2ºC — JULIÁN: parece que te ayuda; en cuanto cierra, avisa a Rosario por la emisora
  julian: {
    start: { line: '¡¿Quién eres?! ¿Qué haces en mi rellano a estas horas? ...¿Te ha abierto ella?', opts: [['Soy el de las pizzas. Se ha ido la luz y no puedo salir.', 'n1'], ['¿Quién es «ella»?', 'n2'], ['(Apartarle de un empujón y salir corriendo)', 'run']] },
    n1: { line: '¿Pizzas? ...Aquí nadie pide nada desde octubre. Si quieres salir necesitas la luz. Y para la luz, los fusibles que ha quitado la portera del cuadro.', opts: [['¿Dónde están los fusibles?', 'n3'], ['¿Qué portera?', 'n2'], ['¿Por qué iba a quitarlos?', 'n6'], ['Vale. Me voy.', 'ok']] },
    n2: { line: 'Rosario. Lleva la comunidad desde hace veinte años: las cuentas, las llaves, las reuniones del sótano... Aquí se hace lo que dice ella.', opts: [['¿Y los fusibles?', 'n3'], ['¿Qué reuniones?', 'n5'], ['¿Y usted también le hace caso?', 'n7'], ['Aquí pasa algo raro.', 'angry']] },
    n5: { line: '(Se le borra la sonrisa) De la comunidad. Cosas de vecinos. Tú no eres vecino.', opts: [['¿Y los fusibles?', 'n3'], ['Vale. Me voy.', 'ok']] },
    n6: { line: 'Para que nadie entre ni salga mientras hay reunión. Siempre lo hace los trece. (Mira hacia la escalera) Esta noche le ha tocado a ella apagar... y a ti estar dentro.', opts: [['¿Dónde están los fusibles?', 'n3'], ['¿Qué pasa los trece?', 'n5']] },
    n7: { line: '¿Yo? Yo arreglo radios. Tengo la emisora ahí dentro y me paso la noche escuchando a los camioneros. (Se ríe) A mí Rosario me deja tranquilo.', opts: [['¿Una emisora? ¿Puede pedir ayuda con ella?', 'n8'], ['¿Y los fusibles?', 'n3']] },
    n8: { line: '(Se pone delante de la puerta) Está rota. Se rompió ayer. ...Mira, lo de los fusibles sí te lo puedo decir. Así sales antes.', opts: [['Vale. ¿Dónde están?', 'n3']] },
    n3: { line: 'Los ha escondido en los pisos de los que se fueron, que tiene ella las llaves. El de enfrente, el de la niña: lo metió en el baúl de la cría, con su candado. La clave es el cumpleaños de la niña, lo tenía marcado en el calendario.', opts: [['¿Y los otros dos?', 'n4'], ['¿Qué le pasó a esa familia?', 'n9'], ['Gracias.', 'ok']] },
    n9: { line: 'Se fueron. Una noche, con lo puesto. La niña lloraba mucho, se la oía por el patio. (Se encoge de hombros) Hay gente que no aguanta vivir en comunidad.', opts: [['¿Y los otros dos fusibles?', 'n4'], ['Gracias.', 'ok']] },
    n4: { line: 'El del 4ºD, ni lo intentes sin llave. Rosario guarda copia de todas en su casa... y la de su casa, abajo, en el sótano. Ella nunca tira nada.', opts: [['Gracias. De verdad.', 'ok']] },
    ok: { line: 'Venga, chaval. Sin hacer ruido. Y si ves a Rosario, escóndete... por tu bien.', end: 'calm', betray: true },
    angry: { line: '¿Raro? ...Ya verás tú lo que es raro. ¡ROSARIO! ¡AQUÍ HAY UNO QUE NO ES DE LA CASA!', end: 'noise' },
    run: { line: '¡EH! ¡EEEH! ¡QUE SE ESCAPA!', end: 'noise', fast: true },
  },
  // 1ºA — MANOLO: el vecino de toda la vida que paga puntual y no pregunta
  manolo: {
    start: { line: '(Un hombre con camisa de cuadros sale al umbral. Dentro suena una radio muy bajita) Ah, eras tú. Te he oído subir. Tú no eres de la casa, ¿verdad?', opts: [['No. Traigo una pizza para el sexto.', 'm0'], ['¿Qué ha pasado con la luz?', 'm2'], ['¿Qué está escuchando?', 'm5'], ['Nada, ya me iba.', 'bye']] },
    m0: { line: 'Al sexto... (Se rasca la barbilla) Pues sube rápido y baja más rápido. Esta noche no es buena noche para andar por la escalera.', opts: [['¿Por qué no es buena noche?', 'm4'], ['¿Ha pasado algo?', 'm1'], ['Vale, gracias.', 'bye']] },
    m1: { line: '¿Aquí? Aquí nunca pasa nada. Rosario, la portera, lleva toda la tarde subiendo y bajando, mirando quién está en casa. A la mía ya ni llama: yo siempre he pagado a tiempo.', opts: [['¿Y si alguien no paga?', 'm3'], ['¿Desde cuándo manda ella?', 'm6'], ['Gracias.', 'bye']] },
    m2: { line: 'La luz se va cuando Rosario quiere. Los fusibles los tiene ella. Y sin luz el portal no abre, así que si pensabas salir ya puedes esperar sentado.', opts: [['¿Y por qué iba a cortarla?', 'm4'], ['¿Quién es Rosario?', 'm6'], ['Gracias.', 'bye']] },
    m3: { line: 'Pues que se le va la luz. Mi mujer también se quejaba, ¿sabes? Ahora baja conmigo a las reuniones del sótano y está mucho más tranquila.', opts: [['¿Puedo hablar con su mujer?', 'm7'], ['...Me tengo que ir.', 'bye']] },
    m4: { line: 'Porque es trece. Los trece hay reunión en el sótano y no se mueve nadie. (Sonríe) Si quieres, te bajas. A Rosario le gusta la gente nueva.', opts: [['¿Qué se hace en esas reuniones?', 'm8'], ['...Me tengo que ir.', 'bye']] },
    m5: { line: 'El parte de la noche. (Baja todavía más el volumen) Antes la ponía alta, pero a Rosario no le gusta el ruido. Dice que en un edificio se oye todo. Y es verdad: aquí se oye todo.', opts: [['¿Qué ha pasado con la luz?', 'm2'], ['¿Quién es Rosario?', 'm6']] },
    m6: { line: 'La portera. En el ochenta y dos nos querían echar a todos para tirar el bloque y hacer oficinas. Ella se plantó en el ayuntamiento y lo paró. Desde entonces le debemos el piso. Todos.', opts: [['¿Y qué le dan a cambio?', 'm3'], ['Gracias.', 'bye']] },
    m7: { line: '(Mira hacia dentro del piso, a oscuras) Encarna está acostada. Ya no habla mucho. ...Está tranquila, ¿eh? Muy tranquila.', opts: [['...Me tengo que ir.', 'bye']] },
    m8: { line: 'Se habla de la comunidad. De quién entra y de quién se va. Y se canta un poco. (Tararea dos notas y se para en seco) Bueno. Ya lo verás tú.', opts: [['...Me tengo que ir.', 'bye']] },
    bye: { line: 'Venga, chaval. Y pisa flojito, que aquí se oye todo.', end: 'calm' },
  },
  // rellano del 2º — RAMIRO: los ojos de Rosario en la escalera
  ramiro: {
    start: { line: '¿Esa pizza es para mí? ...Huele a pizza. (Te mira de arriba abajo) Así que tú eres el chico nuevo.', opts: [['No, es para otro piso.', 'r1'], ['¿Usted vive aquí?', 'r2'], ['¿Cómo sabe que soy nuevo?', 'r9'], ['(No contestar y seguir subiendo)', 'rq']] },
    rq: { line: '(Te agarra de la manga) Eh. Eh. Que te he hecho una pregunta, chaval. ...¿A qué piso vas?', opts: [['Al sexto B. Suélteme.', 'r6b'], ['A ninguno. Suélteme.', 'r4']] },
    r1: { line: '¿Para qué piso? Aquí ya no pide nadie. Dímelo, hombre, que yo conozco a todos.', opts: [['Para el sexto B.', 'r6b'], ['No sé, lo pone en el ticket.', 'r3'], ['Eso no es asunto suyo.', 'r4']] },
    r2: { line: 'Desde el sesenta y ocho. Conozco a todo el mundo. Y a todo el que entra. (Te mira la caja) ¿A qué piso vas?', opts: [['Al sexto B.', 'r6b'], ['A uno de arriba.', 'r3']] },
    r9: { line: 'Porque el de siempre era Paco, el gordo. Y Paco ya no reparte. (Sonríe sin enseñar los dientes) Dejó de venir. Como todos. ¿A qué piso vas?', opts: [['Al sexto B.', 'r6b'], ['A uno de arriba.', 'r3']] },
    r3: { line: '(Te mira la gorra, la caja, las manos) Ya. A uno de arriba. (Sonríe) ¿Te ha abierto Rosario? ¿Sabe Rosario que estás aquí?', opts: [['No he visto a ninguna Rosario.', 'r5'], ['¿Quién es Rosario?', 'r10'], ['Me tengo que ir.', 'rbye']] },
    r10: { line: 'La portera. La que nos cuida a todos. Cuando lo del derribo, en el ochenta y dos, fue la única que no se rindió. (Se toca el pecho) Yo estaba con ella desde el principio.', opts: [['Me tengo que ir.', 'rbye']] },
    r4: { line: 'Todo lo de este edificio es asunto mío. (Se acerca un poco más) Todo. ...Venga. ¿A qué piso?', opts: [['...Al sexto. Me voy.', 'r6b'], ['Me tengo que ir.', 'rbye']] },
    r6b: { line: '(Deja de sonreír) Al sexto B. Donde Pilar. ...Pilar no come pizza. Pilar ya casi no come nada, la pobre.', set: 'told6B', opts: [['¿Le pasa algo?', 'r7'], ['Bueno, me voy.', 'rbye']] },
    r7: { line: 'Cosas de familia. Su hija se fue. A veces la gente se va, y es mejor no preguntar. Tú sube, sube. Pero baja rápido, ¿eh? Que esta noche es trece.', opts: [['¿Qué pasa el trece?', 'r8'], ['¿Adónde se fue la hija?', 'r11'], ['Vale. Buenas noches.', 'rbye']] },
    r11: { line: '(Se le cambia la cara un segundo) Lucía no se fue a ningún sitio. Lucía está con la comunidad. ...Eso, que está muy bien. Sube.', opts: [['¿Qué pasa el trece?', 'r8'], ['Vale. Buenas noches.', 'rbye']] },
    r8: { line: '(Se ríe por la nariz) Reunión de vecinos. ...Rosario va a estar encantada de conocerte.', end: 'calm' },
    r5: { line: 'Ya la verás. Ella ve a todo el mundo. Sube, sube. Yo me quedo aquí.', end: 'calm' },
    rbye: { line: 'Sube, sube. Yo me quedo aquí. Mirando.', end: 'calm' },
  },
  // 3ºB — MARISA: inquilina nueva; todavía no es de ellos
  marisa: {
    start: { line: '(Abre con la cadena puesta. Es joven y lleva una vela en la mano.) ¿Eres... eres el de la pizza? Baja la voz, por favor.', opts: [['Sí. ¿Cómo lo sabe?', 'k1'], ['Necesito salir de aquí.', 'k2'], ['¿Por qué tiene la cadena puesta?', 'k6'], ['Perdone, me he equivocado.', 'kbye']] },
    k1: { line: 'Lo sabe todo el edificio. Rosario lo ha ido diciendo esta tarde por los rellanos: «Esta noche viene uno de fuera». Pensé que hablaba de un fontanero.', opts: [['¿Uno de fuera para qué?', 'k3'], ['Necesito salir de aquí.', 'k2']] },
    k2: { line: 'Por el portal no puedes: sin luz la puerta no abre, y la llave la tiene ella. (Mira hacia la escalera) Yo llevo aquí desde septiembre. Al principio todos eran muy amables.', opts: [['¿Y ya no lo son?', 'k3'], ['¿Sabe dónde están los fusibles?', 'k4']] },
    k6: { line: 'Porque Ernesto, el del quinto, tiene llave de mi piso. Dice que se la dio el casero «por si acaso». Cada mañana me encuentro el pan en la mesa de la cocina. Sin haberle pedido nada.', opts: [['¿Entra en su casa sin permiso?', 'k7'], ['Necesito salir de aquí.', 'k2']] },
    k7: { line: '(Le tiembla la vela) Se lo conté a Rosario y me dijo que no fuera desagradecida, que aquí los vecinos se cuidan unos a otros. Desde entonces duermo con la cadena puesta.', opts: [['¿Y por qué no llama a alguien?', 'k9'], ['Necesito salir de aquí.', 'k2']] },
    k9: { line: 'Mi teléfono lleva una semana sin línea. Desde el día que dije que no pensaba bajar a sus reuniones. (Baja la voz) Y el de la portería lo tiene ella.', opts: [['¿Qué reuniones?', 'k3'], ['¿Sabe dónde están los fusibles?', 'k4']] },
    k3: { line: 'Las del sótano. Esta noche hay una y Rosario dice que ya me toca bajar, que me van a «presentar» a la comunidad. ...Y a ti también, supongo. Por eso te esperaban.', opts: [['¿Conoce a Lucía, la del sexto?', 'k8'], ['Venga conmigo. Salimos juntos.', 'k5'], ['¿Sabe dónde están los fusibles?', 'k4']] },
    k8: { line: 'La vi una vez. El trece de octubre, bajando al sótano de la mano de Rosario, con un vestido blanco. Me sonrió como si fuera su cumpleaños. No la he vuelto a ver subir.', set: 'knowLucia', opts: [['Venga conmigo. Salimos juntos.', 'k5'], ['¿Sabe dónde están los fusibles?', 'k4']] },
    k4: { line: 'Rosario los ha escondido en los pisos de los que se fueron. Tiene las llaves de todos. La del 4ºD, en su casa, en el cajón de la mesa camilla.', set: 'marisaHint', opts: [['Venga conmigo. Salimos juntos.', 'k5'], ['Gracias.', 'kbye']] },
    k5: { line: 'No puedo. Si no estoy cuando bajen a buscarme, vendrán a por mí antes. (Te aprieta la mano por la rendija) Si sales... avisa a alguien. Di que hay una chica en el tercero B.', set: 'marisaAsk', end: 'calm' },
    kbye: { line: 'Vale. (Va a cerrar y se para) Ten cuidado con todos. Sobre todo con los que te sonrían.', end: 'calm' },
  },
  // 5ºB — ERNESTO: conductor del autobús nocturno; simpático. Demasiado.
  ernesto: {
    start: { line: '(Abre de par en par, en camiseta, con una sonrisa enorme) ¡Hombre! ¡El chico de la pizza! Pasa, pasa, que con este apagón no se ve nada.', opts: [['Solo quiero salir del edificio.', 'e1'], ['¿Cómo sabe que soy el de la pizza?', 'e2'], ['¿Usted a qué se dedica?', 'e5'], ['No, gracias. Me voy.', 'ebye']] },
    e1: { line: '¡Claro, hombre! Yo te acompaño. Me conozco esta escalera a oscuras como la palma de la mano. Bajamos juntos y te abro el portal.', opts: [['Vale... vamos.', 'e3'], ['¿Tiene llave del portal?', 'e4'], ['Prefiero ir solo.', 'ebye2']] },
    e2: { line: '(Se ríe) En este edificio las noticias suben más rápido que el ascensor. Venga, que te acompaño abajo.', opts: [['Vale... vamos.', 'e3'], ['¿Conoce a la chica del tercero?', 'e7'], ['Prefiero ir solo.', 'ebye2']] },
    e5: { line: '¡Conductor! El autobús de noche, el búho, treinta años. Llevo a la gente a casa. (Te guiña un ojo) Y a veces a otros sitios, cuando la comunidad lo necesita.', opts: [['¿A qué sitios?', 'e6'], ['Solo quiero salir del edificio.', 'e1']] },
    e6: { line: 'A Lucía, la del sexto, la llevé yo a su sitio nuevo. Iba guapísima. (Deja de sonreír un momento; vuelve a sonreír) Bueno, ¿bajamos o qué?', opts: [['¿Qué sitio nuevo?', 'e4'], ['Prefiero ir solo.', 'ebye2']] },
    e7: { line: '¿Marisa? ¡Un encanto! Le subo el pan todas las mañanas, que la chica vive sola y no come. Esta noche la presentamos a la comunidad. Se va a poner contentísima.', opts: [['Vale... vamos.', 'e3'], ['Prefiero ir solo.', 'ebye2']] },
    e4: { line: 'Llave, llave... no. Pero Rosario sí. Y Rosario está abajo, esperándote. No te va a pasar nada, chaval.', opts: [['¿Esperándome a mí?', 'e3'], ['Prefiero ir solo.', 'ebye2']] },
    e3: { line: '(Te agarra del brazo, muy fuerte) Eso es. Despacito. Rosario solo quiere conocerte. Es una reunión de vecinos, nada más... ¿Adónde vas? ¡EH!', end: 'grab' },
    ebye: { line: 'Como quieras. Pero de aquí no se va nadie esta noche, ¿eh? (No deja de sonreír)', end: 'calm' },
    ebye2: { line: '(La sonrisa no se le mueve ni un milímetro) Como veas. Ya nos veremos abajo.', end: 'calm' },
  },
  // 6ºB — PILAR: la que pidió la pizza; la obligaron a llamar
  pilar: {
    start: { line: '(Abre la puerta despacio, lo justo para asomarse. Mira hacia la escalera antes de mirarte a ti.) ¿Te ha visto alguien subir? ¿Te ha preguntado alguien a qué piso venías?', opts: [
      ['Un vecino en el segundo. Le he dicho que venía aquí.', 'p_seen', () => ST.told6B], ['Un vecino en el segundo, pero no le he dicho nada.', 'p_seen2', () => ST.npc_ramiro && !ST.told6B],
      ['Nadie. ¿Por qué?', 'p_noone', () => !ST.npc_ramiro], ['Señora, su pizza.', 'p_pizza'], ['¿Está usted bien?', 'p_ok']] },
    p_seen: { line: '(Cierra los ojos) Ramiro. Entonces ella ya sabe que has llegado. Aquí todo llega a Rosario. ...No hay tiempo. Escúchame bien.', opts: [['¿Quién es Rosario?', 'p_ros'], ['Yo solo traigo una pizza.', 'p_pizza']] },
    p_seen2: { line: 'Ramiro. Si te ha visto Ramiro, lo sabrá ella antes de que bajes. ...Escúchame bien.', opts: [['¿Quién es «ella»?', 'p_ros'], ['Yo solo traigo una pizza.', 'p_pizza']] },
    p_noone: { line: 'Porque en este edificio nunca es nadie. Siempre hay alguien mirando. ...Escúchame bien.', opts: [['¿Mirando quién?', 'p_ros'], ['Yo solo traigo una pizza.', 'p_pizza']] },
    p_ok: { line: 'No. Hace un mes que no estoy bien. (Baja la voz) Y tú tampoco vas a estar bien si te quedas mucho aquí.', opts: [['¿Qué ha pasado?', 'p_ros'], ['Le doy la pizza y me voy.', 'p_pizza']] },
    p_pizza: { line: '(Coge la caja sin mirarla) Yo no quería pizza, hijo. Me hicieron llamar a la pizzería. Pedí que la subiera «el chico nuevo»... como me dijeron.', act: 'pizza', opts: [['¿Quién le hizo llamar?', 'p_ros'], ['¿Por qué el chico nuevo?', 'p_bait']] },
    p_bait: { line: 'Porque a ti no te va a echar de menos nadie esta noche. Rosario necesitaba a alguien de fuera para la reunión del trece. (Se le quiebra la voz) Me prometieron que si llamaba me devolvían a Lucía.', set: 'knowLucia', opts: [['¿Quién es Lucía?', 'p_ros'], ['¿Y por qué me lo cuenta?', 'p_why2']] },
    p_why2: { line: 'Porque no puedo. Te he visto subir con tu caja y tu gorra, y no puedo hacerte lo que le hicieron a ella.', opts: [['¿Qué le hicieron?', 'p_luc'], ['Hay que llamar a la policía.', 'p_poli']] },
    p_go: { line: 'Ya lo es. Te estaban esperando a ti. (Mira detrás de ti) Desde que has entrado por el portal.', opts: [['¿Quién me esperaba?', 'p_ros'], ['¿A mí? ¿Por qué?', 'p_bait']] },
    p_ros: { line: 'Rosario, la portera. Hace «reuniones» en el sótano y baja todo el bloque. Todos. El mes pasado se llevaron a mi hija, a Lucía. Dicen que fue «elegida». Esta noche el elegido eres tú.', act: 'pizza', set: 'knowLucia', opts: [['¿Elegido para qué?', 'p_luc'], ['¿Yo? ¿Por qué yo?', 'p_bait'], ['¿Hay alguien en quien pueda confiar?', 'p_trust'], ['Hay que llamar a la policía.', 'p_poli']] },
    p_luc: { line: '(Niega con la cabeza) No lo sé. Nadie me lo dice. Tenía diecisiete años y quería ser enfermera. Su cuarto sigue como lo dejó. Y los vecinos me sonríen en la escalera... como si no hubiera pasado nada.', opts: [['Hay que llamar a la policía.', 'p_poli'], ['¿Por qué no se va usted?', 'p_why'], ['¿Hay alguien en quien pueda confiar?', 'p_trust']] },
    p_trust: { line: 'Marisa, la del tercero B. Llegó en septiembre; todavía no es de ellos. (Te agarra la muñeca) Pero el trece la van a «presentar». Como a Lucía. De los demás, ni te acerques. Ni al simpático del quinto.', opts: [['Hay que llamar a la policía.', 'p_poli'], ['¿Por qué no se va usted?', 'p_why']] },
    p_why: { line: 'Porque si me voy, Lucía se queda sola con ellos. Y porque no me dejarían llegar ni al portal.', opts: [['Hay que llamar a la policía.', 'p_poli']] },
    p_poli: { line: 'Mi teléfono lo escuchan. Tienes que salir tú y llamar desde fuera. Hay una cabina en la esquina. Y no te fíes de nadie de este edificio. De nadie. Por muy amables que sean contigo.', opts: [['¿Y usted qué va a hacer?', 'p_end'], ['Vale. Me voy ya.', 'p_end']] },
    p_end: { line: 'Yo me encierro y espero. (Rebusca en el mueble del recibidor y te pone algo frío en la mano) Toma. Era de Lucía. Ahí abajo vas a necesitar una linterna. Baja despacio y, si la oyes tararear, escón...', end: 'pilar' },
  },
  // la cabina de la esquina: el 091 (el final)
  police: {
    start: { line: '091, policía. ¿Cuál es su emergencia?', opts: [['Hay gente retenida en un edificio. Bloque 13.', 'c1'], ['La portera de mi... de un edificio... (no te salen las palabras)', 'c0']] },
    c0: { line: 'Tranquilo. Respire. Dígame la dirección y qué está pasando.', opts: [['Bloque 13. Hay gente retenida dentro.', 'c1']] },
    c1: { line: 'Bloque 13, de acuerdo. ¿Quién está retenido? ¿Hay alguien herido?', opts: [
      ['Una chica en el tercero B, Marisa. Esta noche iban a por ella.', 'c_mar', () => ST.marisaAsk],
      ['Una mujer en el sexto B. Se llevaron a su hija, Lucía, hace un mes.', 'c_luc', () => ST.knowLucia],
      ['No lo sé. Todo el edificio... hacen reuniones en el sótano.', 'c_vago']] },
    c_mar: { line: 'Tercero B, una mujer joven, de acuerdo. (Se oye teclear) ¿Algo más? ¿Algún menor? ¿Armas?', set: 'toldMarisa', opts: [
      ['Y en el sexto B: desapareció una chica de diecisiete años, Lucía.', 'c_luc2', () => ST.knowLucia], ['Tengo una foto. Están todos en el sótano.', 'c_foto']] },
    c_luc: { line: '¿Una menor desaparecida hace un mes? (La voz cambia) ¿Se denunció?', set: 'toldLucia', opts: [
      ['Y una chica en el tercero B, Marisa. Iban a por ella esta noche.', 'c_mar2', () => ST.marisaAsk], ['Tengo una foto. Están todos en el sótano.', 'c_foto']] },
    c_luc2: { line: 'Una menor desaparecida. Esto ya es otra cosa. Le paso la nota al grupo de menores.', set: 'toldLucia', opts: [['Tengo una foto. Están todos en el sótano.', 'c_foto']] },
    c_mar2: { line: 'Tercero B. Anotado. (Teclea rápido) Siga.', set: 'toldMarisa', opts: [['Tengo una foto. Están todos en el sótano.', 'c_foto']] },
    c_vago: { line: '(Un silencio) Reuniones en un sótano. De acuerdo. ¿Y usted desde dónde llama?', opts: [['Desde la cabina de la esquina. Tengo una foto.', 'c_foto']] },
    c_foto: { line: 'No toque nada más y no vuelva a entrar. Una patrulla va de camino. Quédese en la cabina, a la vista, hasta que lleguen.', end: 'call' },
  },
};
function dlgShow(id) {
  const n = DLG.tree[id]; DLG.node = n; DLG.text = n.line; DLG.i = 0; DLG.tt = 0; DLG.typing = true; DLG.sel = 0;
  if (!DLG.seen || DLG.seenTree !== DLG.tree) { DLG.seen = new Set(); DLG.seenTree = DLG.tree; } DLG.seen.add(id);
  const all = (n.opts || []).filter(o => !o[2] || o[2]()), fresh = all.filter(o => !DLG.seen.has(o[1]));
  DLG.opts = fresh.length ? fresh : all;   // sin bucles: no se vuelve a preguntar lo que ya te han contestado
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
$('dlg').addEventListener('click', (e) => { if (DLG.node && DLG.typing) { DLG.i = DLG.text.length; DLG.typing = false; dlgRender(); return; } const op = e.target.closest('.op'); if (!op || !DLG.node) return; dlgPick([...$('dlg').querySelectorAll('.op')].indexOf(op)); });

/* ---------------- escenas ---------------- */
function npcFace(n) { const p = n.g.position; n.g.rotation.y = Math.atan2(P.pos.x - p.x, P.pos.z - p.z); }
function npcStart(n, opts) {
  DLG.spot = null;
  MODE = 'dlg'; UI.prompt.innerHTML = ''; for (const k in KEYS) KEYS[k] = false;
  DLG.npc = n; DLG.tree = TREES[n.key]; DLG.node = null; DLG.wait = opts.wait; DLG.endT = 0; DLG.seen = null;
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
  const n = NPC[key], d = n.door; if (key === 'manolo') ST.npcManolo = true;
  SFX.knock(d.pos.clone(), 0.8); makeNoise(d.pos, 3.5);
  npcDoorTalk(key, 1.9, 3.4);
}
// la puerta se abre despacio y el vecino se asoma a hablar
function npcDoorTalk(key, openDelay, wait) {
  const n = NPC[key], d = n.door; ST['npc_' + key] = true;
  npcStart(n, { wait });
  // el jugador se coloca delante de la puerta (si llega en diagonal, el marco tapa al vecino)
  const ins = Math.sign(n.home.z - d.pos.z) || -1; DLG.spot = new V3(d.pos.x, P.pos.y, d.pos.z - ins * 1.3); n.g.visible = false; n.anim = { kind: 'wait', t: 0 };
  setTimeout(() => { d.locked = false; d.target = 1.45; d.open = true; d.col.on = false; playRec('doorOpen', d.pos.clone(), 0.6, 0.8); n.g.visible = true; n.g.position.copy(npcThreshold(n)); npcFace(n); }, openDelay * 1000);
}
// en el umbral, centrado en el hueco de la puerta: desde el pasillo, en diagonal, el marco lo tapaba si se quedaba dentro del piso
function npcThreshold(n) {
  const d = n.door; if (!d) return n.home.clone();
  const ins = Math.sign(n.home.z - d.pos.z) || -1;
  return new V3(d.pos.x, n.home.y, d.pos.z + ins * 0.08);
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
  marisa: 'Marisa no abre. Por debajo de la puerta se ve la luz de su vela.',
  ernesto: 'Ernesto no abre. Al otro lado se le oye reír solo.',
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
  if (kind === 'grab') {   // Ernesto te agarra del brazo; te sueltas de un tirón
    SFX.sting(0.8); P.shake = 1.0; flash(0x000000, 0.4);
    setTimeout(() => sub('ERNESTO: (gritando hacia la escalera) ¡ROSARIO! ¡EL DE LA PIZZA ESTÁ EN EL QUINTO!', 3.6), 900);
    setTimeout(() => { if (MODE === 'play') farHum(Math.max(0, Math.round(P.pos.y / H) - 3), 9); }, 4200);
  }
  if (kind === 'call') setTimeout(endingAfterCall, 1400);   // la llamada al 091: llega la patrulla (ending.js)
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
  } else if (n.g.visible && !n.skel) {
    n.g.rotation.z = Math.sin(n.t * 1.1) * 0.012; n.body.position.y = Math.sin(n.t * 2.0) * 0.004;
  }
  npcAnimTick(dt);
  if (DLG.spot) { const k = Math.min(1, dt * 3.2); P.pos.x += (DLG.spot.x - P.pos.x) * k; P.pos.z += (DLG.spot.z - P.pos.z) * k; if (Math.hypot(DLG.spot.x - P.pos.x, DLG.spot.z - P.pos.z) < 0.02) DLG.spot = null; }
  if (n.g.visible && (!a || a.kind === 'wait' || a.kind === 'hold')) { const q = n.g.position; n.g.rotation.y = angLerp(n.g.rotation.y, Math.atan2(P.pos.x - q.x, P.pos.z - q.z), Math.min(1, dt * 5)); }   // te sigue con la mirada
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
  npcAnimTick(dt);
  // el vecino del 2º: al llegar a su rellano antes de la entrega
  const r = NPC.ramiro;
  if (r && !ST.npc_ramiro && ST.phase === 0 && !ST.knocked && MODE === 'play' && Math.abs(P.pos.y - 2 * H) < 0.35 && P.pos.x > 4.15 && P.pos.x < 8 && P.pos.z < -1.95 && P.pos.z > -4.1) npcAppear('ramiro');
  // se queda en el rellano mirándote... hasta que se va la luz
  for (const k in NPC) {
    const n = NPC[k]; if (!n.watch) continue;
    if (ST.phase >= 1) { n.watch = false; n.g.visible = false; continue; }
    const p = n.g.position; n.g.rotation.y = angLerp(n.g.rotation.y, Math.atan2(P.pos.x - p.x, P.pos.z - p.z), dt * 2.5);
  }
  for (const k in NPC_CALLS) {
    const n = NPC[k], c = NPC_CALLS[k]; if (!n || !n.door || ST['npc_' + k]) continue;
    const onFloor = Math.abs(P.pos.y - c.floor * H) < 0.35;
    if (!n.calling && !ST['call_' + k] && ST.phase >= c.phase && MODE === 'play' && onFloor && !P.hidden && S.state !== 'chase' && P.pos.x > 3.9) {
      ST['call_' + k] = true; n.calling = true; const d = n.door;
      d.locked = false; d.target = 0.32; d.open = true; playRec('doorOpen', d.pos.clone(), 0.45, 0.9);
      if (c.light) { n.callL = addLight(d.pos.x, d.pos.y + 1.2, d.pos.z - 0.8, 0xffb060, 3.2, { i: 0.8, band: [d.pos.y - 0.2, d.pos.y + 3], group: 'misc', flick: 0.25 }); n.callL.pri = 0.3; }
      sub(c.line, 4.2);
    }
    if (n.calling && onFloor && MODE === 'play' && !P.hidden && S.state !== 'chase' && Math.hypot(P.pos.x - n.door.pos.x, P.pos.z - n.door.pos.z) < 2.7) {
      n.calling = false; if (n.callL) n.callL.on = false; if (k === 'manolo') ST.npcManolo = true;
      npcDoorTalk(k, 0.25, 0.9);
    }
  }
  const j = NPC.julian;
  if (j && !ST.npc_julian && ST.phase === 1 && pf === 2 && MODE === 'play' && !P.hidden &&
    P.pos.x < -6.9 && P.pos.x > -10.2 && P.pos.z > -4.0 && P.pos.z < -2.0 && S.state !== 'chase') {
    if (S.state !== 'dormant' && S.pos.distanceTo(P.pos) < 8) { teleportFar(2); S.state = 'patrol'; S.path = []; }   // que Rosario no estropee la escena
    npcBurst('julian');
  }
}
