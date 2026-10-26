'use strict';
/* =====================================================================
   BLOQUE 13 — motor: utilidades, texturas, materiales PS1, geometría,
   render a baja resolución con dithering.
   ===================================================================== */
const H = 3.0;            // altura de planta
const TOP = 6;            // última planta con pisos
const V3 = THREE.Vector3;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RNG = mulberry32(1998);
const rnd = (a = 1, b) => b === undefined ? RNG() * a : a + RNG() * (b - a);
const pick = (arr) => arr[Math.floor(RNG() * arr.length)];

/* ---------------------------- texturas ---------------------------- */
function makeTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.userData = { canvas: c, ctx: g };
  return t;
}
function noiseFill(g, w, h, base, amt, chance = 1, rgbJitter = 0) {
  const id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < w * h; i++) {
    if (RNG() > chance) continue;
    const n = (RNG() - 0.5) * amt;
    d[i * 4] = clamp(d[i * 4] + n + (RNG() - .5) * rgbJitter, 0, 255);
    d[i * 4 + 1] = clamp(d[i * 4 + 1] + n + (RNG() - .5) * rgbJitter, 0, 255);
    d[i * 4 + 2] = clamp(d[i * 4 + 2] + n + (RNG() - .5) * rgbJitter, 0, 255);
  }
  g.putImageData(id, 0, 0);
}
function speckle(g, w, h, colors, count, size = 1) {
  for (let i = 0; i < count; i++) { g.fillStyle = pick(colors); g.fillRect(Math.floor(rnd(w)), Math.floor(rnd(h)), size, size); }
}
function stain(g, w, h, color, n, r) {
  for (let i = 0; i < n; i++) {
    const x = rnd(w), y = rnd(h), rr = rnd(r * .4, r);
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }
}
function textTex(w, h, txt, bg, fg, font) {
  return makeTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.font = font || `bold ${Math.floor(h * .7)}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, w / 2, h / 2 + 1);
    noiseFill(g, w, h, 0, 18);
  }, false);
}

const T = {};
function buildTextures() {
  T.terrazo = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#a99c84'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, ['#6e604c', '#d9ccb2', '#7c3a2a', '#4d463c', '#c4b597'], 900);
    speckle(g, w, h, ['#5c5144', '#e6dcc6'], 60, 2);
    g.fillStyle = 'rgba(60,50,40,.35)'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(0, 32, w, 1); g.fillRect(32, 0, 1, h);
    stain(g, w, h, 'rgba(40,30,20,.18)', 3, 18);
    noiseFill(g, w, h, 0, 14);
  });
  T.step = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#8d877c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(230,225,210,.35)'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) { g.beginPath(); let x = rnd(w), y = 0; g.moveTo(x, y); while (y < h) { x += rnd(-6, 6); y += rnd(3, 8); g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = 'rgba(30,25,20,.45)'; g.fillRect(0, 0, w, 3);
    noiseFill(g, w, h, 0, 22);
  });
  T.gotele = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#c9bc9c'; g.fillRect(0, 0, w, h);
    noiseFill(g, w, h, 0, 26);
    speckle(g, w, h, ['#ddd2b8', '#a99b7c'], 700);
    stain(g, w, h, 'rgba(90,70,40,.16)', 4, 22);
  });
  T.zocalo = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#34503e'; g.fillRect(0, 0, w, h);
    noiseFill(g, w, h, 0, 18);
    g.fillStyle = '#22362a'; g.fillRect(0, 0, w, 3);
    g.fillStyle = 'rgba(200,220,200,.08)'; for (let i = 0; i < 6; i++) g.fillRect(0, rnd(h), w, 1);
    stain(g, w, h, 'rgba(10,15,10,.35)', 5, 14);
    speckle(g, w, h, ['#5b6f5e', '#1c2a20'], 120);
  });
  T.ceiling = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#bdb6a6'; g.fillRect(0, 0, w, h);
    noiseFill(g, w, h, 0, 16);
    stain(g, w, h, 'rgba(110,85,40,.25)', 2, 26);
  });
  T.wood = makeTex(32, 64, (g, w, h) => {
    g.fillStyle = '#4e2c18'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x++) { g.fillStyle = `rgba(${20 + rnd(30)},${10 + rnd(15)},5,${rnd(.1, .35)})`; g.fillRect(x, 0, 1, h); }
    g.strokeStyle = '#2e1a0e'; g.lineWidth = 1;
    g.strokeRect(4.5, 5.5, w - 9, 22); g.strokeRect(4.5, 33.5, w - 9, 25);
    g.fillStyle = 'rgba(255,220,170,.12)'; g.fillRect(5, 6, w - 10, 1); g.fillRect(5, 34, w - 10, 1);
    g.fillStyle = '#b8923e'; g.fillRect(w - 6, 31, 3, 3);          // pomo
    g.fillStyle = '#d6b45a'; g.fillRect(w / 2 - 1, 14, 2, 2);     // mirilla
    noiseFill(g, w, h, 0, 14);
  }, false);
  T.woodPlain = makeTex(32, 32, (g, w, h) => {
    g.fillStyle = '#5a3520'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) { g.fillStyle = `rgba(${30 + rnd(30)},${15 + rnd(10)},5,${rnd(.15, .4)})`; g.fillRect(0, y, w, 1); }
    noiseFill(g, w, h, 0, 14);
  });
  T.parquet = makeTex(64, 64, (g, w, h) => {
    for (let y = 0; y < h; y += 8) for (let x = -(y % 16); x < w; x += 32) {
      const s = rnd(-14, 14); g.fillStyle = `rgb(${110 + s},${70 + s * .6},${38 + s * .3})`; g.fillRect(x, y, 32, 8);
      g.fillStyle = 'rgba(30,15,5,.6)'; g.fillRect(x, y, 32, 1); g.fillRect(x, y, 1, 8);
    }
    noiseFill(g, w, h, 0, 16);
    stain(g, w, h, 'rgba(20,10,0,.2)', 3, 20);
  });
  T.wallpaper = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#7d7350'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(40,35,20,.25)'; g.fillRect(x, 0, 2, h); }
    for (let y = 4; y < h; y += 16) for (let x = 8; x < w; x += 16) {
      g.fillStyle = '#9a5a40'; g.fillRect(x - 2, y, 4, 4); g.fillStyle = '#3d5233'; g.fillRect(x - 3, y + 4, 2, 3); g.fillRect(x + 1, y + 4, 2, 3);
    }
    noiseFill(g, w, h, 0, 18);
    stain(g, w, h, 'rgba(60,45,20,.3)', 4, 20);
  });
  T.wallpaper2 = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#6f7a86'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 8; x < w; x += 16) { g.fillStyle = 'rgba(220,225,230,.18)'; g.fillRect(x + 3, y + 2, 3, 3); }
    noiseFill(g, w, h, 0, 18);
    stain(g, w, h, 'rgba(30,30,40,.3)', 4, 22);
  });
  T.tile = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#d9d6cb'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {
      g.fillStyle = '#3c5b8a'; g.fillRect(x + 6, y + 6, 4, 4); g.fillRect(x + 7, y + 3, 2, 10); g.fillRect(x + 3, y + 7, 10, 2);
      g.fillStyle = '#8f8b80'; g.fillRect(x, y, 16, 1); g.fillRect(x, y, 1, 16);
    }
    noiseFill(g, w, h, 0, 14);
    stain(g, w, h, 'rgba(80,70,40,.2)', 3, 16);
  });
  T.metal = makeTex(32, 32, (g, w, h) => { g.fillStyle = '#3a3936'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 24); speckle(g, w, h, ['#6b4a2c'], 40); });
  T.rail = makeTex(16, 16, (g, w, h) => { g.fillStyle = '#26221e'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 20); });
  T.handrail = makeTex(16, 16, (g, w, h) => { g.fillStyle = '#4a2a16'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 20); });
  T.buzones = makeTex(64, 32, (g, w, h) => {
    g.fillStyle = '#6b4c2a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = '#5a3e22'; g.fillRect(x * 8 + 1, y * 8 + 1, 6, 6);
      g.fillStyle = '#140d07'; g.fillRect(x * 8 + 2, y * 8 + 2, 4, 1);
      g.fillStyle = '#d8c79a'; g.fillRect(x * 8 + 2, y * 8 + 5, 3, 1);
    }
    noiseFill(g, w, h, 0, 16);
  }, false);
  T.elevator = makeTex(32, 64, (g, w, h) => {
    g.fillStyle = '#6d6a63'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x++) { g.fillStyle = `rgba(255,255,255,${rnd(.02, .08)})`; g.fillRect(x, 0, 1, h); }
    g.fillStyle = '#26241f'; g.fillRect(w / 2, 0, 1, h);
    g.fillStyle = '#141414'; g.fillRect(w / 2 - 4, 18, 8, 14);
    g.fillStyle = '#e8e2cc'; g.fillRect(6, 38, 20, 10);       // cartel AVERIADO
    g.fillStyle = '#111'; g.fillRect(8, 41, 16, 1); g.fillRect(8, 44, 12, 1);
    noiseFill(g, w, h, 0, 14);
  }, false);
  T.concrete = makeTex(64, 64, (g, w, h) => { g.fillStyle = '#5d5b56'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 30); stain(g, w, h, 'rgba(0,0,0,.25)', 6, 20); });
  T.asphalt = makeTex(64, 64, (g, w, h) => { g.fillStyle = '#2b2a28'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 30); speckle(g, w, h, ['#4a4844'], 200); });
  T.facade = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#6e5a48'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 22);
    for (let y = 6; y < h; y += 30) for (let x = 6; x < w; x += 30) { g.fillStyle = '#0d0f14'; g.fillRect(x, y, 16, 20); g.fillStyle = '#3a2c20'; g.fillRect(x - 1, y + 20, 18, 2); }
  });
  T.fabric = makeTex(32, 32, (g, w, h) => {
    g.fillStyle = '#6d4426'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 4; x < w; x += 8) { g.fillStyle = '#8a5a2e'; g.fillRect(x, y, 4, 4); }
    noiseFill(g, w, h, 0, 20);
  });
  T.sheet = makeTex(32, 32, (g, w, h) => {
    g.fillStyle = '#c8c4b8'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 5) { g.fillStyle = 'rgba(60,55,45,.25)'; g.fillRect(x + rnd(2), 0, 1, h); }
    noiseFill(g, w, h, 0, 16); stain(g, w, h, 'rgba(90,80,50,.2)', 2, 10);
  });
  T.bed = makeTex(32, 32, (g, w, h) => {
    g.fillStyle = '#7a3b34'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(230,200,160,.18)'; g.fillRect(0, y, w, 1); }
    noiseFill(g, w, h, 0, 18);
  });
  T.white = makeTex(8, 8, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); });
  T.dark = makeTex(8, 8, (g, w, h) => { g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 8); });
  T.window = makeTex(32, 32, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#6a3a14'); gr.addColorStop(1, '#1c1410');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    noiseFill(g, w, h, 0, 26);
    g.fillStyle = '#2a2219'; g.fillRect(0, h / 2, w, 1); g.fillRect(w / 2, 0, 1, h);
  }, false);
  T.night = makeTex(32, 32, (g, w, h) => {
    g.fillStyle = '#05070c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1a1d28'; g.fillRect(0, 22, w, 10);
    g.fillStyle = '#d58a3a'; g.fillRect(6, 24, 2, 2); g.fillRect(20, 26, 2, 2);
    g.fillStyle = '#2a2218'; g.fillRect(w / 2, 0, 1, h); g.fillRect(0, h / 2, w, 1);
    noiseFill(g, w, h, 0, 10);
  }, false);
  T.calendar = makeTex(32, 48, (g, w, h) => {
    g.fillStyle = '#e7e0cc'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b02a24'; g.fillRect(0, 0, w, 14);
    g.fillStyle = '#fff'; g.font = 'bold 9px monospace'; g.fillText('1998', 5, 10);
    g.fillStyle = '#333'; for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) g.fillRect(2 + x * 4, 18 + y * 6, 2, 2);
    g.strokeStyle = '#b02a24'; g.strokeRect(13.5, 29.5, 4, 4);
    noiseFill(g, w, h, 0, 16);
  }, false);
  T.note = makeTex(32, 32, (g, w, h) => {
    g.fillStyle = '#e2dac4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3b4a7a'; for (let y = 5; y < h - 3; y += 4) g.fillRect(3, y, w - 6 - rnd(10), 1);
    noiseFill(g, w, h, 0, 14);
  }, false);
  T.pizza = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#b48a55'; g.fillRect(0, 0, w, h);
    noiseFill(g, w, h, 0, 20);
    g.fillStyle = '#a5221c'; g.beginPath(); g.arc(32, 30, 17, 0, 7); g.fill();
    g.fillStyle = '#efe5c8'; g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillText('BELLA', 32, 28); g.fillText('NAPOLI', 32, 38);
    g.fillStyle = '#2e6b34'; g.fillRect(4, 56, 56, 3);
  }, false);
  T.fuse = makeTex(16, 32, (g, w, h) => {
    g.fillStyle = '#e8e4d6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c99a3b'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
    g.fillStyle = '#7a1f16'; g.fillRect(5, 13, 6, 6);
    noiseFill(g, w, h, 0, 14);
  }, false);
  T.panel = makeTex(64, 64, (g, w, h) => {
    g.fillStyle = '#8a8a80'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b2b28'; g.fillRect(6, 10, 52, 22);
    for (let i = 0; i < 6; i++) { g.fillStyle = i < 3 ? '#151515' : '#e6dfcb'; g.fillRect(9 + i * 8, 14, 5, 14); }
    g.fillStyle = '#d7c84a'; g.fillRect(8, 38, 48, 8); g.fillStyle = '#111'; g.fillRect(28, 39, 8, 6);
    g.fillStyle = '#111'; g.font = 'bold 7px monospace'; g.fillText('PELIGRO', 12, 56);
    noiseFill(g, w, h, 0, 18);
  }, false);
  T.grille = makeTex(32, 64, (g, w, h) => {      // puerta del portal (hierro + cristal)
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1d1a16';
    g.fillRect(0, 0, w, 3); g.fillRect(0, h - 10, w, 10); g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
    for (let x = 6; x < w - 3; x += 6) g.fillRect(x, 0, 2, h);
    g.fillRect(0, 30, w, 2);
    g.fillStyle = 'rgba(40,60,80,0)';
  }, false);
  T.lamp = makeTex(16, 16, (g, w, h) => { g.fillStyle = '#f2e3b8'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 20); });
  T.button = makeTex(8, 8, (g, w, h) => { g.fillStyle = '#d27a1e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffcf7a'; g.fillRect(2, 2, 4, 4); });
  T.tvs = makeTex(64, 48, (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); }, false);
  T.party = makeTex(32, 16, (g, w, h) => {
    const cols = ['#c23b2e', '#e0b23a', '#3a7bc2', '#3aa65a', '#b23ac2'];
    for (let i = 0; i < 4; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8 + 8, 0); g.lineTo(i * 8 + 4, 12); g.fill(); }
  }, true);
  T.banner = textTex(128, 16, 'FELICIDADES ANA', '#e9dcc0', '#b0282a', 'bold 12px monospace');
  T.cake = makeTex(32, 16, (g, w, h) => { g.fillStyle = '#e8d9c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#c84a6a'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 2, 4); noiseFill(g, w, h, 0, 14); });
  T.record = makeTex(32, 32, (g, w, h) => { g.fillStyle = '#121212'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a1c1c'; g.fillRect(12, 12, 8, 8); g.fillStyle = '#333'; for (let r = 4; r < 16; r += 3) g.strokeRect(16 - r, 16 - r, r * 2, r * 2); }, false);
  T.photo = makeTex(16, 16, (g, w, h) => { g.fillStyle = '#1e1a14'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a7a5a'; g.fillRect(2, 2, 12, 12); g.fillStyle = '#2b241a'; g.fillRect(5, 4, 6, 6); g.fillRect(4, 10, 8, 4); }, false);
  T.armario = makeTex(32, 64, (g, w, h) => {
    g.fillStyle = '#5c3a22'; g.fillRect(0, 0, w, h);
    for (let y = 4; y < h - 4; y += 3) { g.fillStyle = 'rgba(10,5,0,.55)'; g.fillRect(3, y, w / 2 - 4, 1); g.fillRect(w / 2 + 1, y, w / 2 - 4, 1); }
    g.fillStyle = '#1b100a'; g.fillRect(w / 2 - 1, 0, 2, h);
    g.fillStyle = '#b8923e'; g.fillRect(w / 2 - 3, 32, 1, 3); g.fillRect(w / 2 + 2, 32, 1, 3);
    noiseFill(g, w, h, 0, 14);
  }, false);
  T.mirror = makeTex(16, 16, (g, w, h) => { g.fillStyle = '#2a2a2a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 10); });
  T.sign13 = textTex(32, 16, '13', '#20354f', '#d9e2ec', 'bold 12px monospace');
  T.plateCache = {};
  // portera
  T.bata = makeTex(32, 32, (g, w, h) => {
    g.fillStyle = '#1c2233'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = rnd(w), y = rnd(h); g.fillStyle = pick(['#5c2a2a', '#6a5a3a', '#3a4a5a']); g.fillRect(x, y, 2, 2); g.fillRect(x + 1, y - 1, 1, 1); }
    noiseFill(g, w, h, 0, 16); stain(g, w, h, 'rgba(0,0,0,.4)', 4, 10);
  });
  T.apron = makeTex(16, 32, (g, w, h) => { g.fillStyle = '#5a5649'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(40,30,20,.3)'; g.fillRect(0, y, w, 1); } noiseFill(g, w, h, 0, 18); stain(g, w, h, 'rgba(50,10,5,.5)', 3, 6); }, false);
  T.skin = makeTex(8, 8, (g, w, h) => { g.fillStyle = '#7d7c6c'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 18); });
  T.hair = makeTex(16, 16, (g, w, h) => { g.fillStyle = '#6f6d66'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x++) { g.fillStyle = `rgba(20,20,20,${rnd(.1, .5)})`; g.fillRect(x, 0, 1, h); } });
  T.face = makeTex(32, 32, (g, w, h) => drawFace(g, w, h, false), false);
  T.faceOpen = makeTex(32, 32, (g, w, h) => drawFace(g, w, h, true), false);
  T.street = makeTex(16, 16, (g, w, h) => { g.fillStyle = '#5a5a56'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 26); g.fillStyle = '#3c3c38'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); });
  T.car = makeTex(16, 16, (g, w, h) => { g.fillStyle = '#5a1e1a'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 0, 20); });
}
function drawFace(g, w, h, open) {
  g.fillStyle = '#a19f8c'; g.fillRect(0, 0, w, h);
  noiseFill(g, w, h, 0, 22);
  g.fillStyle = 'rgba(40,40,30,.35)'; g.fillRect(0, 0, w, 3);
  // ojos hundidos
  g.fillStyle = '#060504'; g.fillRect(6, 9, 7, 6); g.fillRect(19, 10, 7, 6);
  g.fillStyle = '#2b2620'; g.fillRect(5, 8, 9, 1); g.fillRect(18, 9, 9, 1); g.fillRect(6, 15, 7, 2); g.fillRect(19, 16, 7, 2);
  g.fillStyle = '#d8d4c4'; g.fillRect(9, 11, 1, 1); g.fillRect(22, 12, 1, 1);
  // nariz
  g.fillStyle = '#6d6a5c'; g.fillRect(15, 14, 2, 6);
  if (open) { // boca abierta demasiado
    g.fillStyle = '#050403'; g.fillRect(9, 21, 14, 10);
    g.fillStyle = '#c9c2a6'; for (let x = 10; x < 22; x += 2) { g.fillRect(x, 21, 1, 2); g.fillRect(x + 1, 29, 1, 2); }
  } else {      // sonrisa demasiado ancha
    g.fillStyle = '#1a1210'; g.fillRect(6, 24, 20, 1); g.fillRect(5, 23, 2, 1); g.fillRect(25, 23, 2, 1);
    g.fillStyle = '#4a2a24'; g.fillRect(8, 25, 16, 1);
  }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
}
function plateTex(txt) {
  if (!T.plateCache[txt]) T.plateCache[txt] = textTex(32, 16, txt, '#b8923e', '#1a1208', 'bold 11px monospace');
  return T.plateCache[txt];
}

/* ---------------------------- materiales PS1 ---------------------------- */
const NL = 8;
const U = {
  ambient: { value: new THREE.Color(0.03, 0.03, 0.04) },
  fogColor: { value: new THREE.Color(0.006, 0.006, 0.009) },
  fogNear: { value: 2.0 }, fogFar: { value: 17 },
  flPos: { value: new V3() }, flDir: { value: new V3(0, 0, -1) },
  flOn: { value: 1 }, flCos1: { value: 0.93 }, flCos2: { value: 0.80 }, flRange: { value: 15 },
  flColor: { value: new THREE.Color(1.0, 0.93, 0.78) },
  lPos: { value: Array.from({ length: NL }, () => new V3()) },
  lCol: { value: Array.from({ length: NL }, () => new THREE.Color(0, 0, 0)) },
  lRange: { value: new Float32Array(NL).fill(0.01) },
  lBand: { value: Array.from({ length: NL }, () => new THREE.Vector2(-1e4, 1e4)) },
  uSnap: { value: new THREE.Vector2(160, 120) },
  uAffine: { value: 0.55 },
  uTime: { value: 0 },
  flShadow: { value: null }, flShadowMat: { value: new THREE.Matrix4() }, flShadowOn: { value: 0 }, flShadowTexel: { value: 1 / 1024 },
};
const PS1_VERT = `
uniform vec2 uSnap;
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUvP; varying vec2 vUvA; varying float vW; varying float vDepth;
void main(){
  vec4 wp = modelMatrix * vec4(position,1.0);
  vWorld = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * wp;
  vec4 cp = projectionMatrix * mv;
  if (cp.w > 0.0) { cp.xy = floor(cp.xy / cp.w * uSnap + 0.5) / uSnap * cp.w; }
  vUvP = uv; vUvA = uv * cp.w; vW = cp.w;
  vDepth = -mv.z;
  gl_Position = cp;
}`;
const PS1_FRAG = `
#define NL ${NL}
#include <packing>
uniform sampler2D flShadow; uniform mat4 flShadowMat; uniform float flShadowOn; uniform float flShadowTexel;
uniform sampler2D map; uniform vec3 color; uniform vec3 emissive; uniform float uAffine; uniform float selfLit; uniform float fogK; uniform float wrapL; uniform float flK;
uniform vec3 ambient; uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
uniform vec3 flPos; uniform vec3 flDir; uniform float flOn; uniform float flCos1; uniform float flCos2; uniform float flRange; uniform vec3 flColor;
uniform vec3 lPos[NL]; uniform vec3 lCol[NL]; uniform float lRange[NL]; uniform vec2 lBand[NL];
varying vec3 vWorld; varying vec3 vNormal; varying vec2 vUvP; varying vec2 vUvA; varying float vW; varying float vDepth;
void main(){
  vec2 uv = mix(vUvP, vUvA / vW, uAffine);
  vec4 tex = texture2D(map, uv);
  if (tex.a < 0.5) discard;
  vec3 base = tex.rgb * color;
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 light = ambient + vec3(selfLit);
  vec3 L = flPos - vWorld; float d = length(L); vec3 ld = L / max(d, 0.001);
  float sd = dot(-ld, flDir);
  float cone = smoothstep(flCos2, flCos1, sd);
  float ring = 1.0 + 0.25 * smoothstep(flCos1 + 0.02, flCos1 + 0.045, sd) - 0.18 * smoothstep(0.985, 0.995, sd);
  float att = clamp(1.0 - d / flRange, 0.0, 1.0); att *= att;
  float nd = dot(n, ld);
  float ndl = mix(max(nd, 0.0) * 0.82 + 0.18 * step(0.0, nd), clamp(nd * 0.5 + 0.5, 0.0, 1.0) * 0.9 + 0.1, wrapL);   // personajes: luz envolvente, sin bordes negros
  // sombra de la linterna (mapa de profundidad desde la propia linterna, 9 muestras)
  float sh = 1.0;
  if (flShadowOn > 0.5 && cone * att > 0.001) {
    vec4 sc = flShadowMat * vec4(vWorld + n * 0.02, 1.0);
    if (sc.w > 0.0) {
      vec3 sp = sc.xyz / sc.w;
      if (sp.x > 0.0 && sp.x < 1.0 && sp.y > 0.0 && sp.y < 1.0 && sp.z < 1.0) {
        float bias = 0.0006 + 0.0025 * (1.0 - clamp(nd, 0.0, 1.0));
        float acc = 0.0;
        for (int sx = -1; sx <= 1; sx++) for (int sy = -1; sy <= 1; sy++) {
          float dpt = unpackRGBAToDepth(texture2D(flShadow, sp.xy + vec2(float(sx), float(sy)) * flShadowTexel * 1.5));
          acc += step(sp.z - bias, dpt);
        }
        sh = 0.2 + 0.8 * (acc / 9.0);   // la sombra de la linterna no llega a negro: si no, el canto de una puerta parece un agujero
      }
    }
  }
  light += flColor * (flOn * cone * att * ndl * ring * 2.2 * sh * flK);
  for (int i = 0; i < NL; i++) {
    vec3 pl = lPos[i] - vWorld; float pd = length(pl);
    float a = clamp(1.0 - pd / lRange[i], 0.0, 1.0); a *= a;
    a *= step(lBand[i].x, vWorld.y) * step(vWorld.y, lBand[i].y);
    float pnd = dot(n, pl / max(pd, 0.001));
    light += lCol[i] * a * mix(max(pnd, 0.0), clamp(pnd * 0.5 + 0.5, 0.0, 1.0), wrapL);
  }
  vec3 col = base * light + base * emissive;
  float f = smoothstep(fogNear, fogFar, vDepth) * fogK;
  col = mix(col, fogColor, f);
  gl_FragColor = vec4(col, 1.0);
}`;
const MATS = [];
function ps1Mat(map, opts = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({
      map: { value: map || T.white },
      color: { value: new THREE.Color(opts.color !== undefined ? opts.color : 0xffffff) },
      emissive: { value: new THREE.Color(opts.emissive !== undefined ? opts.emissive : 0x000000) },
      selfLit: { value: opts.selfLit || 0 },
      fogK: { value: opts.fogK !== undefined ? opts.fogK : 1 },
      wrapL: { value: opts.wrapL || 0 }, flK: { value: opts.flK !== undefined ? opts.flK : 1 },
    }, U),
    vertexShader: PS1_VERT, fragmentShader: PS1_FRAG,
    side: opts.side !== undefined ? opts.side : THREE.FrontSide,
  });
  m.userData.tile = opts.tile || 1;
  MATS.push(m);
  return m;
}
const M = {};
function buildMaterials() {
  M.terrazo = ps1Mat(T.terrazo, { tile: 1.2 });
  M.step = ps1Mat(T.step, { tile: 1.0 });
  M.gotele = ps1Mat(T.gotele, { tile: 1.0 });
  M.zocalo = ps1Mat(T.zocalo, { tile: 1.0 });
  M.ceiling = ps1Mat(T.ceiling, { tile: 1.5 });
  M.woodPlain = ps1Mat(T.woodPlain, { tile: 0.8 });
  M.parquet = ps1Mat(T.parquet, { tile: 1.6 });
  M.wallpaper = ps1Mat(T.wallpaper, { tile: 1.0 });
  M.wallpaper2 = ps1Mat(T.wallpaper2, { tile: 1.0 });
  M.tile = ps1Mat(T.tile, { tile: 0.8 });
  M.metal = ps1Mat(T.metal, { tile: 0.6 });
  M.rail = ps1Mat(T.rail, { tile: 0.5 });
  M.handrail = ps1Mat(T.handrail, { tile: 0.5 });
  M.concrete = ps1Mat(T.concrete, { tile: 1.5 });
  M.asphalt = ps1Mat(T.asphalt, { tile: 2 });
  M.street = ps1Mat(T.street, { tile: 1 });
  M.facade = ps1Mat(T.facade, { tile: 4, emissive: 0x050403 });
  M.fabric = ps1Mat(T.fabric, { tile: 0.5 });
  M.sheet = ps1Mat(T.sheet, { tile: 0.8 });
  M.bed = ps1Mat(T.bed, { tile: 0.8 });
  M.dark = ps1Mat(T.dark);
  M.car = ps1Mat(T.car, { tile: 1 });
  M.window = ps1Mat(T.window, { emissive: 0xffffff, selfLit: 0 });
  M.night = ps1Mat(T.night, { emissive: 0x999999 });
  M.bedCover = ps1Mat(T.sheet, { tile: 0.6, color: 0x7a5a6e });
  M.lampOn = ps1Mat(T.lamp, { emissive: 0xffffff });
  M.lampOff = ps1Mat(T.lamp, { color: 0x555044 });
  M.button = ps1Mat(T.button, { emissive: 0x777777 });
  M.white = ps1Mat(T.white, { color: 0xbab4a6 });
  M.cake = ps1Mat(T.cake, { tile: 0.3 });
  M.party = ps1Mat(T.party, { tile: 0.4, side: THREE.DoubleSide });
  M.flame = ps1Mat(T.white, { color: 0xffb040, emissive: 0xffffff });
  M.mirror = ps1Mat(T.mirror);
  M.skin = ps1Mat(T.skin);
  M.bata = ps1Mat(T.bata);
  M.apron = ps1Mat(T.apron);
  M.hair = ps1Mat(T.hair);
  M.face = ps1Mat(T.face, { emissive: 0x161614 });
  M.eye = ps1Mat(T.white, { color: 0xd8d4c4, emissive: 0x9a968a });
  M.keys = ps1Mat(T.metal, { color: 0xbbbbaa });
}
function fitMat(map, opts) { return ps1Mat(map, Object.assign({ tile: 1 }, opts)); }

/* ---------------------------- geometría ---------------------------- */
// Cada material acumula triángulos en una "batch" estática (una sola malla por material).
const BATCH = new Map();
function bArr(mat) { let a = BATCH.get(mat); if (!a) { a = { p: [], n: [], u: [] }; BATCH.set(mat, a); } return a; }
const CELL = 1.25;
function face(arr, o, Ux, Uy, Uz, Vx, Vy, Vz, nx, ny, nz, uvMode, tile, fit, mtx) {
  const ul = Math.hypot(Ux, Uy, Uz), vl = Math.hypot(Vx, Vy, Vz);
  const su = Math.max(1, Math.ceil(ul / CELL)), sv = Math.max(1, Math.ceil(vl / CELL));
  const P = (a, b) => [o[0] + Ux * a + Vx * b, o[1] + Uy * a + Vy * b, o[2] + Uz * a + Vz * b];
  const UV = (a, b, p) => {
    if (fit) return [fit[0] + (fit[2] - fit[0]) * a, fit[1] + (fit[3] - fit[1]) * b];
    if (uvMode === 0) return [p[2] / tile, p[1] / tile];
    if (uvMode === 1) return [p[0] / tile, p[2] / tile];
    return [p[0] / tile, p[1] / tile];
  };
  let N = [nx, ny, nz];
  if (mtx) { const v = new V3(nx, ny, nz).transformDirection(mtx); N = [v.x, v.y, v.z]; }
  const tmp = new V3();
  for (let i = 0; i < su; i++) for (let j = 0; j < sv; j++) {
    const a0 = i / su, a1 = (i + 1) / su, b0 = j / sv, b1 = (j + 1) / sv;
    const c = [[a0, b0], [a1, b0], [a1, b1], [a0, b0], [a1, b1], [a0, b1]];
    for (const [a, b] of c) {
      let p = P(a, b); const uv = UV(a, b, p);
      if (mtx) { tmp.set(p[0], p[1], p[2]).applyMatrix4(mtx); p = [tmp.x, tmp.y, tmp.z]; }
      arr.p.push(p[0], p[1], p[2]); arr.n.push(N[0], N[1], N[2]); arr.u.push(uv[0], uv[1]);
    }
  }
}
// opts: faces (string of '+x-x+y-y+z-z' to include), fit (uv rect for all faces) or fitFaces {'+z':[...]}, mtx
function boxInto(arr, mat, x0, x1, y0, y1, z0, z1, opts = {}) {
  if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, t = (opts.tile || mat.userData.tile || 1);
  const has = (f) => !opts.faces || opts.faces.includes(f);
  const fitOf = (f) => (opts.fitFaces && opts.fitFaces[f]) || opts.fit || null;
  const mtx = opts.mtx || null;
  if (has('+x')) face(arr, [x1, y0, z1], 0, 0, -dz, 0, dy, 0, 1, 0, 0, 0, t, fitOf('+x'), mtx);
  if (has('-x')) face(arr, [x0, y0, z0], 0, 0, dz, 0, dy, 0, -1, 0, 0, 0, t, fitOf('-x'), mtx);
  if (has('+y')) face(arr, [x0, y1, z1], dx, 0, 0, 0, 0, -dz, 0, 1, 0, 1, t, fitOf('+y'), mtx);
  if (has('-y')) face(arr, [x0, y0, z0], dx, 0, 0, 0, 0, dz, 0, -1, 0, 1, t, fitOf('-y'), mtx);
  if (has('+z')) face(arr, [x0, y0, z1], dx, 0, 0, 0, dy, 0, 0, 0, 1, 2, t, fitOf('+z'), mtx);
  if (has('-z')) face(arr, [x1, y0, z0], -dx, 0, 0, 0, dy, 0, 0, 0, -1, 2, t, fitOf('-z'), mtx);
}
function box(mat, x0, x1, y0, y1, z0, z1, opts) { boxInto(bArr(mat), mat, x0, x1, y0, y1, z0, z1, opts); }
function arrToGeo(a) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2));
  g.computeBoundingSphere();
  return g;
}
// geometría suelta (para objetos móviles), centrada donde indiquen los rangos
function boxGeo(mat, x0, x1, y0, y1, z0, z1, opts) { const a = { p: [], n: [], u: [] }; boxInto(a, mat, x0, x1, y0, y1, z0, z1, opts); return arrToGeo(a); }
function boxMesh(mat, x0, x1, y0, y1, z0, z1, opts) { return new THREE.Mesh(boxGeo(mat, x0, x1, y0, y1, z0, z1, opts), mat); }
function flushBatches(scene) {
  let tris = 0;
  for (const [mat, a] of BATCH) {
    if (!a.p.length) continue;
    const mesh = new THREE.Mesh(arrToGeo(a), mat);
    mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
    scene.add(mesh); tris += a.p.length / 9;
  }
  BATCH.clear();
  return tris;
}

/* ---------------------------- colisiones ---------------------------- */
const COL = [];   // {x0,x1,y0,y1,z0,z1, on:true, los:true, move:true}
function collider(x0, x1, y0, y1, z0, z1, o = {}) {
  if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
  const c = { x0, x1, y0, y1, z0, z1, on: true, los: o.los !== false, move: o.move !== false, tag: o.tag || '' };
  COL.push(c); return c;
}
function solid(mat, x0, x1, y0, y1, z0, z1, opts = {}) { box(mat, x0, x1, y0, y1, z0, z1, opts); return collider(x0, x1, y0, y1, z0, z1, opts); }
// empuja un círculo (x,z,r) fuera de las cajas que se solapan en altura [ya,yb]
function pushOut(p, r, ya, yb) {
  for (let it = 0; it < 3; it++) {
    let moved = false;
    for (const c of COL) {
      if (!c.on || !c.move || c.y1 <= ya || c.y0 >= yb) continue;
      const cx = clamp(p.x, c.x0, c.x1), cz = clamp(p.z, c.z0, c.z1);
      let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
      else { // dentro de la caja: salir por el lado más cercano
        const l = p.x - c.x0, rr = c.x1 - p.x, b = p.z - c.z0, f = c.z1 - p.z, m = Math.min(l, rr, b, f);
        if (m === l) p.x = c.x0 - r; else if (m === rr) p.x = c.x1 + r; else if (m === b) p.z = c.z0 - r; else p.z = c.z1 + r;
      }
      moved = true;
    }
    if (!moved) break;
  }
}
// segmento contra cajas (línea de visión)
function segBlocked(a, b, ignore) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  for (const c of COL) {
    if (!c.on || !c.los || c === ignore) continue;
    let t0 = 0, t1 = 1, ok = true;
    for (const [o, d, mn, mx] of [[a.x, dx, c.x0, c.x1], [a.y, dy, c.y0, c.y1], [a.z, dz, c.z0, c.z1]]) {
      if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { ok = false; break; } }
      else { let ta = (mn - o) / d, tb = (mx - o) / d; if (ta > tb) [ta, tb] = [tb, ta]; t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; } }
    }
    if (ok && t1 > 0.001 && t0 < 0.999) return true;
  }
  return false;
}

/* ---------------------------- render ---------------------------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 4 / 3, 0.05, 140);
camera.rotation.order = 'YXZ';
scene.add(camera);
let RES_H = 480, rt = null;
// estilos gráficos: PS1 (tembloroso), PS2 / Fears to Fathom (nítido, 480p), alta (720p, texturas suavizadas)
const GFX = {
  ps1: { h: 240, snap: true, affine: 0.55, levels: 22, grain: 0.05, smooth: false, texSmooth: false },
  ps2: { h: 1440, snap: false, affine: 0.0, levels: 256, grain: 0.01, smooth: true, texSmooth: true },   // imagen limpia a la resolución de la pantalla
  hd: { h: 720, snap: false, affine: 0.0, levels: 255, grain: 0.02, smooth: true, texSmooth: true },
};
let GFX_MODE = 'ps2';
function applyTexFilter(smooth) {
  const all = Object.values(T).filter(v => v && v.isTexture).concat(Object.values(T.plateCache || {}));
  for (const t of all) {
    const c = t.image, pot = c && (c.width & (c.width - 1)) === 0 && (c.height & (c.height - 1)) === 0;
    t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
    t.minFilter = smooth ? (pot ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter) : THREE.NearestFilter;
    t.generateMipmaps = smooth && pot; t.anisotropy = smooth ? 4 : 1; t.needsUpdate = true;
  }
}
function setGfx(mode) {
  const g = GFX[mode] || GFX.ps2; GFX_MODE = mode;
  RES_H = g.h; U.uAffine.value = g.affine; POST.levels.value = g.levels; POST.grain.value = g.grain;
  if (T.terrazo) applyTexFilter(g.texSmooth);
  resize();
}
const POST = {
  tDiffuse: { value: null }, res: { value: new THREE.Vector2(320, 240) }, time: { value: 0 },
  gamma: { value: 1 }, grain: { value: 0.05 }, fear: { value: 0 }, flash: { value: 0 }, flashCol: { value: new THREE.Color(1, 1, 1) }, levels: { value: 22 },
  glitch: { value: 0 }, tunnel: { value: 0 }, blackA: { value: 0 },
};
const postMat = new THREE.ShaderMaterial({
  uniforms: POST,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
  uniform sampler2D tDiffuse; uniform vec2 res; uniform float time, gamma, grain, fear, flash, levels, glitch, tunnel, blackA; uniform vec3 flashCol;
  varying vec2 vUv;
  float b2(vec2 p){ return mod(2.0*p.x + 3.0*p.y, 4.0); }
  float bayer4(vec2 p){ p = floor(mod(p, 4.0)); return (4.0*b2(mod(p,2.0)) + b2(floor(p/2.0))) / 16.0; }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
  void main(){
    vec2 uv = vUv;
    // tirón horizontal leve cuando hay miedo
    float wob = fear * 0.004 * sin(uv.y * 90.0 + time * 13.0) * step(0.92, hash(vec2(floor(uv.y*res.y*0.25), floor(time*14.0))));
    uv.x += wob;
    // fallo de señal (susto): bandas desgarradas, saltos de imagen
    if (glitch > 0.001) {
      float tt = floor(time * 24.0);
      float row = floor(uv.y * 30.0);
      float tear = step(1.0 - glitch * 0.6, hash(vec2(row, tt))) * (hash(vec2(row, tt + 7.0)) - 0.5) * 0.22 * glitch;
      float big = step(0.8, hash(vec2(floor(uv.y * 5.0), tt + 3.0))) * (hash(vec2(tt, 1.0)) - 0.5) * 0.25 * glitch;
      uv.x += tear + big;
      uv.y += (hash(vec2(tt, 9.0)) - 0.5) * 0.06 * glitch * step(0.75, hash(vec2(tt, 4.0)));
    }
    vec3 c = texture2D(tDiffuse, uv).rgb;
    float abm = max(fear, glitch);
    float ab = (fear * 1.2 + glitch * 16.0) / res.x;
    c.r = mix(c.r, texture2D(tDiffuse, uv + vec2(ab, ab * 0.3 * glitch)).r, abm);
    c.b = mix(c.b, texture2D(tDiffuse, uv - vec2(ab, 0.0)).b, abm);
    c = pow(max(c, 0.0), vec3(1.0 / gamma)) * (0.9 + 0.1*gamma);
    vec2 px = floor(uv * res);
    float n = hash(px + fract(time) * 91.7) - 0.5;
    c += n * (grain + fear * 0.08);
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    c = mix(c, vec3(l), fear * 0.35);
    if (glitch > 0.001) {
      float bar = step(1.0 - glitch * 0.22, hash(vec2(floor(px.y / 3.0), floor(time * 30.0))));
      c = mix(c, vec3(hash(px * 1.7 + fract(time * 3.1) * 50.0)), bar * 0.85);
      c *= 1.0 - glitch * 0.3 * step(0.5, fract(px.y * 0.5));
      c.gb *= 1.0 - glitch * 0.25;
    }
    vec2 q = vUv - 0.5; c *= max(0.0, 1.0 - dot(q, q) * (0.9 + fear * 0.8 + tunnel * 3.2));
    float bd = bayer4(px);
    c = floor(c * levels + bd) / levels;
    c = mix(c, flashCol, flash);
    c *= 1.0 - blackA;
    gl_FragColor = vec4(c, 1.0);
  }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
function resize() {
  const w = window.innerWidth || 800, h = window.innerHeight || 600;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // en vertical (móvil) el ángulo horizontal se quedaba en nada: se fija en unos 74º y se abre el vertical
  camera.fov = w < h ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(37)) / (w / h))) : 72;
  camera.updateProjectionMatrix();
  const g = GFX[GFX_MODE] || GFX.ps2;
  const rh = Math.min(RES_H, Math.max(240, h)), rw = Math.max(160, Math.round(rh * w / h));
  if (rt) rt.dispose();
  const fl = g.smooth ? THREE.LinearFilter : THREE.NearestFilter;
  rt = new THREE.WebGLRenderTarget(rw, rh, { minFilter: fl, magFilter: fl, depthBuffer: true, stencilBuffer: false });
  POST.tDiffuse.value = rt.texture; POST.res.value.set(rw, rh);
  // la rejilla de "temblor" de vértices: media resolución del render
  if (g.snap) U.uSnap.value.set(rw * 0.5, rh * 0.5); else U.uSnap.value.set(1e5, 1e5);
}
window.addEventListener('resize', resize);
// ---- sombra de la linterna ----
const SHADOW_SIZE = 1024;
const shadowRT = new THREE.WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, stencilBuffer: false });
const shadowCam = new THREE.PerspectiveCamera(86, 1, 0.08, 15);
const shadowDepthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
shadowDepthMat.skinning = true;
const SHADOW_HIDE = [];
const SHADOW_BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
let SHADOWS = true;
U.flShadow.value = shadowRT.texture; U.flShadowTexel.value = 1 / SHADOW_SIZE;
function renderShadow() {
  if (!SHADOWS || U.flOn.value <= 0.01) { U.flShadowOn.value = 0; return; }
  shadowCam.position.copy(U.flPos.value);
  shadowCam.lookAt(U.flPos.value.x + U.flDir.value.x, U.flPos.value.y + U.flDir.value.y, U.flPos.value.z + U.flDir.value.z);
  shadowCam.updateMatrixWorld(); shadowCam.updateProjectionMatrix();
  U.flShadowMat.value.multiplyMatrices(SHADOW_BIAS, shadowCam.projectionMatrix).multiply(shadowCam.matrixWorldInverse);
  const vis = SHADOW_HIDE.map(o => o && o.visible); SHADOW_HIDE.forEach(o => { if (o) o.visible = false; });
  scene.overrideMaterial = shadowDepthMat;
  renderer.setClearColor(0xffffff, 1);
  renderer.setRenderTarget(shadowRT); renderer.clear(); renderer.render(scene, shadowCam);
  renderer.setClearColor(0x000000, 1);
  scene.overrideMaterial = null;
  SHADOW_HIDE.forEach((o, i) => { if (o) o.visible = vis[i]; });
  U.flShadowOn.value = 1;
}
function renderFrame() {
  renderShadow();
  renderMirrors();
  renderer.setRenderTarget(rt); renderer.render(scene, camera);
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}
