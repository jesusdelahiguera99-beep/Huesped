/* =====================================================================
   BLOQUE 13 — audio sintetizado (Web Audio). Todo se genera en vivo.
   ===================================================================== */
const SND = {
  ctx: null, master: null, dry: null, wet: null, rev: null, vol: 0.9, started: false,
  bufs: {}, loops: {}, listenerY: 0,
};
function audioInit() {
  if (SND.ctx) { if (SND.ctx.state === 'suspended') SND.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = SND.ctx = new AC();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.25;
  SND.master = ctx.createGain(); SND.master.gain.value = SND.vol;
  SND.master.connect(comp); comp.connect(ctx.destination);
  SND.dry = ctx.createGain(); SND.dry.connect(SND.master);
  SND.rev = ctx.createConvolver(); SND.rev.buffer = makeIR(2.6, 2.4);
  SND.wet = ctx.createGain(); SND.wet.gain.value = 0.55; SND.rev.connect(SND.wet); SND.wet.connect(SND.master);
  // bus del susto: no pasa por el máster (que se apaga durante el susto)
  const fxc = ctx.createDynamicsCompressor(); fxc.threshold.value = -6; fxc.knee.value = 4; fxc.ratio.value = 12; fxc.attack.value = 0.002; fxc.release.value = 0.2;
  SND.fx = ctx.createGain(); SND.fx.gain.value = SND.vol; SND.fx.connect(fxc); fxc.connect(ctx.destination);
  SND.bufs.white = noiseBuf(2, 'white'); SND.bufs.brown = noiseBuf(4, 'brown'); SND.bufs.pink = noiseBuf(3, 'pink'); SND.bufs.crush = crushBuf(2);
  SND.steps = makeStepBank();
  loadStepRecordings();
  SND.started = true;
}
function setVolume(v) { SND.vol = v; if (SND.master && !SND.ducked) SND.master.gain.setTargetAtTime(v, SND.ctx.currentTime, 0.05); if (SND.fx) SND.fx.gain.setTargetAtTime(v, SND.ctx.currentTime, 0.05); }
// apagar / devolver todo el sonido del mundo (el bus del susto sigue sonando)
function duckWorld(on, tc = 0.01) { if (!SND.ctx) return; SND.ducked = on; SND.master.gain.cancelScheduledValues(now()); SND.master.gain.setTargetAtTime(on ? 0.0001 : SND.vol, now(), tc); }
// ruido digital "machacado": muestras que se repiten a saltos (suena a señal rota)
function crushBuf(sec) {
  const ctx = SND.ctx, len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  let v = 0, hold = 0;
  for (let i = 0; i < len; i++) { if (hold-- <= 0) { hold = Math.floor(8 + Math.random() * Math.random() * 160); v = Math.round((Math.random() * 2 - 1) * 4) / 4; } d[i] = v; }
  return b;
}
function hardClip(k) { const c = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1024 - 1; c[i] = Math.max(-1, Math.min(1, x * k)) * 0.9; } const w = SND.ctx.createWaveShaper(); w.curve = c; w.oversample = '2x'; return w; }
function makeIR(sec, decay) {
  const ctx = SND.ctx, len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (i < 300 ? i / 300 : 1); }
    // primeras reflexiones de escalera
    for (let k = 1; k < 7; k++) { const at = Math.floor(ctx.sampleRate * (0.011 * k + Math.random() * 0.006)); if (at < len) d[at] += (Math.random() > .5 ? 1 : -1) * 0.5 / k; }
  }
  return b;
}
function noiseBuf(sec, type) {
  const ctx = SND.ctx, len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0, b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    else if (type === 'pink') { b0 = 0.99765 * b0 + w * 0.099; b1 = 0.963 * b1 + w * 0.2965; b2 = 0.57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    else d[i] = w;
  }
  return b;
}
const now = () => SND.ctx ? SND.ctx.currentTime : 0;
function nsrc(type = 'white', loop = false) {
  const s = SND.ctx.createBufferSource(); s.buffer = SND.bufs[type]; s.loop = loop;
  if (!loop) s.loopStart = 0;
  return s;
}
function gainNode(v = 1) { const g = SND.ctx.createGain(); g.gain.value = v; return g; }
function filt(type, f, q = 1) { const b = SND.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
function envAD(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

// Salida espacial: panner HRTF + filtro de oclusión por distancia de plantas.
function spatial(pos, { vol = 1, rev = 0.35, ref = 1.4, roll = 1.25 } = {}) {
  const ctx = SND.ctx;
  const p = ctx.createPanner();
  p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = 60;
  setPannerPos(p, pos);
  const occ = filt('lowpass', occlusionFreq(pos), 0.6);
  const g = gainNode(vol);
  g.connect(occ); occ.connect(p); p.connect(SND.dry);
  const rs = gainNode(rev); occ.connect(rs); rs.connect(SND.rev);
  return { input: g, panner: p, occ, gain: g, revSend: rs };
}
function setPannerPos(p, pos) {
  if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; }
  else p.setPosition(pos.x, pos.y, pos.z);
}
function occlusionFreq(pos) {
  const dy = Math.abs(pos.y - SND.listenerY);
  if (dy < 1.6) return 18000;
  return clamp(2600 / (dy / 2), 350, 2600);
}
function flat(vol = 1, rev = 0) {
  const g = gainNode(vol); g.connect(SND.dry);
  if (rev) { const r = gainNode(rev); g.connect(r); r.connect(SND.rev); }
  return { input: g, gain: g };
}
function updateListener(cam) {
  if (!SND.ctx) return;
  const L = SND.ctx.listener, p = cam.getWorldPosition(new V3()), f = new V3(0, 0, -1).applyQuaternion(cam.quaternion), u = new V3(0, 1, 0).applyQuaternion(cam.quaternion);
  SND.listenerY = p.y;
  if (L.positionX) {
    L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z;
    L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z;
  } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
}

/* --------- pasos grabados (se decodifican al iniciar el audio) --------- */
function loadStepRecordings() {
  if (typeof STEP_DATA === 'undefined' || SND.rec) return;
  SND.rec = {}; SND.lastRec = {}; for (const k of Object.keys(STEP_DATA)) SND.rec[k] = [];
  for (const k of Object.keys(STEP_DATA)) STEP_DATA[k].forEach((b64) => {
    const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const p = SND.ctx.decodeAudioData(u.buffer, (b) => SND.rec[k].push(b), () => { });
    if (p && p.catch) p.catch(() => { });
  });
}
/* --------- pasos: muestras sintetizadas (reserva) (tacón + punta + roce) --------- */
function biquadArr(x, type, f, q, sr) {
  const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2;
  if (type === 'lp') { b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2; }
  else if (type === 'hp') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2; }
  else { b0 = al; b1 = 0; b2 = -al; }
  const a0 = 1 + al, a1 = -2 * cs, a2 = 1 - al;
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
const STEP_SURF = {
  stone: { hi: [2100, 0.9], low: 170, toe: [3600, 1.3], toeAt: [0.07, 0.1], grit: 5200, body: 0.8, res: 0 },
  stairs: { hi: [1600, 0.8], low: 150, toe: [3000, 1.1], toeAt: [0.05, 0.075], grit: 4600, body: 1.15, res: 0 },
  wood: { hi: [850, 1.1], low: 210, toe: [1600, 1.3], toeAt: [0.075, 0.11], grit: 2800, body: 1.0, res: 1 },
};
function makeStep(surf, run) {
  const ctx = SND.ctx, sr = ctx.sampleRate, len = Math.floor(sr * 0.3), out = new Float32Array(len), R = Math.random, P = STEP_SURF[surf];
  const add = (sig, at, g) => { const o = Math.floor(at * sr); for (let i = 0; i < sig.length && i + o < len; i++) out[i + o] += sig[i] * g; };
  const burst = (dur, decay) => { const n = Math.floor(sr * dur), a = new Float32Array(n), atk = sr * 0.0012; for (let i = 0; i < n; i++) a[i] = (R() * 2 - 1) * Math.exp(-i / sr / decay) * (i < atk ? i / atk : 1); return a; };
  // tacón: chasquido seco + golpe sordo del cuerpo
  add(biquadArr(burst(0.05, 0.007), 'bp', P.hi[0] * (0.85 + R() * 0.3), P.hi[1], sr), 0, 1.0);
  add(biquadArr(biquadArr(burst(0.1, 0.018), 'lp', P.low, 0.8, sr), 'lp', P.low, 0.8, sr), 0, 2.6 * P.body);
  if (P.res) { const n = Math.floor(sr * 0.14), a = new Float32Array(n), f = 190 + R() * 90; for (let i = 0; i < n; i++) { const tt = i / sr; a[i] = Math.sin(2 * Math.PI * f * tt) * Math.exp(-tt / 0.035); } add(a, 0, 0.35); }
  // punta del pie
  const toeAt = run ? 0.028 + R() * 0.018 : P.toeAt[0] + R() * (P.toeAt[1] - P.toeAt[0]);
  add(biquadArr(burst(0.035, 0.005), 'bp', P.toe[0] * (0.85 + R() * 0.3), P.toe[1], sr), toeAt, 0.45 + R() * 0.25);
  add(biquadArr(burst(0.06, 0.012), 'lp', P.low * 1.3, 0.8, sr), toeAt, 1.0 * P.body);
  // roce de la suela (arena, polvo)
  const sn = Math.floor(sr * (run ? 0.09 : 0.055)), sc = new Float32Array(sn);
  for (let i = 0; i < sn; i++) sc[i] = (R() * 2 - 1) * Math.sin(Math.PI * i / sn) * (0.6 + 0.4 * R());
  add(biquadArr(sc, 'hp', P.grit, 0.7, sr), run ? 0.004 : 0.012, run ? 0.32 : 0.16);
  let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(out[i]));
  const b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = out[i] / (pk || 1) * 0.9 * (i > len - 400 ? (len - i) / 400 : 1);
  return b;
}
function makeStepBank() {
  const bank = {};
  for (const surf of Object.keys(STEP_SURF)) for (const run of [false, true]) { const k = surf + (run ? 'R' : 'W'); bank[k] = []; for (let i = 0; i < 6; i++) bank[k].push(makeStep(surf, run)); }
  return bank;
}

