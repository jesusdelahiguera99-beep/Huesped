/* =====================================================================
   BLOQUE 13 — Rosario, la portera (una persona, sin nada sobrenatural):
   modelo, animación e IA por sonido.
   ===================================================================== */
const PORTERA_ROAMS = false;   // false: solo aparece en escenas preparadas
const S = {
  g: null, parts: {}, state: 'dormant', pos: new V3(0, -60, 0), yaw: 0, path: [], cur: -1, t: 0, stepAcc: 0, stepN: 0,
  lastSeen: new V3(), lostT: 0, searchT: 0, seeAcc: 0, voice: null, cooldown: 0, sinceNear: 0, keysT: 6, pauseT: 0,
  windup: 0, replanT: 0, moving: 0, sawHide: false, losT: 9, lookT: 0, headTw: 0, killT: 0, mode: 'walk', investigateP: null,
};
function buildPortera() {
  const g = new THREE.Group();
  const cyl = (rt, rb, h, seg, mat) => { const geo = new THREE.CylinderGeometry(rt, rb, h, seg, 2, false); geo.translate(0, h / 2, 0); return new THREE.Mesh(geo, mat); };
  const root = new THREE.Group(); g.add(root);              // se inclina al perseguir
  const skirt = cyl(0.2, 0.36, 1.12, 7, M.bata); skirt.position.y = 0.06; root.add(skirt);
  const torso = cyl(0.15, 0.21, 0.6, 6, M.bata); torso.position.y = 1.16; root.add(torso);
  const apron = boxMesh(M.apron, -0.16, 0.16, 0.0, 1.0, 0.0, 0.02, { fit: [0, 0, 1, 1] }); apron.position.set(0, 0.32, 0.27); apron.rotation.x = -0.13; root.add(apron);
  const shoulders = boxMesh(M.bata, -0.26, 0.26, -0.06, 0.05, -0.1, 0.1); shoulders.position.y = 1.74; root.add(shoulders);
  const neck = cyl(0.04, 0.055, 0.32, 5, M.skin); neck.position.y = 1.74; root.add(neck);
  const headP = new THREE.Group(); headP.position.set(0, 2.03, 0.02); root.add(headP);
  const head = boxMesh(M.skin, -0.1, 0.1, 0, 0.27, -0.11, 0.1); headP.add(head);
  const faceM = boxMesh(M.face, -0.098, 0.098, 0.0, 0.25, 0.1, 0.106, { faces: '+z', fit: [0, 0, 1, 1] }); headP.add(faceM);
  const hair = boxMesh(M.hair, -0.118, 0.118, 0.13, 0.31, -0.13, 0.06); headP.add(hair);
  const bun = boxMesh(M.hair, -0.07, 0.07, 0.2, 0.33, -0.2, -0.08); headP.add(bun);
  for (const sx of [-1, 1]) { const strand = boxMesh(M.hair, sx * 0.118 - 0.022, sx * 0.118 + 0.022, -0.22, 0.2, -0.06, 0.09); headP.add(strand); }
  const strandF = boxMesh(M.hair, -0.085, -0.01, -0.12, 0.27, 0.1, 0.125); headP.add(strandF);   // mechón que tapa medio rostro
  const eyes = [];
  for (const sx of [-0.042, 0.048]) { const e = boxMesh(M.eye, -0.007, 0.007, -0.006, 0.006, 0, 0.004); e.position.set(sx, 0.152, 0.108); headP.add(e); eyes.push(e); }
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.26, 1.71, 0); root.add(sh);
    sh.add(boxMesh(M.bata, -0.04, 0.04, -0.52, 0.02, -0.045, 0.045));
    const el = new THREE.Group(); el.position.y = -0.52; sh.add(el);
    el.add(boxMesh(M.skin, -0.028, 0.028, -0.5, 0, -0.03, 0.03));
    const hand = new THREE.Group(); hand.position.y = -0.5; el.add(hand);
    hand.add(boxMesh(M.skin, -0.035, 0.035, -0.1, 0, -0.018, 0.022));
    for (let i = 0; i < 4; i++) hand.add(boxMesh(M.skin, -0.033 + i * 0.019, -0.022 + i * 0.019, -0.24, -0.09, -0.01, 0.012));
    arms.push({ sh, el, hand });
  }
  arms[1].hand.add(boxMesh(M.keys, -0.03, 0.03, -0.32, -0.2, 0.0, 0.03));   // manojo de llaves
  for (const sx of [-1, 1]) root.add(boxMesh(M.dark, sx * 0.09 - 0.05, sx * 0.09 + 0.05, 0, 0.08, -0.06, 0.12));
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  g.position.copy(S.pos); g.visible = false;
  scene.add(g);
  S.g = g; S.parts = { root, headP, arms, faceM, eyes, skirt, strandF };
  M.faceOpen = ps1Mat(T.faceOpen, { emissive: 0x2a2a2a });
  // modelo 3D animado de Higgsfield, si está disponible: sustituye al de piezas
  if (MODELS.portera) {
    const gl = MODELS.portera, model = convertModel(gl.scene, true, THREE.DoubleSide);
    // el tamaño real de un modelo con esqueleto lo dan los huesos, no la malla en reposo
    const holder = new THREE.Group(); holder.add(model); holder.updateMatrixWorld(true);
    let sk = null; model.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o; });
    const bb = new THREE.Box3();
    if (sk) sk.skeleton.bones.forEach(b => bb.expandByPoint(b.getWorldPosition(new V3()))); else bb.setFromObject(model);
    const sz = bb.getSize(new V3()), ctr = bb.getCenter(new V3());
    const k = 1.70 / Math.max(sz.y * (sk ? 1.04 : 1), 1e-3);
    model.position.set(-ctr.x, -bb.min.y + (sk ? 0.02 : 0), -ctr.z); holder.scale.setScalar(k);
    const lean = new THREE.Group(); lean.add(holder); g.add(lean);
    root.visible = false;
    S.model = lean; S.headH = 1.70 * 0.92;
    const clipN = n => (gl.animations || []).find(a => a.name === n);
    if (clipN('walk') && clipN('idle')) {
      // Mixamo: andar y respirar de pie, mezclados según la velocidad (brazos libres, paso natural)
      S.mixer = new THREE.AnimationMixer(model);
      S.walk = S.mixer.clipAction(clipN('walk')); S.idle = S.mixer.clipAction(clipN('idle'));
      S.walk.play(); S.idle.play(); S.walk.setEffectiveWeight(0); S.idle.setEffectiveWeight(1); S.wW = 0;
      S.mixer.update(0);
      // el esqueleto de Mixamo reposa en otro eje: medir la altura ya en la pose de pie
      holder.scale.setScalar(1); model.position.set(0, 0, 0); g.updateMatrixWorld(true);
      const bb2 = new THREE.Box3(), gp = g.getWorldPosition(new V3());
      sk.skeleton.bones.forEach(b => bb2.expandByPoint(b.getWorldPosition(new V3()).sub(gp)));
      const s2 = bb2.getSize(new V3()), c2 = bb2.getCenter(new V3()), k2 = 1.70 / Math.max(s2.y, 1e-3);
      model.position.set(-c2.x, -bb2.min.y, -c2.z); holder.scale.setScalar(k2);
      S.armRest = null;
      const alias = { Head: 'Head', neck: 'Neck', Spine02: 'Spine2', Spine01: 'Spine1', LeftArm: 'LeftArm', RightArm: 'RightArm' };
      S.bones = {}; model.traverse(o => { if (o.isBone) for (const k in alias) if (o.name === alias[k]) S.bones[k] = o; });
      S.lurch = 1; S.lurchT = 0; S.twT = 1; S.tw = 0; S.twK = 0;
    } else if (gl.animations && gl.animations.length) {
      S.mixer = new THREE.AnimationMixer(model);
      S.walk = S.mixer.clipAction(gl.animations[0]); S.walk.play();
      // pose de reposo: el instante del paso en que los pies están más juntos
      let lf = null, rf = null; model.traverse(o => { if (o.isBone && o.name === 'LeftFoot') lf = o; if (o.isBone && o.name === 'RightFoot') rf = o; });
      S.idleT = 0;
      if (lf && rf) {
        const dur = gl.animations[0].duration; let best = 1e9;
        for (let i = 0; i < 48; i++) {
          const tt = i / 48 * dur; S.walk.time = tt; S.mixer.update(0); holder.updateMatrixWorld(true);
          const a = lf.getWorldPosition(new V3()), b = rf.getWorldPosition(new V3()), d = Math.hypot(a.x - b.x, a.z - b.z);
          if (d < best) { best = d; S.idleT = tt; }
        }
        S.walk.time = S.idleT; S.mixer.update(0);
      }
      // brazos en reposo (para que cuelguen al andar en vez de balancearse)
      S.armRest = {}; model.traverse(o => { if (o.isBone && ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'].includes(o.name)) S.armRest[o.name] = { b: o, q: o.quaternion.clone() }; });
      S.bones = {}; model.traverse(o => { if (o.isBone && ['Head', 'neck', 'Spine02', 'Spine01', 'LeftArm', 'RightArm'].includes(o.name)) S.bones[o.name] = o; });
      S.lurch = 1; S.lurchT = 0; S.twT = 1; S.tw = 0; S.twK = 0;
    }
  }
}

function porteraActivate() {
  if (!S.voice) S.voice = makeVoice();
  S.g.visible = true;
}
function setPorteraPos(p) { S.pos.copy(p); S.g.position.copy(p); S.cur = nearestNode(p, false).id; S.path = []; }
function teleportFar(minFloors = 2) {
  const pf = Math.round(P.pos.y / H);
  const c = NODES.filter(n => Math.abs(n.floor - pf) >= minFloors && n.tag !== 'room' && n.tag !== 'roof' && nodeOK(n) && n.floor >= 0);
  const n = c.length ? pick(c) : pick(NODES.filter(n => n.floor >= 0 && n.floor <= TOP));
  setPorteraPos(n.p);
}

/* ---------------- animación ---------------- */
const HUNCH = 0;
function animPortera(dt) {
  const { root, headP, arms } = S.parts;
  const sp = S.moving;
  S.t += dt * (0.6 + sp * 1.6);
  const ph = S.t * Math.PI;
  const kill = S.state === 'kill';
  const chase = S.state === 'chase' || S.state === 'rush';
  root.rotation.x = lerp(root.rotation.x, kill ? -0.05 : chase ? 0.28 : 0.06, dt * 4);
  root.position.y = Math.abs(Math.sin(ph)) * 0.035 * Math.min(1, sp);
  root.rotation.z = Math.sin(ph) * 0.05 * Math.min(1, sp) + Math.sin(S.t * 0.37) * 0.03;
  headP.rotation.z = lerp(headP.rotation.z, 0, dt * 5);
  headP.rotation.x = lerp(headP.rotation.x, kill ? 0 : chase ? -0.35 : 0.12, dt * 4);
  if (S.state === 'search') headP.rotation.y = Math.sin(S.t * 0.9) * 0.9; else headP.rotation.y = lerp(headP.rotation.y, 0, dt * 3);
  // brazos: largos, colgando; al perseguir, extendidos hacia delante
  for (let i = 0; i < 2; i++) {
    const a = arms[i], s = i ? 1 : -1;
    const swing = Math.sin(ph + i * Math.PI) * 0.3 * Math.min(1, sp);
    a.sh.rotation.x = lerp(a.sh.rotation.x, kill ? -1.5 : chase ? -1.25 + swing * 0.3 : swing, dt * 6);
    a.sh.rotation.z = lerp(a.sh.rotation.z, s * (kill ? 0.75 : chase ? 0.18 : 0.06), dt * 4);
    a.el.rotation.x = lerp(a.el.rotation.x, chase ? -0.25 : -0.12 + Math.sin(S.t * 1.3 + i) * 0.05, dt * 5);
    a.hand.rotation.x = Math.sin(S.t * 7 + i * 2) * (chase ? 0.25 : 0.06);
  }
  S.g.position.copy(S.pos);
  S.g.rotation.y = S.yaw;
  if (S.model) {
    // sin balanceo lateral añadido: el paso ya lo da la animación
    S.model.rotation.x = lerp(S.model.rotation.x, chase ? 0.06 : 0, Math.min(1, dt * 4));
    S.model.rotation.z = 0;
    if (S.mixer) {
      if (S.idle) {
        // mezcla andar / de pie; el paso va al ritmo real del desplazamiento
        S.wW += ((sp > 0.05 ? 1 : 0) - S.wW) * Math.min(1, dt * 7);
        S.walk.setEffectiveWeight(S.wW); S.idle.setEffectiveWeight(1 - S.wW);
        S.walk.timeScale = sp > 0.05 ? clamp(sp / 1.2, 0.55, 1.7) : 1;
        S.mixer.update(kill ? 0 : dt);
        // brazos un poco más pegados al cuerpo (el rig los deja algo abiertos)
        if (!kill && S.bones.LeftArm && S.bones.RightArm) {
          const fw = new V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), q = new THREE.Quaternion(), pw = new THREE.Quaternion();
          for (const [b, a] of [[S.bones.LeftArm, -0.2], [S.bones.RightArm, 0.2]]) {
            b.parent.getWorldQuaternion(pw); const bw = pw.clone().multiply(b.quaternion);
            bw.premultiply(q.setFromAxisAngle(fw, a)); b.quaternion.copy(pw.invert().multiply(bw));
          }
        }
      }
      else if (sp > 0.05) {
        // paso normal de señora mayor; persiguiendo, más rápido
        S.mixer.update(dt * Math.min(1.6, (sp / 1.15) * (chase ? 1 : 0.85)));
      }
      else if (!kill) { S.walk.time += (S.idleT - S.walk.time) * Math.min(1, dt * 6); S.mixer.update(1e-6); }   // de pie, pies juntos
      else S.mixer.update(0);
      // brazos colgando, casi sin balanceo; postura normal (es una persona, no un fantasma)
      if (S.armRest && !kill) for (const k in S.armRest) { const a = S.armRest[k]; a.b.quaternion.slerp(a.q, 0.7); }
    }
  }
}

