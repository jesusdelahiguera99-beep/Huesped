/* =====================================================================
   BLOQUE 13 — controles táctiles (móvil, en vertical o apaisado):
   joystick a la izquierda, arrastrar a la derecha para mirar y botones.
   ===================================================================== */
const TOUCH = { on: false, mx: 0, my: 0, run: false };
window.TOUCH = TOUCH;
(function () {
  const coarse = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 0 && 'ontouchstart' in window);
  if (!coarse && !/[?&]touch\b/.test(location.search)) return;
  TOUCH.on = true;
  document.body.classList.add('touch');

  // textos del menú
  const keys = document.querySelector('#menu .keys');
  if (keys) keys.innerHTML = '<b>Joystick</b> (izquierda) moverse · <b>arrastra</b> a la derecha para mirar<br><b>USAR</b> abrir, coger, hablar · <b>LUZ</b> linterna · <b>AGACHAR</b> · <b>CORRER</b> · <b>II</b> pausa';
  const sl = document.querySelector('label[for="sens"]'); if (sl) sl.textContent = 'Sensibilidad';

  const ui = document.createElement('div'); ui.id = 'tc';
  ui.innerHTML = '<div id="tcL"></div><div id="tcR"></div>' +
    '<div id="tcStick"><div id="tcKnob"></div></div>' +
    '<button id="tcUse">USAR</button><button id="tcFl">LUZ</button><button id="tcCr">AGACHAR</button>' +
    '<button id="tcRun">CORRER</button><button id="tcPause">II</button>';
  document.body.appendChild(ui);
  const $t = (id) => document.getElementById(id);
  const stick = $t('tcStick'), knob = $t('tcKnob');
  const key = (code) => { document.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };

  // joystick que aparece donde pones el dedo
  const R = 56; let sid = null, sx = 0, sy = 0;
  const homeStick = () => { stick.classList.remove('on'); stick.style.left = ''; stick.style.top = ''; knob.style.transform = ''; TOUCH.mx = TOUCH.my = 0; };
  $t('tcL').addEventListener('touchstart', (e) => {
    e.preventDefault(); if (sid !== null) return;
    const t = e.changedTouches[0]; sid = t.identifier; sx = t.clientX; sy = t.clientY;
    stick.classList.add('on'); stick.style.left = (sx - 70) + 'px'; stick.style.top = (sy - 70) + 'px';
  }, { passive: false });
  // mirar arrastrando
  let lid = null, lx = 0, ly = 0, lt = 0, lmoved = 0;
  $t('tcR').addEventListener('touchstart', (e) => {
    e.preventDefault(); if (lid !== null) return;
    const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; lt = performance.now(); lmoved = 0;
  }, { passive: false });
  document.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === sid) {
        let dx = t.clientX - sx, dy = t.clientY - sy; const d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        knob.style.transform = `translate(${dx}px,${dy}px)`;
        const m = Math.min(1, d / R), dz = 0.12, k = m < dz ? 0 : (m - dz) / (1 - dz) / (m || 1);
        TOUCH.mx = dx / R * k; TOUCH.my = -dy / R * k;
      } else if (t.identifier === lid && MODE === 'play') {
        const dx = t.clientX - lx, dy = t.clientY - ly; lx = t.clientX; ly = t.clientY; lmoved += Math.abs(dx) + Math.abs(dy);
        const k = 0.0048 * SET.sens;
        P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.35, 1.35);
      }
    }
    if (sid !== null || lid !== null) e.preventDefault();
  }, { passive: false });
  const end = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === sid) { sid = null; homeStick(); }
      if (t.identifier === lid) {
        lid = null;
        // un toque corto sin arrastrar: usar lo que tengas delante
        if (lmoved < 10 && performance.now() - lt < 260 && MODE === 'play' && (ST.best || P.hidden)) { key('KeyE'); TOUCH.usedAt = performance.now(); }
      }
    }
  };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);

  // botones
  const btn = (id, f) => $t(id).addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); f(); }, { passive: false });
  btn('tcUse', () => { key('KeyE'); TOUCH.usedAt = performance.now(); });
  btn('tcFl', () => key('KeyF'));
  btn('tcCr', () => { key('KeyC'); });
  btn('tcRun', () => { TOUCH.run = !TOUCH.run; if (TOUCH.run && P.crouch) P.crouch = false; });
  btn('tcPause', () => { if (MODE === 'play') pauseGame(); });

  // fuera de la partida: tocar cierra notas y completa el texto de las conversaciones
  document.addEventListener('touchend', (e) => {
    if (e.target.closest && e.target.closest('#tc button, .btn, #lock, #dlg .op, input, select')) return;
    if (performance.now() - (TOUCH.usedAt || 0) < 400) return;   // el mismo toque que la abrió
    if (MODE === 'note') key('KeyE');
    else if (MODE === 'dlg' && DLG.node && DLG.typing) key('Space');
  });
  // pantalla completa al empezar (en el móvil se gana mucho espacio)
  const sb = document.getElementById('startBtn');
  if (sb) sb.addEventListener('click', () => { try { const de = document.documentElement; (de.requestFullscreen || de.webkitRequestFullscreen || (() => { })).call(de); } catch (e) { } });

  // estado de los botones
  (function tick() {
    const play = MODE === 'play';
    document.body.classList.toggle('tplay', play);
    if (!play && sid !== null) { sid = null; homeStick(); }
    if (!play) lid = null;
    $t('tcUse').classList.toggle('ready', play && !!(ST.best || P.hidden));
    $t('tcFl').classList.toggle('lit', !!(ST.hasFL && P.fl)); $t('tcFl').style.display = ST.hasFL ? '' : 'none';
    $t('tcCr').classList.toggle('lit', !!P.crouch); $t('tcRun').classList.toggle('lit', TOUCH.run);
    requestAnimationFrame(tick);
  })();
})();