/* --------- efectos cortos --------- */
// reproduce un sonido grabado (puertas, armario); si aún no está cargado no suena nada
function playRec(name, pos, vol = 0.8, rate = 1) {
  if (!SND.ctx || !SND.rec || !SND.rec[name] || !SND.rec[name].length) return;
  const out = pos ? spatial(pos, { vol, rev: 0.3 }) : flat(vol, 0.15);
  const src = SND.ctx.createBufferSource(); src.buffer = SND.rec[name][0];
  src.playbackRate.value = rate * (0.96 + Math.random() * 0.08); src.connect(out.input); src.start(now());
}
const SFX = {
  step(pos, surf, vol, run = false, rate = 1) {
    if (!SND.ctx) return; const t = now();
    const recKey = surf === 'wood' ? 'wood' : 'stone';
    const rec = SND.rec && SND.rec[recKey];
    let buf, r = rate;
    if (rec && rec.length) {
      let i = Math.floor(Math.random() * rec.length); if (i === SND.lastRec[recKey]) i = (i + 1) % rec.length; SND.lastRec[recKey] = i;
      buf = rec[i];
      r *= (surf === 'stairs' ? 1.03 : 1) * (run ? 1.06 : 1) * (pos ? 1 : 1.1) * (0.95 + Math.random() * 0.1);
    } else {
      if (!SND.steps) SND.steps = makeStepBank();
      const bank = SND.steps[(SND.steps[surf + 'W'] ? surf : 'stone') + (run ? 'R' : 'W')];
      buf = bank[Math.floor(Math.random() * bank.length)]; r *= 0.94 + Math.random() * 0.12;
    }
    const out = pos ? spatial(pos, { vol, rev: surf === 'stairs' ? 0.3 : 0.2 }) : flat(vol, surf === 'stairs' ? 0.14 : 0.08);
    const src = SND.ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = r;
    let node = src;
    if (!pos) { const hp = filt('highpass', 230, 0.7); node.connect(hp); node = hp; }     // pasos propios más ligeros
    if (vol < 0.15) { const lp = filt('lowpass', 2600, 0.7); node.connect(lp); node = lp; }
    node.connect(out.input);
    src.start(t);
  },
  creak(pos, vol = 0.8, dur = 0.9) {
    if (!SND.ctx) return; const t = now(); const out = spatial(pos, { vol, rev: 0.4 });
    const o = SND.ctx.createOscillator(); o.type = 'sawtooth';
    const base = 160 + Math.random() * 90;
    o.frequency.setValueAtTime(base, t);
    for (let k = 1; k <= 10; k++) o.frequency.linearRampToValueAtTime(base * (0.75 + Math.random() * 0.7), t + dur * k / 10);
    const bp = filt('bandpass', 950, 9); const g = gainNode(0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.7, t + 0.08); g.gain.setValueAtTime(0.7, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // micro cortes (fricción)
    const am = SND.ctx.createOscillator(); am.frequency.value = 23 + Math.random() * 15; const amg = gainNode(0.35); am.connect(amg); amg.connect(g.gain);
    o.connect(bp); bp.connect(g); g.connect(out.input); o.start(t); o.stop(t + dur); am.start(t); am.stop(t + dur);
  },
  thump(pos, vol = 1, f = 70) {
    if (!SND.ctx) return; const t = now(); const out = pos ? spatial(pos, { vol, rev: 0.6 }) : flat(vol, 0.5);
    const o = SND.ctx.createOscillator(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.25);
    const g = gainNode(0); envAD(g, t, 0.004, 0.3, 1); o.connect(g); g.connect(out.input); o.start(t); o.stop(t + 0.35);
    const s = nsrc('white'); const lp = filt('lowpass', 900); const sg = gainNode(0); envAD(sg, t, 0.002, 0.06, 0.6); s.connect(lp); lp.connect(sg); sg.connect(out.input); s.start(t, Math.random(), 0.1);
  },
  knock(pos, vol = 1) { for (let i = 0; i < 3; i++) setTimeout(() => SFX.thump(pos, vol * 0.8, 150), i * 190); },
  click(pos, vol = 0.5) {
    if (!SND.ctx) return; const t = now(); const out = pos ? spatial(pos, { vol, rev: 0.2 }) : flat(vol);
    const s = nsrc('white'); const hp = filt('highpass', 2500); const g = gainNode(0); envAD(g, t, 0.001, 0.025, 1);
    s.connect(hp); hp.connect(g); g.connect(out.input); s.start(t, Math.random(), 0.05);
  },
  keys(pos, vol = 0.6) {
    if (!SND.ctx) return; const t0 = now(); const out = spatial(pos, { vol, rev: 0.45, ref: 1.2 });
    const n = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const t = t0 + Math.random() * 0.28; const o = SND.ctx.createOscillator(); o.type = 'sine';
      o.frequency.value = 2800 + Math.random() * 4200; const g = gainNode(0); envAD(g, t, 0.001, 0.06 + Math.random() * 0.15, 0.35);
      o.connect(g); g.connect(out.input); o.start(t); o.stop(t + 0.3);
    }
    const s = nsrc('white'); const hp = filt('highpass', 5000); const g = gainNode(0); envAD(g, t0, 0.005, 0.2, 0.25); s.connect(hp); hp.connect(g); g.connect(out.input); s.start(t0, Math.random(), 0.3);
  },
  shuffle(pos, vol = 0.5) {
    if (!SND.ctx) return; const t = now(); const out = spatial(pos, { vol, rev: 0.3 });
    const s = nsrc('pink'); const bp = filt('bandpass', 1100, 0.8); const g = gainNode(0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    s.connect(bp); bp.connect(g); g.connect(out.input); s.start(t, Math.random() * 2, 0.4);
  },
  pickup() {
    if (!SND.ctx) return; const t = now(); const out = flat(0.5, 0.1);
    for (const [f, d] of [[620, 0], [930, 0.07]]) { const o = SND.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = gainNode(0); envAD(g, t + d, 0.005, 0.18, 0.5); o.connect(g); g.connect(out.input); o.start(t + d); o.stop(t + d + 0.25); }
  },
  // susto: golpe grave seco que se queda vibrando (racimo oscuro + cuerdas agudas que rozan) y, al apagarse, el corazón
  sting(vol = 0.9) {
    if (CUSTOM.susto) { const a = CUSTOM.susto.cloneNode(); a.volume = Math.min(1, vol); a.play().catch(() => { }); return; }
    if (!SND.ctx) return; const ctx = SND.ctx, t = now();
    const bus = gainNode(vol); bus.connect(SND.fx); const send = gainNode(0.35 * vol); send.connect(SND.rev); bus.connect(send);
    // 1. impacto: bombo muy grave que cae de tono + ruido grave
    { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(74, t); o.frequency.exponentialRampToValueAtTime(31, t + 1.4);
      const ws = hardClip(1.4), g = gainNode(0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1.1, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      o.connect(ws); ws.connect(g); g.connect(bus); o.start(t); o.stop(t + 2.9);
      const n = nsrc('brown'), lp = filt('lowpass', 260), g2 = gainNode(0); g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.95, t + 0.006); g2.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      n.connect(lp); lp.connect(g2); g2.connect(bus); n.start(t, Math.random(), 2.3); }
    // 2. racimo oscuro de graves: entra brillante y se va cerrando, aguanta unos segundos
    { const lp = filt('lowpass', 3000, 0.7); lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(380, t + 4.5);
      const g = gainNode(0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.012); g.gain.setTargetAtTime(0.3, t + 0.3, 0.6); g.gain.setTargetAtTime(0.0001, t + 3.0, 1.3);
      lp.connect(g); g.connect(bus);
      for (const f of [108, 148, 170, 226, 285, 361]) for (const dt of [-11, 11]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + 8.5); } }
    // 3. cuerdas agudas que rozan (dos notas casi iguales que baten)
    { const bp = filt('bandpass', 1500, 2.2), g = gainNode(0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.03); g.gain.setTargetAtTime(0.07, t + 0.5, 0.8); g.gain.setTargetAtTime(0.0001, t + 4.0, 1.6);
      bp.connect(g); g.connect(bus);
      for (const f of [1424, 1443, 1712]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const v = ctx.createOscillator(); v.frequency.value = 4.5 + Math.random() * 2; const vg = gainNode(f * 0.006); v.connect(vg); vg.connect(o.frequency); o.connect(bp); o.start(t); v.start(t); o.stop(t + 9); v.stop(t + 9); } }
    // 4. cuando se apaga, el corazón (solo en los sustos de verdad)
    if (vol >= 0.75) for (let i = 0; i < 4; i++) setTimeout(() => SFX.heartbeat(0.75 - i * 0.12), 3900 + i * 1000);
  },
  scream(vol = 1.2) {
    if (!SND.ctx) return; const t = now(); const out = flat(vol, 0.5);
    const ws = SND.ctx.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 6); } ws.curve = curve;
    const o = SND.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(1150, t + 0.25); o.frequency.linearRampToValueAtTime(900, t + 1.3);
    const lfo = SND.ctx.createOscillator(); lfo.frequency.value = 31; const lg = gainNode(90); lfo.connect(lg); lg.connect(o.frequency);
    const s = nsrc('white'); const f1 = filt('bandpass', 1100, 3), f2 = filt('bandpass', 2600, 4);
    const g = gainNode(0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.setValueAtTime(1, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(ws); s.connect(ws); ws.connect(f1); ws.connect(f2); f1.connect(g); f2.connect(g); g.connect(out.input);
    o.start(t); o.stop(t + 1.6); lfo.start(t); lfo.stop(t + 1.6); s.start(t, 0, 1.6);
    SFX.thump(null, 1.4, 45);
  },
  blackout() {
    if (!SND.ctx) return; const t = now(); const out = flat(1, 0.8);
    SFX.thump(null, 1.3, 50);
    const o = SND.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(100, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.4);
    const lp = filt('lowpass', 400); const g = gainNode(0.0001); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(lp); lp.connect(g); g.connect(out.input); o.start(t); o.stop(t + 1.6);
  },
  powerOn() {
    if (!SND.ctx) return; const t = now(); const out = flat(0.8, 0.6);
    for (let i = 0; i < 3; i++) setTimeout(() => SFX.thump(null, 0.9, 90), i * 260);
    const o = SND.ctx.createOscillator(); o.type = 'square'; o.frequency.value = 50; const lp = filt('lowpass', 300); const g = gainNode(0);
    g.gain.setValueAtTime(0.0001, t + 0.8); g.gain.linearRampToValueAtTime(0.12, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
    o.connect(lp); lp.connect(g); g.connect(out.input); o.start(t); o.stop(t + 3.6);
  },
  buzzer(pos, dur = 2.5) {
    if (!SND.ctx) return; const t = now(); const out = spatial(pos, { vol: 0.5, rev: 0.3 });
    const o = SND.ctx.createOscillator(); o.type = 'square'; o.frequency.value = 120; const bp = filt('bandpass', 700, 2); const g = gainNode(0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.02); g.gain.setValueAtTime(0.5, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05);
    o.connect(bp); bp.connect(g); g.connect(out.input); o.start(t); o.stop(t + dur + 0.1);
  },
  elevator(pos) {
    if (!SND.ctx) return; const t = now(); const out = spatial(pos, { vol: 0.9, rev: 0.6, ref: 2 });
    const o = SND.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 48; const lp = filt('lowpass', 220); const g = gainNode(0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.8); g.gain.setValueAtTime(0.5, t + 3.6); g.gain.linearRampToValueAtTime(0.0001, t + 4.2);
    o.connect(lp); lp.connect(g); g.connect(out.input); o.start(t); o.stop(t + 4.3);
    for (const [f, d] of [[880, 4.4], [660, 4.75]]) { const b = SND.ctx.createOscillator(); b.frequency.value = f; const bg = gainNode(0); envAD(bg, t + d, 0.005, 0.9, 0.3); b.connect(bg); bg.connect(out.input); b.start(t + d); b.stop(t + d + 1); }
  },
  // jadeo: inspiración (aire entrando, más agudo y corto) o espiración (soplo con algo de voz)
  pant(kind, B, vol) {
    if (!SND.ctx) return; const t = now();
    if (kind === 'recIn' || kind === 'recOut') {      // jadeo grabado: coger aire / soltarlo (fuerte si va muy cansado)
      let key;
      if (kind === 'recIn') key = 'breathIn';
      else key = (B > 0.55 || !(SND.rec.breathSoft || []).length) && Math.random() < 0.4 + B * 0.6 ? 'breathOut' : 'breathSoft';
      const arr = (SND.rec[key] && SND.rec[key].length) ? SND.rec[key] : SND.rec.breathOut;
      let i = Math.floor(Math.random() * arr.length); if (arr.length > 1 && i === SND.lastRec[key]) i = (i + 1) % arr.length; SND.lastRec[key] = i;
      const out = flat(vol, 0.05); const src = SND.ctx.createBufferSource(); src.buffer = arr[i];
      const r = 0.95 + Math.random() * 0.1 + (B - 0.5) * 0.08; src.playbackRate.value = r; src.connect(out.input); src.start(t);
      return arr[i].duration / r;
    }
    const out = flat(vol, 0.04);
    const dur = kind === 'in' ? 0.26 + (1 - B) * 0.12 : 0.34 + (1 - B) * 0.2;
    const g = gainNode(0), s = nsrc('pink'), s2 = nsrc('white');
    const f1 = filt('bandpass', kind === 'in' ? 1500 : 700, kind === 'in' ? 1.6 : 1.2), f2 = filt('bandpass', kind === 'in' ? 3200 : 1250, 2.2), f3 = filt('bandpass', kind === 'in' ? 5200 : 2500, 2.5);
    const hp = filt('highpass', kind === 'in' ? 500 : 180, 0.7);
    s.connect(f1); s.connect(f2); s2.connect(f3); const mix = gainNode(1);
    const g3 = gainNode(kind === 'in' ? 0.35 : 0.2); f3.connect(g3); g3.connect(mix); f1.connect(mix); f2.connect(mix);
    mix.connect(hp); hp.connect(g); g.connect(out.input);
    const pk = (kind === 'in' ? 0.55 : 0.8) * (0.6 + 0.4 * B);
    if (kind === 'in') { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur); }
    else { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + 0.04); g.gain.setTargetAtTime(0.0001, t + 0.06, dur * 0.35); }
    // los filtros se mueven un poco: el aire no suena siempre igual
    f1.frequency.setValueAtTime(f1.frequency.value * (0.9 + Math.random() * 0.2), t); f1.frequency.linearRampToValueAtTime(f1.frequency.value * (kind === 'in' ? 1.15 : 0.85), t + dur);
    s.start(t, Math.random() * 2, dur + 0.3); s2.start(t, Math.random(), dur + 0.3);
    // un hilo de voz al soltar el aire cuando va muy cansado
    if (kind === 'out' && B > 0.5) {
      const o = SND.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(118 + Math.random() * 14, t); o.frequency.linearRampToValueAtTime(96, t + dur);
      const fv = filt('bandpass', 650, 3), gv = gainNode(0); o.connect(fv); fv.connect(gv); gv.connect(out.input);
      gv.gain.setValueAtTime(0.0001, t); gv.gain.linearRampToValueAtTime(0.05 * (B - 0.5) * 2, t + 0.05); gv.gain.setTargetAtTime(0.0001, t + 0.08, dur * 0.25);
      o.start(t); o.stop(t + dur + 0.2);
    }
  },
  breathIn(vol = 0.3) {
    if (!SND.ctx) return; const t = now(); const out = flat(vol, 0.05);
    const s = nsrc('pink'); const bp = filt('bandpass', 600, 0.9); const g = gainNode(0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.7, t + 0.35); g.gain.linearRampToValueAtTime(0.0001, t + 0.8);
    s.connect(bp); bp.connect(g); g.connect(out.input); s.start(t, Math.random() * 2, 0.9);
  },
  heartbeat(vol = 0.6) {
    if (!SND.ctx) return; const t = now(); const out = flat(vol, 0);
    for (const d of [0, 0.16]) { const o = SND.ctx.createOscillator(); o.frequency.setValueAtTime(58, t + d); o.frequency.exponentialRampToValueAtTime(38, t + d + 0.12); const g = gainNode(0); envAD(g, t + d, 0.01, 0.14, d ? 0.6 : 1); o.connect(g); g.connect(out.input); o.start(t + d); o.stop(t + d + 0.2); }
  },
  // sonidos del edificio: cada pocos segundos, algo incómodo en algún sitio
  distant(intense, force) {
    if (!SND.ctx) return;
    const ctx = SND.ctx, t = now();
    const kinds = intense ? [0, 1, 3, 4, 5, 6, 7, 8, 10, 12, 5, 10] : [0, 1, 2, 3, 4, 6, 7, 12];
    const kind = force !== undefined ? force : kinds[Math.floor(Math.random() * kinds.length)];
    const above = new V3(rnd(-8, 4), SND.listenerY + H * (Math.random() < 0.6 ? 1 : -1), rnd(-6, 3));
    const p = new V3(rnd(-6, 6), SND.listenerY + rnd(-7, 7), rnd(-8, 4));
    const cam = (typeof camera !== 'undefined') ? camera : null;
    const behind = () => { if (!cam) return p; const f = new V3(0, 0, -1).applyQuaternion(cam.quaternion); return cam.position.clone().addScaledVector(f, -1.4).add(new V3(rnd(-0.4, 0.4), -0.1, 0)); };
    if (kind === 0) { for (let i = 0; i < 3 + Math.random() * 4; i++) setTimeout(() => SFX.thump(p, 0.35, 120 + Math.random() * 60), i * (120 + Math.random() * 200)); }    // tuberías
    else if (kind === 1) SFX.creak(p, 0.35, 1.4);                                                    // madera que cruje
    else if (kind === 2) { // coche lejano
      const out = flat(0.18, 0.2); const sN = nsrc('brown'); const lp = filt('lowpass', 300); const pan = ctx.createStereoPanner(); const g = gainNode(0);
      pan.pan.setValueAtTime(-1, t); pan.pan.linearRampToValueAtTime(1, t + 4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.8, t + 2); g.gain.linearRampToValueAtTime(0.0001, t + 4);
      lp.frequency.setValueAtTime(200, t); lp.frequency.linearRampToValueAtTime(700, t + 2); lp.frequency.linearRampToValueAtTime(200, t + 4);
      sN.connect(lp); lp.connect(g); g.connect(pan); pan.connect(out.input); sN.start(t, 0, 4.1);
    } else if (kind === 3) { // arrastran un mueble en el piso de arriba
      const out = spatial(above, { vol: 2.0, rev: 0.5, ref: 3 }); const sN = nsrc('brown', false); const bp = filt('bandpass', 260, 3); const g = gainNode(0); const d = rnd(0.8, 1.6);
      bp.frequency.setValueAtTime(220, t); bp.frequency.linearRampToValueAtTime(rnd(380, 600), t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9, t + 0.1); for (let k = 0.15; k < d; k += 0.09) g.gain.setValueAtTime(0.5 + Math.random() * 0.5, t + k); g.gain.linearRampToValueAtTime(0.0001, t + d);
      sN.connect(bp); bp.connect(g); g.connect(out.input); sN.start(t, Math.random(), d + 0.1);
    } else if (kind === 4) { // pasos lentos y pesados arriba, que se paran
      for (let i = 0; i < 4 + Math.floor(Math.random() * 3); i++) setTimeout(() => SFX.thump(above, 0.8, 70 + Math.random() * 15), i * 760);
    } else if (kind === 5) { // un niño sollozando tras una pared
      const out = spatial(p, { vol: 1.0, rev: 0.7, ref: 3 });
      for (let i = 0; i < 3; i++) {
        const t0 = t + i * rnd(0.55, 0.8), d = rnd(0.3, 0.5); const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(rnd(360, 420), t0); o.frequency.linearRampToValueAtTime(rnd(300, 340), t0 + d);
        const vib = ctx.createOscillator(); vib.frequency.value = 7; const vg = gainNode(9); vib.connect(vg); vg.connect(o.frequency);
        const f1 = filt('bandpass', 850, 6), f2 = filt('bandpass', 2300, 8); const g = gainNode(0); envAD(g, t0, 0.06, d, 0.5);
        o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(out.input); o.start(t0); o.stop(t0 + d + 0.1); vib.start(t0); vib.stop(t0 + d + 0.1);
      }
    } else if (kind === 13) { SFX.baby(Math.random() < 0.5 ? above : p, 1.0);                       // un bebé llorando en algún piso
    } else if (kind === 6) { // tubería metálica que gime
      const out = spatial(p, { vol: 1.2, rev: 0.6, ref: 3 }); const o = ctx.createOscillator(); o.type = 'sawtooth'; const d = rnd(1.5, 2.6);
      o.frequency.setValueAtTime(rnd(80, 110), t); o.frequency.exponentialRampToValueAtTime(rnd(45, 60), t + d);
      const bp = filt('bandpass', 420, 9); bp.frequency.setValueAtTime(380, t); bp.frequency.linearRampToValueAtTime(620, t + d); const g = gainNode(0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.6, t + d * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + d);
      o.connect(bp); bp.connect(g); g.connect(out.input); o.start(t); o.stop(t + d + 0.1);
    } else if (kind === 7) { const d = DOORS[Math.floor(Math.random() * DOORS.length)]; if (d && d.pos.distanceTo(cam ? cam.position : p) < 14) setTimeout(() => SFX.knock(d.pos.clone(), 0.5), 0); else SFX.knock(p, 0.4); }   // golpes en una puerta
    else if (kind === 8) SFX.whisper(0.28);                                                             // susurro al oído
    else if (kind === 9) { // timbre de teléfono antiguo de campanilla (martillo entre dos campanas), lejos, y se corta
      const out = spatial(above, { vol: 0.7, rev: 0.6, ref: 3 }); const n = Math.random() < 0.5 ? 1 : 2;
      for (let r = 0; r < n; r++) {
        const t0 = t + r * 3.2, dur = r === n - 1 ? rnd(0.5, 1.2) : 1.4;
        for (let hk = 0; hk * 0.05 < dur; hk++) {
          const th = t0 + hk * 0.05, bell = hk % 2 ? [1180, 2920, 4150] : [1310, 3180, 4620];
          for (let pi = 0; pi < 3; pi++) { const o = ctx.createOscillator(); o.frequency.value = bell[pi] * (1 + rnd(-0.003, 0.003)); const g = gainNode(0); envAD(g, th, 0.001, 0.09, [0.22, 0.1, 0.05][pi]); o.connect(g); g.connect(out.input); o.start(th); o.stop(th + 0.12); }
        }
      }
    } else if (kind === 10) { // alguien respira detrás de ti
      const out = spatial(behind(), { vol: 0.5, rev: 0.1, ref: 0.8, roll: 1.5 });
      for (let i = 0; i < 2; i++) { const t0 = t + i * 1.6; const sN = nsrc('pink'); const bp = filt('bandpass', i ? 700 : 500, 1.2); const g = gainNode(0); envAD(g, t0, 0.5, 0.8, 0.35); sN.connect(bp); bp.connect(g); g.connect(out.input); sN.start(t0, Math.random(), 1.5); }
    } else if (kind === 11) { // pitido agudo que aparece y se va
      const out = flat(0.03, 0); const o = ctx.createOscillator(); o.frequency.value = rnd(5800, 7200); const g = gainNode(0); const d = rnd(2.5, 4);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4, t + d * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + d);
      const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() < 0.5 ? -0.7 : 0.7; o.connect(g); g.connect(pan); pan.connect(out.input); o.start(t); o.stop(t + d + 0.1);
    } else { // caja de música desafinada, lejos, que se queda a medias
      const out = spatial(above, { vol: 0.6, rev: 0.8, ref: 3 }); const notes = [0, 3, 7, 5, 3, 2]; const nn = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < nn; i++) {
        const t0 = t + i * rnd(0.32, 0.5), f = 740 * Math.pow(2, notes[i] / 12) * 0.982; const o = ctx.createOscillator(); o.frequency.value = f; const o2 = ctx.createOscillator(); o2.frequency.value = f * 3.01;
        const g = gainNode(0); envAD(g, t0, 0.003, 1.0, 0.3); o.connect(g); const g2 = gainNode(0.25); o2.connect(g2); g2.connect(g); g.connect(out.input); o.start(t0); o2.start(t0); o.stop(t0 + 1.1); o2.stop(t0 + 1.1);
      }
    }
  },
  // bebé llorando: "uaaa" entrecortados con su toma de aire
  baby(pos, vol = 1) {
    if (!SND.ctx) return; const ctx = SND.ctx; let t = now(); const out = spatial(pos, { vol: vol * 1.4, rev: 0.6, ref: 3, roll: 1.0 });
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const d = rnd(0.7, 1.3), f0 = rnd(430, 520);
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0 * 0.85, t); o.frequency.linearRampToValueAtTime(f0 * 1.15, t + d * 0.25); o.frequency.linearRampToValueAtTime(f0, t + d * 0.7); o.frequency.linearRampToValueAtTime(f0 * 0.7, t + d);
      const vib = ctx.createOscillator(); vib.frequency.value = rnd(6, 9); const vg = gainNode(f0 * 0.03); vib.connect(vg); vg.connect(o.frequency);
      const jit = nsrc('white'); const jl = filt('lowpass', 40); const jg = gainNode(f0 * 0.05); jit.connect(jl); jl.connect(jg); jg.connect(o.frequency);
      const ws = SND.ctx.createWaveShaper(); const cv = new Float32Array(256); for (let k = 0; k < 256; k++) { const x = k / 128 - 1; cv[k] = Math.tanh(x * 2.5); } ws.curve = cv;
      const f1 = filt('bandpass', 1100, 4), f2 = filt('bandpass', 2900, 6), f3 = filt('bandpass', 4200, 8); const g = gainNode(0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.6, t + 0.08); g.gain.setValueAtTime(0.55, t + d * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + d);
      o.connect(ws); ws.connect(f1); ws.connect(f2); ws.connect(f3); f1.connect(g); f2.connect(g); const g3 = gainNode(0.4); f3.connect(g3); g3.connect(g); g.connect(out.input);
      o.start(t); o.stop(t + d + 0.05); vib.start(t); vib.stop(t + d + 0.05); jit.start(t, Math.random(), d + 0.05);
      // toma de aire entrecortada
      const br = nsrc('pink'); const bp = filt('bandpass', 1600, 2); const bg = gainNode(0); const tb = t + d + 0.05; envAD(bg, tb, 0.08, 0.2, 0.25);
      br.connect(bp); bp.connect(bg); bg.connect(out.input); br.start(tb, Math.random(), 0.35);
      t += d + rnd(0.35, 0.6);
    }
  },
  // grito de mujer al otro lado de una puerta (apagado por la madera)
  womanScream(pos, vol = 1) {
    if (!SND.ctx) return; const ctx = SND.ctx, t = now(); const out = spatial(pos, { vol: vol * 3.0, rev: 0.55, ref: 4, roll: 0.8 });
    const d = 1.7, o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(980, t + 0.18); o.frequency.linearRampToValueAtTime(900, t + 1.0); o.frequency.exponentialRampToValueAtTime(560, t + d);
    const vib = ctx.createOscillator(); vib.frequency.value = 6.5; const vg = gainNode(35); vib.connect(vg); vg.connect(o.frequency);
    const jit = nsrc('white'); const jl = filt('lowpass', 60); const jg = gainNode(60); jit.connect(jl); jl.connect(jg); jg.connect(o.frequency);
    const ws = ctx.createWaveShaper(); const cv = new Float32Array(512); for (let k = 0; k < 512; k++) { const x = k / 256 - 1; cv[k] = Math.tanh(x * 4); } ws.curve = cv;
    const n = nsrc('white'); const ng = gainNode(0.35); n.connect(ng); ng.connect(ws);
    const f1 = filt('bandpass', 950, 5), f2 = filt('bandpass', 1500, 6), f3 = filt('bandpass', 2800, 7); const mix = gainNode(0);
    mix.gain.setValueAtTime(0.0001, t); mix.gain.linearRampToValueAtTime(1, t + 0.05); mix.gain.setValueAtTime(1, t + 1.2); mix.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const door = filt('lowpass', 2200, 0.7);
    o.connect(ws); ws.connect(f1); ws.connect(f2); ws.connect(f3); f1.connect(mix); f2.connect(mix); f3.connect(mix); mix.connect(door); door.connect(out.input);
    o.start(t); o.stop(t + d + 0.1); vib.start(t); vib.stop(t + d + 0.1); jit.start(t, Math.random(), d + 0.1); n.start(t, Math.random(), d + 0.1);
  },
  // golpe brutal contra una puerta: grave + madera + traqueteo del picaporte y el marco
  doorBang(pos, vol = 1) {
    if (!SND.ctx) return; const ctx = SND.ctx, t = now(); const out = spatial(pos, { vol: vol * 5.0, rev: 0.6, ref: 6, roll: 0.6 });
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.3); const og = gainNode(0); envAD(og, t, 0.002, 0.38, 1.4);
    const cr = nsrc('white'); const crb = filt('bandpass', 900, 0.9); const crg = gainNode(0); envAD(crg, t, 0.0008, 0.05, 1.1); cr.connect(crb); crb.connect(crg); crg.connect(out.input); cr.start(t, Math.random(), 0.08); o.connect(og); og.connect(out.input); o.start(t); o.stop(t + 0.35);
    const w = nsrc('brown'); const wb = filt('bandpass', 260, 1.2); const wg = gainNode(0); envAD(wg, t, 0.001, 0.12, 1.2); w.connect(wb); wb.connect(wg); wg.connect(out.input); w.start(t, Math.random(), 0.2);
    for (let k = 0; k < 5; k++) { const tk = t + 0.01 + k * rnd(0.018, 0.035); const r = nsrc('white'); const rb = filt('bandpass', rnd(2200, 4200), 6); const rg = gainNode(0); envAD(rg, tk, 0.0005, 0.02, 0.35 / (k + 1)); r.connect(rb); rb.connect(rg); rg.connect(out.input); r.start(tk, Math.random(), 0.05); }
  },
  // grito agudísimo como el de Lisa: arranca en ~1,2 kHz, salta a ~2,1 y sube a 2,5 kHz, y se corta cayendo
  lisaScream(pos, vol = 1) {
    if (!SND.ctx) return; const ctx = SND.ctx, t = now() + 0.01; const out = spatial(pos, { vol: vol * 3.0, rev: 0.5, ref: 5, roll: 0.7 });
    const o = ctx.createOscillator(); o.type = 'triangle';
    o.frequency.setValueAtTime(1200, t); o.frequency.exponentialRampToValueAtTime(1550, t + 0.2); o.frequency.setValueAtTime(2100, t + 0.22);
    o.frequency.linearRampToValueAtTime(2500, t + 0.9); o.frequency.linearRampToValueAtTime(2350, t + 1.15); o.frequency.exponentialRampToValueAtTime(1300, t + 1.32);
    const vib = ctx.createOscillator(); vib.frequency.value = 5.5; const vg = gainNode(22); vib.connect(vg); vg.connect(o.frequency);
    const j = nsrc('white'); const jl = filt('lowpass', 40); const jg = gainNode(30); j.connect(jl); jl.connect(jg); jg.connect(o.frequency);
    const h2 = ctx.createOscillator(); h2.frequency.setValueAtTime(2400, t); h2.frequency.exponentialRampToValueAtTime(3100, t + 0.2); h2.frequency.setValueAtTime(4200, t + 0.22); h2.frequency.linearRampToValueAtTime(5000, t + 0.9); h2.frequency.linearRampToValueAtTime(4700, t + 1.15); h2.frequency.exponentialRampToValueAtTime(2600, t + 1.32);
    const h2g = gainNode(0.12);
    const g = gainNode(0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.7, t + 0.03); g.gain.setValueAtTime(0.7, t + 0.19); g.gain.linearRampToValueAtTime(0.35, t + 0.215); g.gain.linearRampToValueAtTime(1.0, t + 0.26); g.gain.setValueAtTime(1.0, t + 1.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.36);
    const lp = filt('lowpass', 5200, 0.7);
    o.connect(g); h2.connect(h2g); h2g.connect(g); g.connect(lp); lp.connect(out.input);
    const n = nsrc('white'); const nb = filt('bandpass', 3200, 0.8); const ng = gainNode(0); ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.18, t + 0.25); ng.gain.setValueAtTime(0.18, t + 1.1); ng.gain.linearRampToValueAtTime(0.0001, t + 1.36);
    n.connect(nb); nb.connect(ng); ng.connect(out.input);
    for (const x of [o, h2, vib]) { x.start(t); x.stop(t + 1.4); } j.start(t, Math.random(), 1.4); n.start(t, Math.random(), 1.4);
  },
  // botón de la luz de la escalera: clic al pulsar y al soltar
  button(pos, vol = 0.6) {
    if (!SND.ctx) return; const t = now(); const out = pos ? spatial(pos, { vol, rev: 0.15 }) : flat(vol);
    for (const [dt_, a] of [[0, 1], [0.085, 0.6]]) {
      const sN = nsrc('white'); const bp = filt('bandpass', dt_ ? 4200 : 3200, 1.4); const g = gainNode(0); envAD(g, t + dt_, 0.0008, 0.018, a);
      sN.connect(bp); bp.connect(g); g.connect(out.input); sN.start(t + dt_, Math.random(), 0.04);
      const o = SND.ctx.createOscillator(); o.frequency.setValueAtTime(dt_ ? 240 : 170, t + dt_); const og = gainNode(0); envAD(og, t + dt_, 0.001, 0.03, a * 0.35); o.connect(og); og.connect(out.input); o.start(t + dt_); o.stop(t + dt_ + 0.05);
    }
  },
  // te pillan: ráfaga distorsionada + chirrido metálico + golpe grave (fuerte e incómodo)
  jumpscare(vol = 1) {
    if (!SND.ctx) return; const ctx = SND.ctx, t = now();
    const bus = gainNode(vol); bus.connect(SND.fx);
    // 1. ráfaga de ruido saturado
    { const s = nsrc('white'); const ws = hardClip(4); const hs = filt('highshelf', 2500); hs.gain.value = 6; const g = gainNode(0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.75, t + 0.006); g.gain.setValueAtTime(0.75, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      s.connect(ws); ws.connect(hs); hs.connect(g); g.connect(bus); s.start(t, Math.random(), 1.2); }
    // 2. chirrido metálico: sierras desafinadas que caen de tono
    { const ws = hardClip(3); const bp = filt('bandpass', 2200, 1.2); const g = gainNode(0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.01); g.gain.setValueAtTime(0.5, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      for (const f of [1320, 1397, 1661, 2093, 2794]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 1.2); o.detune.value = rnd(-40, 40); o.connect(ws); o.start(t); o.stop(t + 1.35); }
      ws.connect(bp); bp.connect(g); g.connect(bus); }
    // 3. (sin grito: es una persona)
    if (false) { const ws = SND.ctx.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 7); } ws.curve = curve;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(1250, t + 0.12); o.frequency.linearRampToValueAtTime(820, t + 1.0);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 37; const lg = gainNode(120); lfo.connect(lg); lg.connect(o.frequency);
      const n = nsrc('white'); const f1 = filt('bandpass', 1150, 3), f2 = filt('bandpass', 2700, 4); const g = gainNode(0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9, t + 0.015); g.gain.setValueAtTime(0.9, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(ws); n.connect(ws); ws.connect(f1); ws.connect(f2); f1.connect(g); f2.connect(g); g.connect(bus);
      o.start(t); o.stop(t + 1.3); lfo.start(t); lfo.stop(t + 1.3); n.start(t, Math.random(), 1.3); }
    // 4. golpe grave (pecho)
    { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.9); const g = gainNode(0);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1.3, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      const ws = hardClip(1.6); o.connect(ws); ws.connect(g); g.connect(bus); o.start(t); o.stop(t + 1.25);
      const s = nsrc('brown'); const lp = filt('lowpass', 180); const g2 = gainNode(0); g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(1.0, t + 0.01); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      s.connect(lp); lp.connect(g2); g2.connect(bus); s.start(t, Math.random(), 0.7); }
  },
  // letra de subtítulo: un "blip" corto, como la radio
  blip(vc, pos) {
    if (!SND.ctx) return; const t = now();
    const out = pos ? spatial(pos, { vol: vc.vol * 4, rev: 0.25, ref: 1.6, roll: 0.9 }) : flat(vc.vol, 0.04);
    const o = SND.ctx.createOscillator(); o.type = vc.type || 'triangle';
    o.frequency.setValueAtTime(vc.f + (Math.random() - 0.5) * 2 * vc.v, t);
    const g = gainNode(0); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + vc.dur);
    let node = o;
    if (vc.muffle) { const lp = filt('lowpass', vc.muffle, 0.7); o.connect(lp); node = lp; }
    node.connect(g); g.connect(out.input); o.start(t); o.stop(t + vc.dur + 0.01);
  },
  // aspiración que crece justo antes del golpe (ruido al revés)
  swell(dur = 0.22) {
    if (!SND.ctx) return; const t = now();
    const s = nsrc('white'); const bp = filt('bandpass', 600, 1.2); bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(4500, t + dur);
    const g = gainNode(0); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + dur); g.gain.setValueAtTime(0.0001, t + dur + 0.005);
    s.connect(bp); bp.connect(g); g.connect(SND.fx); s.start(t, Math.random(), dur + 0.05);
  },
  // golpe de tensión orquestal: racimo grave de metales + chirrido de cuerdas agudo
  stinger(vol = 1) {
    if (!SND.ctx) return; const ctx = SND.ctx, t = now(); const bus = gainNode(vol); bus.connect(SND.fx);
    const low = gainNode(0); low.gain.setValueAtTime(0.0001, t); low.gain.linearRampToValueAtTime(0.55, t + 0.012); low.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    const llp = filt('lowpass', 1400, 0.8); llp.frequency.setValueAtTime(2600, t); llp.frequency.exponentialRampToValueAtTime(300, t + 1.8); llp.connect(low); low.connect(bus);
    for (const f of [55, 58.27, 82.41, 87.31, 110, 116.54]) for (const dt of [-9, 9]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(llp); o.start(t); o.stop(t + 2.3); }
    const hi = gainNode(0); hi.gain.setValueAtTime(0.0001, t); hi.gain.linearRampToValueAtTime(0.16, t + 0.02); hi.gain.setValueAtTime(0.16, t + 0.5); hi.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    const hbp = filt('bandpass', 2600, 0.9); hbp.connect(hi); hi.connect(bus);
    for (const f of [1760, 1864.7, 2489, 2637]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const v = ctx.createOscillator(); v.frequency.value = 6 + Math.random() * 3; const vg = gainNode(f * 0.012); v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + 2); o.connect(hbp); o.start(t); o.stop(t + 2); }
  },
  // estática áspera (parpadeos a negro)
  staticBurst(dur = 0.15, vol = 0.4, at) {
    if (!SND.ctx) return; const t = at !== undefined ? at : now();
    const s = SND.ctx.createBufferSource(); s.buffer = SND.bufs.crush; const hp = filt('highpass', 700); const g = gainNode(0);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(hp); hp.connect(g); g.connect(SND.fx); s.start(t, Math.random() * 1.0, dur + 0.05);
  },
  // pitido de oído tras el golpe
  earRing(vol = 0.05, dur = 3.5) {
    if (!SND.ctx) return; const t = now();
    const o = SND.ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 3150; const o2 = SND.ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 3163;
    const g = gainNode(0); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const pan = SND.ctx.createStereoPanner(); pan.pan.value = 0.35;
    o.connect(g); o2.connect(g); g.connect(pan); pan.connect(SND.fx); o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
  },
  whisper(vol = 0.35) {
    if (!SND.ctx) return; const t = now(); const out = flat(vol, 0.3);
    const s = nsrc('white'); const bp = filt('bandpass', 2400, 3); const g = gainNode(0); const pan = SND.ctx.createStereoPanner(); pan.pan.value = Math.random() > .5 ? -0.8 : 0.8;
    for (let i = 0; i < 8; i++) { g.gain.setValueAtTime(0.0001, t + i * 0.13); g.gain.linearRampToValueAtTime(0.6 * Math.random() + 0.2, t + i * 0.13 + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + i * 0.13 + 0.12); }
    s.connect(bp); bp.connect(g); g.connect(pan); pan.connect(out.input); s.start(t, Math.random(), 1.2);
  },
};