/* ---------------- percepción ---------------- */
function porteraEye() { return new V3(S.pos.x, S.pos.y + 1.58, S.pos.z); }
function hasLos() { return !segBlocked(porteraEye(), camera.position); }
function seeRate() {
  if (P.hidden) return 0;
  const e = porteraEye(), pe = camera.position;
  const d = e.distanceTo(pe); if (d > 20) return 0;
  if (Math.abs(pe.y - e.y) > 2.8) return 0;
  const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), dx = pe.x - e.x, dz = pe.z - e.z, hd = Math.hypot(dx, dz) || 1;
  const dot = (dx * fx + dz * fz) / hd;
  if (dot < 0.2 && d > 2.2) return 0;
  if (segBlocked(e, pe)) return 0;
  const lit = P.flOn ? 1 : stairLightsOn() ? 0.75 : 0.22;
  if (!P.flOn && !stairLightsOn() && d > 6.5) return 0;
  return lit * (P.crouch ? 0.55 : 1) * clamp(1.25 - d / 16, 0.15, 1.25) * (dot > 0.75 ? 1.4 : 0.75);
}
// ¿le está apuntando con la linterna a la cara?
function beamOnHer() {
  if (!P.flOn) return false;
  const chest = new V3(S.pos.x, S.pos.y + 1.3, S.pos.z), pe = camera.position;
  const d = chest.distanceTo(pe); if (d > 11) return false;
  const fwd = new V3(0, 0, -1).applyQuaternion(camera.quaternion);
  const to = chest.clone().sub(pe).normalize();
  if (fwd.dot(to) < 0.975) return false;
  return !segBlocked(chest, pe);
}