/* --------- bucles continuos (ambiente, TV, voz, persecución) --------- */
function loopNoise(pos, type, f, q, vol, ftype = 'bandpass') {
  if (!SND.ctx) return null;
  const out = pos ? spatial(pos, { vol, rev: 0.3 }) : flat(vol, 0.2);
  const s = nsrc(type, true); const bf = filt(ftype, f, q); s.connect(bf); bf.connect(out.input); s.start();
  return { src: s, out, filter: bf, stop() { try { out.gain.gain.setTargetAtTime(0, now(), 0.05); s.stop(now() + 0.3); } catch (e) { } } };
}
function startAmbience() {
  if (!SND.ctx || SND.loops.amb) return;
  const out = flat(0.0, 0.1); out.gain.gain.setTargetAtTime(0.5, now(), 2);
  const s = nsrc('brown', true); const lp = filt('lowpass', 140); s.connect(lp); lp.connect(out.input); s.start();
  const o = SND.ctx.createOscillator(); o.frequency.value = 50; const og = gainNode(0.035); o.connect(og); og.connect(out.input); o.start();
  SND.loops.amb = { out, hum: og };
  // drone de tensión (sube con el miedo)
  const dr = flat(0, 0.6); const voices = [];
  for (const f of [55, 58.27, 82.4, 110.2]) { const v = SND.ctx.createOscillator(); v.type = 'sawtooth'; v.frequency.value = f; v.detune.value = rnd(-12, 12); const lp2 = filt('lowpass', 260, 0.8); v.connect(lp2); lp2.connect(dr.input); v.start(); voices.push(lp2); }
  const hi = SND.ctx.createOscillator(); hi.type = 'sawtooth'; hi.frequency.value = 1661; const vib = SND.ctx.createOscillator(); vib.frequency.value = 5.3; const vg = gainNode(14); vib.connect(vg); vg.connect(hi.frequency); vib.start();
  const hbp = filt('bandpass', 1700, 6); const hg = gainNode(0); hi.connect(hbp); hbp.connect(hg); hg.connect(dr.input); hi.start();
  SND.loops.drone = { out: dr, voices, hi: hg };
  // "te va a pillar": racimo disonante que se abre y sube al acercarse ella
  const rz = gainNode(0); rz.connect(SND.dry);
  const trem = gainNode(0.7); trem.connect(rz);
  const tlfo = SND.ctx.createOscillator(); tlfo.frequency.value = 4; const tlg = gainNode(0.3); tlfo.connect(tlg); tlg.connect(trem.gain); tlfo.start();
  const rlp = filt('lowpass', 300, 2.5); rlp.connect(trem);
  const saws = [];
  for (const f of [207.65, 220, 233.08, 246.94, 415.3]) { const o = SND.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(rlp); o.start(); saws.push({ o, f }); }
  const rn = nsrc('white', true); const rbp = filt('bandpass', 500, 5); const rng = gainNode(0.5); rn.connect(rbp); rbp.connect(rng); rng.connect(trem); rn.start();
  SND.loops.riser = { out: rz, lp: rlp, bp: rbp, lfo: tlfo, saws, lvl: 0 };
}
// persiana que traquetea con el viento, sin parar, junto a la ventana más cercana del pasillo o la escalera
function shutterLoop() {
  if (!SND.ctx) return;
  const ctx = SND.ctx, t = now();
  if (ctx.state === 'running') {
    const y = SND.listenerY, cam = (typeof camera !== 'undefined') ? camera.position : new V3();
    const pos = Math.abs(cam.x - 8) < Math.abs(cam.x + 12) ? new V3(8.0, Math.floor(y / H) * H + 1.6, -3) : new V3(-12.0, Math.floor(y / H) * H + 1.6, -3);
    const out = spatial(pos, { vol: 1.6, rev: 0.45, ref: 3, roll: 0.9 });
    const gust = rnd(0.7, 2.0), n = Math.floor(gust * rnd(14, 26)), amp = rnd(0.35, 0.8);
    const w = nsrc('pink'); const wl = filt('bandpass', 500, 0.6); const wg = gainNode(0); wg.gain.setValueAtTime(0.0001, t); wg.gain.linearRampToValueAtTime(0.12 * amp, t + gust * 0.4); wg.gain.linearRampToValueAtTime(0.0001, t + gust + 0.4);
    w.connect(wl); wl.connect(wg); wg.connect(out.input); w.start(t, Math.random(), gust + 0.5);
    for (let i = 0; i < n; i++) {
      const u = i / n, th = t + u * gust + rnd(0, 0.02), env = Math.sin(Math.PI * u) * amp;
      const c = nsrc('white'); const cb = filt('bandpass', rnd(1400, 3200), 3); const cg = gainNode(0); envAD(cg, th, 0.0005, rnd(0.006, 0.014), 0.5 * env);
      c.connect(cb); cb.connect(cg); cg.connect(out.input); c.start(th, Math.random(), 0.03);
      if (Math.random() < 0.12) { const k = nsrc('brown'); const kb = filt('bandpass', 220, 2); const kg = gainNode(0); envAD(kg, th, 0.001, 0.05, 0.6 * env); k.connect(kb); kb.connect(kg); kg.connect(out.input); k.start(th, Math.random(), 0.08); }
    }
    setTimeout(shutterLoop, (gust + rnd(1.2, 4.5)) * 1000);
  } else setTimeout(shutterLoop, 1000);
}
function setRiser(r, fast) {
  const R = SND.loops.riser; if (!R) return; const t = now(), tc = fast ? 0.01 : 0.12;
  R.lvl = r;
  R.out.gain.setTargetAtTime(r * r * 0.32, t, tc);
  R.lp.frequency.setTargetAtTime(250 + r * r * 4200, t, tc);
  R.bp.frequency.setTargetAtTime(500 + r * 4500, t, tc);
  R.lfo.frequency.setTargetAtTime(3 + r * 11, t, tc);
  for (const s of R.saws) { s.o.frequency.setTargetAtTime(s.f * Math.pow(2, r * 7 / 12), t, tc); s.o.detune.setTargetAtTime((s.f % 7 - 3.5) * r * 9, t, tc); }
  // efecto túnel: el resto del edificio se apaga
  const a = SND.loops.amb; if (a) a.out.gain.gain.setTargetAtTime(0.5 * (1 - r * 0.85), t, 0.2);
  if (SND.wet) SND.wet.gain.setTargetAtTime(0.55 * (1 - r * 0.6), t, 0.2);
}
function setTension(level, chase) {
  const d = SND.loops.drone; if (!d) return; const t = now();
  d.out.gain.gain.setTargetAtTime(0.03 + level * 0.32, t, 0.6);
  for (const v of d.voices) v.frequency.setTargetAtTime(180 + level * 900, t, 0.5);
  d.hi.gain.setTargetAtTime(chase ? 0.035 : level > 0.5 ? 0.03 : 0, t, 0.4);
}
// Voz de la portera: tararea una copla, o jadea al perseguir.
function makeVoice() {
  if (!SND.ctx) return null;
  const sp = spatial(new V3(0, -50, 0), { vol: 0, rev: 0.5, ref: 1.2, roll: 1.4 });
  const o = SND.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 220;
  const vib = SND.ctx.createOscillator(); vib.frequency.value = 5.1; const vg = gainNode(5); vib.connect(vg); vg.connect(o.frequency); vib.start();
  const f1 = filt('bandpass', 520, 5), f2 = filt('bandpass', 1050, 7); const hum = gainNode(0);
  o.connect(f1); o.connect(f2); f1.connect(hum); f2.connect(hum); hum.connect(sp.input); o.start();
  const br = nsrc('pink', true); const bbp = filt('bandpass', 420, 1.4); const bg = gainNode(0); br.connect(bbp); bbp.connect(bg); bg.connect(sp.input); br.start();
  const gr = SND.ctx.createOscillator(); gr.type = 'sawtooth'; gr.frequency.value = 62; const glp = filt('lowpass', 300); const gg = gainNode(0); gr.connect(glp); glp.connect(gg); gg.connect(sp.input); gr.start();
  sp.gain.gain.value = 1;
  const melody = [0, 3, 2, 0, -1, 0, null, 3, 5, 7, 5, 3, 2, 0, null, -2, -1, 0, 2, 0, -1, -4, -5, null];
  const durs = [.6, .6, .4, .9, .5, 1.3, 1.2, .5, .5, .9, .4, .4, .5, 1.4, 1.5, .5, .5, .5, .7, .5, .6, .8, 1.6, 2.4];
  const lisaOut = gainNode(1.8); lisaOut.connect(sp.input);
  return {
    sp, o, hum, breath: bg, growl: gg, mode: 'off', ni: 0, nt: 0, lisa: false, lt: 1, lisaOut,
    setPos(p) { setPannerPos(sp.panner, p); sp.occ.frequency.setTargetAtTime(occlusionFreq(p), now(), 0.1); },
    // tras dejar la pizza deja de tararear: llora, gime y se ríe a la vez (como Lisa en P.T.), y se oye desde lejos
    setLisa(on) {
      if (this.lisa === on) return; this.lisa = on; const m = this.mode; this.mode = '';
      sp.panner.refDistance = on ? 2.2 : 1.2; sp.panner.rolloffFactor = on ? 1.0 : 1.4; this.setMode(m);
    },
    setMode(m) {
      if (m === this.mode) return; this.mode = m; const t = now();
      this.hum.gain.setTargetAtTime(m === 'hum' && !this.lisa ? 0.32 : 0, t, 0.15);
      this.breath.gain.setTargetAtTime(m === 'chase' ? (this.lisa ? 0.2 : 0.55) : m === 'near' && !this.lisa ? 0.15 : 0, t, 0.1);
      this.growl.gain.setTargetAtTime(0, t, 0.2);
      if (this.lisa) this.lt = Math.min(this.lt, 0.4);
    },
    // una sílaba de voz aguda y quebrada: tono que se desliza, temblor y aire
    syl(t0, d, f0, f1, amp, breath, buzzy) {
      const ctx = SND.ctx, o = ctx.createOscillator(); o.type = buzzy ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f0, t0); o.frequency.linearRampToValueAtTime(f1, t0 + d);
      const j = nsrc('white'); const jl = filt('lowpass', 28); const jg = gainNode(f0 * 0.03); j.connect(jl); jl.connect(jg); jg.connect(o.frequency);
      const h2 = ctx.createOscillator(); h2.frequency.setValueAtTime(f0 * 2, t0); h2.frequency.linearRampToValueAtTime(f1 * 2, t0 + d); const h2g = gainNode(0.14);
      const bp = filt('bandpass', buzzy ? 1400 : 1300, buzzy ? 2.5 : 1.1); const g = gainNode(0);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(amp, t0 + Math.min(0.04, d * 0.3)); g.gain.setValueAtTime(amp * 0.8, t0 + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t0 + d);
      o.connect(bp); h2.connect(h2g); h2g.connect(bp); bp.connect(g); g.connect(this.lisaOut);
      const n = nsrc('pink'); const nb = filt('bandpass', 2300, 1); const ng = gainNode(0); envAD(ng, t0, 0.02, d, amp * breath); n.connect(nb); nb.connect(ng); ng.connect(this.lisaOut);
      o.start(t0); o.stop(t0 + d + 0.02); h2.start(t0); h2.stop(t0 + d + 0.02); j.start(t0, Math.random(), d + 0.05); n.start(t0, Math.random(), d + 0.05);
    },
    phrase(kind, k) {
      let t = now() + 0.02;
      if (kind === 'sob') {            // sollozo: sílabas cortas que caen y una toma de aire
        const n = 3 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) { const d = rnd(0.12, 0.26), f = rnd(1300, 1560) - i * 40; this.syl(t, d, f, f * rnd(0.72, 0.85), k * (1 - i * 0.1), 0.5); t += d + rnd(0.07, 0.17); }
        const n2 = nsrc('pink'); const nb = filt('bandpass', 1800, 1.5); const ng = gainNode(0); envAD(ng, t, 0.06, 0.2, k * 0.45); n2.connect(nb); nb.connect(ng); ng.connect(this.lisaOut); n2.start(t, Math.random(), 0.3); t += 0.3;
      } else if (kind === 'wail') {    // gemido largo que sube y se quiebra
        const d = rnd(0.7, 1.2), f = rnd(1000, 1150); this.syl(t, d * 0.6, f, f * 1.45, k, 0.35); this.syl(t + d * 0.6, d * 0.4, f * 1.45, f * 0.9, k * 0.8, 0.5); t += d;
      } else if (kind === 'laugh') {   // risa entrecortada, medio llanto
        const n = 4 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) { const d = rnd(0.08, 0.13), f = rnd(1250, 1450) - i * 25; this.syl(t, d, f, f * 0.92, k * (0.9 - i * 0.06), 0.9, true); t += d + rnd(0.05, 0.08); }
      } else {                          // gimoteo muy agudo
        for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) { const d = rnd(0.1, 0.18), f = rnd(1500, 1700); this.syl(t, d, f, f * 1.08, k * 0.6, 0.4); t += d + rnd(0.1, 0.2); }
      }
      return t - now();
    },
    update(dt) {
      if (this.lisa) {
        if (this.mode === 'off' || !this.mode) return;
        this.lt -= dt; if (this.lt > 0) return;
        const chase = this.mode === 'chase', r = Math.random();
        const kind = chase ? (r < 0.45 ? 'laugh' : r < 0.8 ? 'sob' : 'wail') : (r < 0.45 ? 'sob' : r < 0.7 ? 'wail' : r < 0.85 ? 'whimper' : 'laugh');
        const len = this.phrase(kind, chase ? 1.0 : 0.75);
        this.lt = len + (chase ? rnd(0.15, 0.6) : rnd(0.8, 2.8));
        return;
      }
      if (this.mode !== 'hum') return;
      this.nt -= dt; if (this.nt > 0) return;
      const n = melody[this.ni % melody.length], d = durs[this.ni % durs.length]; this.ni++;
      this.nt = d;
      const t = now();
      if (n === null) this.hum.gain.setTargetAtTime(0, t, 0.08);
      else { this.hum.gain.setTargetAtTime(0.32, t, 0.06); this.o.frequency.setTargetAtTime(196 * Math.pow(2, n / 12), t, 0.06); }
    },
  };
}

/* --------- música de tensión (sintetizada): la reunión del sótano y las persecuciones ---------
   Graves muy profundos que respiran, notas agudas sueltas y disonantes; en la persecución, un pulso
   rápido de timbales graves y un racimo de cuerdas a semitonos que va subiendo. */
const MUS = { mode: 'off', out: null, layers: {} };
function musInit() {
  if (!SND.ctx || MUS.out) return; const ctx = SND.ctx;
  MUS.out = gainNode(0.2); MUS.out.connect(SND.dry); const rs = gainNode(0.4); MUS.out.connect(rs); rs.connect(SND.rev);
  const layer = () => { const g = gainNode(0); g.connect(MUS.out); return g; };
  // --- base común: dron de Mi muy grave que respira ---
  const base = layer(); MUS.layers.base = base;
  { const lp = filt('lowpass', 260, 1.2); lp.connect(base);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06; const lg = gainNode(140); lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    for (const [f, dt] of [[41.2, -6], [41.2, 7], [82.4, -4], [61.7, 3]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(); }
    const n = nsrc('brown', true), nl = filt('lowpass', 420), ng = gainNode(0.5); n.connect(nl); nl.connect(ng); ng.connect(base); n.start();
    const al = ctx.createOscillator(); al.frequency.value = 0.11; const ag = gainNode(0.3); al.connect(ag); ag.connect(ng.gain); al.start(); }
  // --- la reunión: tritono agudo que flota y notas sueltas ---
  const rit = layer(); MUS.layers.rit = rit;
  { for (const [f, ph] of [[987.8, 0], [1396.9, 0.5]]) {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const v = ctx.createOscillator(); v.frequency.value = 4.8; const vg = gainNode(f * 0.004); v.connect(vg); vg.connect(o.frequency);
      const g = gainNode(0.025); const al = ctx.createOscillator(); al.frequency.value = 0.07 + ph * 0.03; const ag = gainNode(0.022); al.connect(ag); ag.connect(g.gain);
      o.connect(g); g.connect(rit); o.start(); v.start(); al.start(); }
    const mid = filt('lowpass', 900, 0.6), mg = gainNode(0.05); mid.connect(mg); mg.connect(rit);
    for (const f of [307, 366, 482, 622]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = rnd(-10, 10); o.connect(mid); o.start(); }
    const ml = ctx.createOscillator(); ml.frequency.value = 0.045; const mlg = gainNode(0.045); ml.connect(mlg); mlg.connect(mg.gain); ml.start(); }
  // --- persecución: racimo de cuerdas a semitonos con trémolo (el pulso se programa aparte) ---
  const ch = layer(); MUS.layers.chase = ch; MUS.chOsc = [];
  { const bp = filt('lowpass', 2200, 0.8), trem = gainNode(0.06); bp.connect(trem); trem.connect(ch);
    const tl = ctx.createOscillator(); tl.frequency.value = 7.4; const tg = gainNode(0.035); tl.connect(tg); tg.connect(trem.gain); tl.start();
    for (const f of [311.1, 329.6, 349.2, 622.3, 659.3, 698.5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = rnd(-8, 8); o.connect(bp); o.start(); MUS.chOsc.push({ o, f }); } }
  MUS.pulse = layer(); MUS.nextBeat = 0; MUS.beat = 0; MUS.rise = 0;
  setInterval(musTick, 90);
}
// pulso de la persecución: timbal grave cada 0,27 s, con acento cada cuatro
function musTick() {
  if (!SND.ctx || MUS.mode !== 'chase') return; const ctx = SND.ctx, t = now();
  if (MUS.nextBeat < t) MUS.nextBeat = t + 0.05;
  while (MUS.nextBeat < t + 0.25) {
    const tb = MUS.nextBeat, acc = MUS.beat % 4 === 0, vol = acc ? 0.85 : 0.45;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(acc ? 62 : 55, tb); o.frequency.exponentialRampToValueAtTime(36, tb + 0.18);
    const g = gainNode(0); envAD(g, tb, 0.004, 0.22, vol); o.connect(g); g.connect(MUS.pulse); o.start(tb); o.stop(tb + 0.3);
    const n = nsrc('brown'), lp = filt('lowpass', 500), ng = gainNode(0); envAD(ng, tb, 0.002, 0.08, vol * 0.5); n.connect(lp); lp.connect(ng); ng.connect(MUS.pulse); n.start(tb, Math.random(), 0.12);
    MUS.beat++; MUS.nextBeat += 0.27;
  }
  // el racimo sube despacio mientras dura la persecución (hasta un tono)
  MUS.rise = Math.min(1, MUS.rise + 0.09 / 22);
  for (const c of MUS.chOsc) c.o.frequency.setTargetAtTime(c.f * Math.pow(2, MUS.rise * 2 / 12), t, 0.5);
}
function musSet(mode) {
  if (!SND.ctx) return; musInit(); if (MUS.want === mode) return; MUS.want = mode;
  const t = now(), L = MUS.layers, prev = MUS.mode; MUS.mode = mode;
  // con archivos propios: suenan ellos y la música sintetizada de ese momento se calla
  customFade(CUSTOM.foto, mode === 'ritual' ? 0.85 : 0, mode === 'ritual' ? 2500 : 400);
  customFade(CUSTOM.persecucion, mode === 'chase' ? 0.9 : 0, mode === 'chase' ? 300 : 1200);
  if ((mode === 'ritual' && CUSTOM.foto) || (mode === 'chase' && CUSTOM.persecucion)) { for (const g of [L.base, L.rit, L.chase, MUS.pulse]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.3); } MUS.mode = mode + '-custom'; return; }
  const to = (g, v, tc) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, tc); };
  to(L.base, mode === 'off' ? 0 : mode === 'chase' ? 0.5 : 0.42, mode === 'off' ? 1.2 : 0.8);
  to(L.rit, mode === 'ritual' ? 1 : 0, mode === 'ritual' ? 2.0 : 0.5);
  to(L.chase, mode === 'chase' ? 1 : 0, mode === 'chase' ? 0.25 : 1.0);
  to(MUS.pulse, mode === 'chase' ? 1 : 0, mode === 'chase' ? 0.05 : 0.6);
  if (mode === 'chase' && prev !== 'chase') { MUS.rise = 0; MUS.beat = 0; }
}