/* ---------------- movimiento ---------------- */
function planTo(target) {
  const tn = typeof target === 'number' ? NODES[target] : nearestNode(target, false);
  if (!tn) return;
  let fresh = false;
  if (S.cur < 0) { S.cur = nearestNode(S.pos, false).id; fresh = true; }
  const p = findPath(S.cur, tn.id);
  if (!p && findPath(S.cur, tn.id, true)) { S.path = []; S.finalP = null; return; }   // detrás de una puerta que todavía no puede abrir
  S.path = p || [];
  if (fresh && S.pos.distanceTo(NODES[S.cur].p) > 0.3) S.path.unshift(S.cur);
  S.finalP = typeof target === 'number' ? null : target.clone();
}
function followPath(dt, speed) {
  if (S.pauseT > 0) { S.pauseT -= dt; S.moving = 0; return false; }
  let tgt = null, nextId = -1;
  if (S.path.length) { nextId = S.path[0]; tgt = NODES[nextId].p; }
  else if (S.finalP) tgt = S.finalP;
  if (!tgt) { S.moving = 0; return true; }
  // abrir puertas en el camino
  if (nextId >= 0 && S.cur >= 0) {
    const door = edgeDoor(S.cur, nextId);
    if (door && !door.open) { door.locked = false; door.setOpen(true); S.pauseT = 0.7; return false; }
  }
  const dv = tgt.clone().sub(S.pos), dist = dv.length();
  const step = speed * dt;
  if (dist <= step + 0.02) {
    S.pos.copy(tgt);
    if (nextId >= 0) { S.cur = nextId; S.path.shift(); } else S.finalP = null;
    S.moving = speed;
    return !S.path.length && !S.finalP;
  }
  dv.multiplyScalar(step / dist); S.pos.add(dv);
  const yawT = Math.atan2(dv.x, dv.z);
  if (Math.hypot(dv.x, dv.z) > 1e-4) S.yaw = angLerp(S.yaw, yawT, dt * 6);
  S.moving = speed; S.stepAcc += step;
  return false;
}
function directMove(dt, speed, target) {
  const dx = target.x - S.pos.x, dz = target.z - S.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.01) return;
  const k = Math.min(speed * dt, d) / d;
  const np = new V3(S.pos.x + dx * k, S.pos.y, S.pos.z + dz * k);
  pushOut(np, 0.28, S.pos.y + 0.4, S.pos.y + 1.75);
  const g = groundAt(np.x, np.z, S.pos.y + 0.3);
  if (g.y > -1e8 && Math.abs(g.y - S.pos.y) < 0.8) np.y = g.y;
  const moved = np.distanceTo(S.pos);
  S.pos.copy(np); S.stepAcc += moved; S.moving = speed;
  S.yaw = angLerp(S.yaw, Math.atan2(dx, dz), dt * 8);
  S.cur = -1;
}
function angLerp(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, t); }

/* ---------------- decisiones ---------------- */
function nodeOK(n) { return !(n.zoneDoor && n.zoneDoor.locked) && (n.tag !== 'roof' || ST.phase >= 3); }
function chooseTarget() {
  const pf = Math.round(P.pos.y / H);
  let c;
  if (S.cooldown > 0) c = NODES.filter(n => Math.abs(n.floor - pf) >= 2);
  else if (S.sinceNear > 35 && Math.random() < 0.75) c = NODES.filter(n => Math.abs(n.floor - pf) <= 1 && (n.tag !== 'room' || Math.random() < 0.4));
  else c = NODES.filter(n => n.tag !== 'room' || Math.random() < 0.25);
  c = c.filter(nodeOK); if (!c.length) c = NODES.filter(nodeOK);
  planTo(pick(c).id);
}
function hear(pos, radius) {
  if (!['patrol', 'search', 'investigate'].includes(S.state)) return;
  const dy = Math.abs(pos.y - S.pos.y);
  const inStair = pos.x > 3.6 && S.pos.x > 3.6;
  const d = Math.hypot(pos.x - S.pos.x, pos.z - S.pos.z) + dy * (inStair ? 0.8 : 1.6);
  if (d > radius) return;
  S.state = 'investigate'; S.investigateP = pos.clone();
  planTo(pos.clone());
  S.voice && S.voice.setMode('near');
}
function startChase() {
  S.state = 'chase'; S.windup = 0.75; S.lostT = 0; S.pauseT = 0; S.seeAcc = 0; S.lastSeen.copy(P.pos);
  SFX.sting(1.0); S.voice && S.voice.setMode('chase');
  GAME.onChaseStart();
}
function porteraUpdate(dt) {
  if (S.state === 'dormant') return;
  S.cooldown = Math.max(0, S.cooldown - dt);
  const dPlayer = S.pos.distanceTo(P.pos);
  if (dPlayer < 9) S.sinceNear = 0; else S.sinceNear += dt;
  if (S.state === 'stare') {
    S.moving = 0; S.yaw = angLerp(S.yaw, Math.atan2(P.pos.x - S.pos.x, P.pos.z - S.pos.z), dt * 2);
    animPortera(dt); voiceUpdate(dt); return;
  }
  if (S.state === 'kill') { S.moving = 0; animPortera(dt); voiceUpdate(dt); return; }
  if (S.state === 'rush') { animPortera(dt); return; }
  if (S.state === 'mirror' || S.state === 'edge') { S.moving = 0; animPortera(dt); voiceUpdate(dt); return; }
  if (S.state === 'cameo') { voiceUpdate(dt); return; }
  if (S.state === 'scene') { S.moving = 0; animPortera(dt); return; }

  // ---- percepción ----
  if (S.state !== 'chase') {
    const r = seeRate();
    if (r > 0) S.seeAcc += r * dt * 1.5; else S.seeAcc = Math.max(0, S.seeAcc - dt * 0.4);
    if (S.seeAcc >= 1 || beamOnHer()) startChase();
  }
  // ---- comportamiento ----
  if (S.state === 'patrol' && !PORTERA_ROAMS) {
    // ya no ronda: se aleja y, en cuanto no la ves, desaparece hasta el próximo momento preparado
    if (!ST.visit && (!hasLos() || S.pos.distanceTo(P.pos) > 22)) { S.state = 'dormant'; S.g.visible = false; S.path = []; S.voice && S.voice.setMode('off'); return; }
    // se marcha por la escalera tarareando; al llegar al rellano, desaparece
    const fl = Math.round(S.pos.y / H), FN = WORLD.floorNodes && WORLD.floorNodes[fl];
    if (!S.leaving && FN && FN.La && S.pos.y > -0.5 && S.pos.y < (TOP + 0.5) * H) { S.leaving = true; const dn = fl > 0 && WORLD.floorNodes[fl - 1].B1; planTo(ST.visit ? FN.c[-1.5].id : (dn || FN.Lb || FN.La).id); }
    if (S.leaving) {
      if (followPath(dt, 1.12)) { S.leaving = false; S.state = 'dormant'; S.g.visible = false; S.path = []; S.voice && S.voice.setMode('off'); return; }
      S.voice && S.voice.setMode('hum');
      animPortera(dt); voiceUpdate(dt); return;
    }
  }
  if (S.state !== 'patrol') S.leaving = false;
  if (S.state === 'patrol') {
    if (!S.path.length && !S.finalP) {
      if (S.pauseT <= 0 && Math.random() < 0.35) { S.pauseT = rnd(1.5, 4); }    // se para a "contar" puertas
      chooseTarget();
    }
    followPath(dt, 1.12);
    S.voice && S.voice.setMode('hum');
  } else if (S.state === 'investigate') {
    if (followPath(dt, 2.05)) { S.state = 'search'; S.searchT = rnd(4, 7); }
  } else if (S.state === 'search') {
    S.moving = 0; S.searchT -= dt; S.yaw += Math.sin(S.t * 0.8) * dt * 0.8;
    if (S.searchT <= 0) { S.state = 'patrol'; S.path = []; S.finalP = null; }
  } else if (S.state === 'chase') {
    if (S.windup > 0) { S.windup -= dt; S.moving = 0; S.yaw = angLerp(S.yaw, Math.atan2(P.pos.x - S.pos.x, P.pos.z - S.pos.z), dt * 10); }
    else {
      if (S.knowT > 0) { S.knowT -= dt; if (!P.hidden) { S.lastSeen.copy(P.pos); S.lostT = 0; } }
      const los = !P.hidden && hasLos();
      if (los) { S.lastSeen.copy(P.pos); S.lostT = 0; S.losT = 0; } else { S.lostT += dt; S.losT += dt; }
      const dy = Math.abs(P.pos.y - S.pos.y);
      if (P.hidden && P.hiddenSeen) {           // la vio meterse en el armario
        const hp = P.hidden.outP;
        if (Math.hypot(hp.x - S.pos.x, hp.z - S.pos.z) < 1.1) { GAME.kill('armario'); return; }
        if (Math.abs(hp.y - S.pos.y) < 1) directMove(dt, 3.0, hp); else { S.replanT -= dt; if (S.replanT <= 0) { planTo(hp.clone()); S.replanT = 0.6; } followPath(dt, 3.0); }
      } else if (los && dy < 1.1) {
        directMove(dt, 3.35 * (ST.escape ? 1.12 : 1), P.pos);
      } else {
        S.replanT -= dt; if (S.replanT <= 0) { planTo(S.lastSeen.clone()); S.replanT = 0.5; }
        if (followPath(dt, 3.1 * (ST.escape ? 1.12 : 1)) && !los) S.lostT += dt;
      }
      if (!P.hidden && dy < 1.2 && Math.hypot(P.pos.x - S.pos.x, P.pos.z - S.pos.z) < 0.85) { GAME.kill('chase'); return; }
      if (S.lostT > 5.5) { S.state = 'search'; S.searchT = rnd(4, 6); S.voice && S.voice.setMode('near'); S.cooldown = 12; GAME.onChaseLost(); }
    }
  }
  // ---- pasos y llaves ----
  const stride = S.state === 'chase' ? 0.95 : 0.78;
  if (S.stepAcc > stride) {
    S.stepAcc = 0; S.stepN++;
    const fp = S.pos.clone().add(new V3(0, 0.1, 0));
    const onStairs = groundAt(S.pos.x, S.pos.z, S.pos.y + 0.2).surf === 'stairs';
    const sv = (typeof ST !== 'undefined' && ST.pizzaLeft) ? 1.35 : 1;
    if (S.state === 'chase') { SFX.step(fp, 'stone', 1.5 * sv, true, 0.85); if (S.stepN % 2) SFX.thump(fp, 0.5 * sv, 60); }
    else { SFX.step(fp, onStairs ? 'stairs' : 'stone', 1.05 * sv, false, 0.82); if (S.stepN % 2) SFX.shuffle(fp, 0.7 * sv); }
  }
  S.keysT -= dt; if (S.keysT < 0) { S.keysT = rnd(5, 12); SFX.keys(porteraEye().add(new V3(0, -1.0, 0)), S.state === 'chase' ? 0.9 : 0.6); }
  animPortera(dt); voiceUpdate(dt);
}
function voiceUpdate(dt) {
  if (!S.voice) return;
  S.voice.setPos(porteraEye());
  if (S.state === 'stare' || S.state === 'dormant' || S.state === 'rush' || S.state === 'mirror' || S.state === 'cameo' || S.state === 'scene') S.voice.setMode('off');
  else if (S.state === 'edge') S.voice.setMode('hum');
  else if (S.voice.lisa && S.voice.mode === 'off' && S.state !== 'kill') S.voice.setMode(S.state === 'chase' ? 'chase' : (S.state === 'investigate' || S.state === 'search') ? 'near' : 'hum');
  S.voice.update(dt);
}