/* --------- sonidos propios del jugador (opcional) ---------
   Si junto al juego hay una carpeta «sonidos» con susto.mp3, foto.mp3 o persecucion.mp3,
   se usan esos archivos en lugar de los sintetizados. No van dentro del juego: son de cada uno. */
const CUSTOM = {};
(function loadCustomSounds() {
  if (!/^file:|^http:\/\/(localhost|127\.)/.test(location.href)) return;   // solo en la copia local
  for (const k of ['susto', 'foto', 'persecucion']) for (const ext of ['mp3', 'ogg', 'wav', 'm4a']) {
    const a = new Audio(); a.preload = 'auto'; a.loop = k !== 'susto'; a.volume = 0;
    a.addEventListener('canplaythrough', () => { if (!CUSTOM[k]) CUSTOM[k] = a; }, { once: true });
    a.addEventListener('error', () => { }, { once: true });
    a.src = 'sonidos/' + k + '.' + ext;
  }
})();
function customFade(a, to, ms) {
  if (!a) return; clearInterval(a._fi); const from = a.volume, t0 = performance.now();
  if (to > 0 && a.paused) { try { a.play(); } catch (e) { } }
  a._fi = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * u)); if (u >= 1) { clearInterval(a._fi); if (to <= 0) { a.pause(); a.currentTime = 0; } } }, 40);
}
