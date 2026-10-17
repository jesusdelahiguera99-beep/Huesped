# Genera b13/src/assets_extra.js: texturas de Higgsfield recortadas + texturas hechas a mano con PIL
import base64, io, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageEnhance, ImageChops

R = 'raw/'
OUT = '../b13/src/assets_extra.js'
PREV = 'prev/'
random.seed(13)
F = '/usr/share/fonts/truetype/'
def font(name, size):
    for p in [F + name]:
        try: return ImageFont.truetype(p, size)
        except Exception: pass
    return ImageFont.load_default()
SANS_B = 'dejavu/DejaVuSans-Bold.ttf'
SANS = 'dejavu/DejaVuSans.ttf'
MONO_B = 'dejavu/DejaVuSansMono-Bold.ttf'
SERIF_I = 'google-fonts/Lora-Italic-Variable.ttf'
SERIF = 'dejavu/DejaVuSerif-Bold.ttf'

def enc(im, size=None, q=82):
    im = im.convert('RGB')
    if size: im = im.resize(size, Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()

def noise(im, amt=18, scale=1):
    w, h = im.size
    n = Image.effect_noise((max(1, w // scale), max(1, h // scale)), amt).resize((w, h)).convert('L')
    n = ImageOps.autocontrast(n)
    return Image.blend(im.convert('RGB'), Image.merge('RGB', (n, n, n)), 0.0) if amt == 0 else ImageChops.add(im.convert('RGB'), Image.merge('RGB', (n, n, n)).point(lambda v: (v - 128) * amt // 100 + 128), 1, -128)

def grime(im, n=40, col=(30, 22, 12), alpha=(10, 50), r=(4, 40)):
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    w, h = im.size
    for _ in range(n):
        x, y, rr = random.uniform(0, w), random.uniform(0, h), random.uniform(*r)
        d.ellipse((x - rr, y - rr * random.uniform(0.4, 1.2), x + rr, y + rr), fill=col + (random.randint(*alpha),))
    ov = ov.filter(ImageFilter.GaussianBlur(6))
    return Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')

def scratches(im, n=60, col=(255, 240, 210), alpha=40):
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    w, h = im.size
    for _ in range(n):
        x, y = random.uniform(0, w), random.uniform(0, h); a = random.uniform(0, math.pi); l = random.uniform(4, 30)
        d.line((x, y, x + math.cos(a) * l, y + math.sin(a) * l), fill=col + (random.randint(alpha // 3, alpha),), width=1)
    return Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')

def brushed(w, h, base, var=14, vertical=False):
    im = Image.new('RGB', (w, h), base)
    px = im.load()
    for i in range(w if vertical else h):
        k = random.randint(-var, var)
        for j in range(h if vertical else w):
            x, y = (i, j) if vertical else (j, i)
            r, g, b = base
            px[x, y] = (max(0, min(255, r + k)), max(0, min(255, g + k)), max(0, min(255, b + k)))
    return im

tex = {}

# ---------------- texturas de Higgsfield (recortes) ----------------
tex['elevator'] = enc(Image.open(R + 'elevdoor.png'), (256, 512))
tex['metaldoor'] = enc(Image.open(R + 'metaldoor.png'), (256, 512))
tex['concrete'] = enc(Image.open(R + 'concrete.png'), (512, 512))
m = Image.open(R + 'meters.png'); w, h = m.size
tex['meters'] = enc(m.crop((int(w * 0.055), int(h * 0.025), int(w * 0.97), int(h * 0.965))), (1024, 512))
c = Image.open(R + 'cardboard.png'); w, h = c.size
tex['cardboard'] = enc(c.crop((int(w * 0.02), int(h * 0.02), int(w * 0.98), int(h * 0.98))), (256, 256))
tex['sofa'] = enc(Image.open(R + 'sofa.png'), (512, 512))
tex['crt'] = enc(Image.open(R + 'crt.png').crop((27, 22, 1177, 877)), (512, 384))
n = Image.open(R + 'nightview.png'); w, h = n.size
nv = n.crop((int(w * 0.045), 0, int(w * 0.94), h))
tex['nightview'] = enc(nv, (720, 820), 80)
p = Image.open(R + 'painting.png'); w, h = p.size
tex['painting'] = enc(p.crop((int(w * 0.01), int(h * 0.01), int(w * 0.99), int(h * 0.99))), (512, 384))
tex['photo'] = enc(Image.open(R + 'photo.png'), (288, 384))

# ---------------- buzones ----------------
SURN = ['García', 'López', 'Martín', 'Sánchez', 'Pérez', 'Gómez', 'Díaz', 'Moreno', 'Muñoz', 'Álvarez', 'Romero', 'Alonso', 'Navarro', 'Torres',
        'Domínguez', 'Vázquez', 'Ramos', 'Serrano', 'Blanco', 'Molina', 'Castro', 'Ortiz', 'Rubio', 'Marín', 'Iglesias', 'Medina']
random.shuffle(SURN)
NAMES = {'6B': 'Pilar Ortega', '2A': 'Fam. Ruiz', '4D': 'M. Sanz', '5C': 'Fdez. Gil', '0C': 'PORTERÍA', '0D': 'COMUNIDAD'}
GONE = {'3C', '5A', '1B'}
COLS, ROWS, CW, CH = 7, 4, 192, 138
bz = Image.new('RGB', (COLS * CW, ROWS * CH), (40, 30, 20))
d = ImageDraw.Draw(bz)
fl_b = font(SANS_B, 21); fl_n = font(SERIF_I, 19); fl_s = font(SANS_B, 11); fl_t = font(MONO_B, 13)
si = 0
for col in range(COLS):
    for row in range(ROWS):
        key = f'{col}{"ABCD"[row]}'
        x0, y0 = col * CW, row * CH
        cell = brushed(CW, CH, (108 + random.randint(-8, 8), 80 + random.randint(-6, 6), 46), 10)
        cd = ImageDraw.Draw(cell)
        cd.line((0, 0, CW, 0), fill=(160, 128, 84), width=3); cd.line((0, 0, 0, CH), fill=(150, 118, 76), width=3)
        cd.line((0, CH - 2, CW, CH - 2), fill=(40, 28, 16), width=4); cd.line((CW - 2, 0, CW - 2, CH), fill=(44, 30, 18), width=4)
        # ranura
        sx0, sx1, sy0, sy1 = 24, CW - 24, 26, 44
        cd.rectangle((sx0 - 3, sy0 - 5, sx1 + 3, sy0 - 1), fill=(150, 118, 72))
        cd.rectangle((sx0, sy0, sx1, sy1), fill=(10, 8, 6)); cd.line((sx0, sy1, sx1, sy1), fill=(70, 52, 30), width=2)
        # portaetiquetas
        lx0, ly0, lx1, ly1 = 16, 70, 124, 112
        cd.rectangle((lx0 - 3, ly0 - 3, lx1 + 3, ly1 + 3), fill=(60, 44, 26))
        paper = (226 + random.randint(-14, 6), 216 + random.randint(-14, 6), 186 + random.randint(-20, 4))
        cd.rectangle((lx0, ly0, lx1, ly1), fill=paper)
        lab = ('BAJO ' + 'ABCD'[row]) if col == 0 else f'{col}º{"ABCD"[row]}'
        cd.text((lx0 + 5, ly0 + 1), lab, font=fl_s if col == 0 else fl_s, fill=(30, 24, 18))
        nm = NAMES.get(key)
        if nm is None:
            nm = SURN[si % len(SURN)]; si += 1
        cd.text((lx0 + 5, ly0 + 15), nm, font=fl_n, fill=(28, 34, 70))
        if key in GONE:   # cinta tapando el nombre
            tape = Image.new('RGBA', (120, 22), (205, 196, 150, 210)); td = ImageDraw.Draw(tape); td.text((10, 3), 'SE MARCHÓ', font=fl_t, fill=(120, 20, 20, 255))
            tape = tape.rotate(random.uniform(-9, 9), expand=True)
            cell.paste(tape, (lx0 - 6, ly0 + 6), tape)
        # cerradura
        kx, ky = CW - 36, 92
        cd.ellipse((kx - 11, ky - 11, kx + 11, ky + 11), fill=(176, 150, 96)); cd.ellipse((kx - 8, ky - 8, kx + 8, ky + 8), fill=(120, 96, 56))
        cd.rectangle((kx - 1, ky - 6, kx + 1, ky + 6), fill=(12, 10, 8))
        for sx, sy in [(8, 8), (CW - 10, 8), (8, CH - 10), (CW - 10, CH - 10)]:
            cd.ellipse((sx - 3, sy - 3, sx + 3, sy + 3), fill=(150, 130, 96))
        if random.random() < 0.18 and key not in NAMES:
            st = Image.new('RGBA', (60, 60), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
            sd.ellipse((2, 2, 58, 58), fill=(240, 236, 226, 255), outline=(190, 20, 30, 255), width=5); sd.line((12, 48, 48, 12), fill=(190, 20, 30, 255), width=5)
            sd.text((13, 22), 'PUBLI', font=fl_s, fill=(30, 30, 30, 255))
            st = st.resize((40, 40))
            cell.paste(st, (CW - 56, 52), st)
        cell = grime(scratches(cell, 30), 8, alpha=(10, 40), r=(6, 26))
        bz.paste(cell, (x0, y0))
bz = grime(bz, 30, alpha=(10, 30), r=(20, 90))
tex['buzones2'] = enc(bz, (1344, 552), 84)

# ---------------- puerta del portal: aluminio bronce + cristal + reja ----------------
W, H = 384, 656
pd = Image.new('RGB', (W, H), (40, 34, 26))
glass = Image.new('RGB', (W, H), (26, 34, 46))
g = ImageDraw.Draw(glass)
for i in range(H):    # degradado y reflejo
    v = int(18 + 22 * (i / H))
    g.line((0, i, W, i), fill=(v, v + 8, v + 22))
for _ in range(6):
    x = random.uniform(-100, W); g.polygon([(x, 0), (x + 40, 0), (x + 140, H), (x + 100, H)], fill=(44, 54, 70))
glass = glass.filter(ImageFilter.GaussianBlur(8))
glass = grime(glass, 50, col=(80, 70, 55), alpha=(10, 45), r=(10, 50))
pd.paste(glass.crop((0, 0, W, H)), (0, 0))
d = ImageDraw.Draw(pd)
fr = (64, 50, 34); frh = (98, 78, 52)
B = 26
d.rectangle((0, 0, W, B), fill=fr); d.rectangle((0, H - 120, W, H), fill=fr); d.rectangle((0, 0, B, H), fill=fr); d.rectangle((W - B, 0, W, H), fill=fr)
d.rectangle((0, 360, W, 380), fill=fr)            # travesaño
for yy in [B, 360, H - 120]: d.line((0, yy, W, yy), fill=frh, width=2)
# placa de patada (latón)
kick = brushed(W - 2 * B, 92, (150, 118, 62), 12)
kick = scratches(kick, 120, col=(220, 190, 120), alpha=70)
pd.paste(kick, (B, H - 106))
# reja de hierro forjado
iron = (16, 14, 12)
for xi in range(5):
    x = B + 24 + xi * (W - 2 * B - 48) / 4
    d.rectangle((x - 4, B, x + 4, H - 120), fill=iron)
for yy in [B + 60, 330, 410, H - 160]:
    d.rectangle((B, yy - 4, W - B, yy + 4), fill=iron)
for xi in range(4):   # volutas
    cx = B + 24 + (xi + 0.5) * (W - 2 * B - 48) / 4
    for cy, s in [(B + 60 + 40, 1), (H - 160 - 40, -1)]:
        d.arc((cx - 30, cy - 34, cx, cy + 4), 200 if s > 0 else 20, 70 if s > 0 else 250, fill=iron, width=6)
        d.arc((cx, cy - 34, cx + 30, cy + 4), 110 if s > 0 else 290, 340 if s > 0 else 160, fill=iron, width=6)
        d.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill=iron)
# aviso de la comunidad pegado en el cristal
notep = Image.new('RGBA', (110, 70), (236, 230, 210, 255)); nd = ImageDraw.Draw(notep)
nd.text((8, 6), 'CIERREN LA', font=font(SANS_B, 12), fill=(20, 20, 20, 255)); nd.text((8, 22), 'PUERTA', font=font(SANS_B, 12), fill=(20, 20, 20, 255))
nd.text((8, 42), 'La Portería', font=font(SERIF_I, 13), fill=(20, 20, 70, 255))
nd.rectangle((40, 0, 70, 6), fill=(220, 210, 160, 230))
notep = notep.rotate(4, expand=True, fillcolor=(0, 0, 0, 0))
pd.paste(notep, (W // 2 - 20, 250), notep)
pd = scratches(pd, 80)
tex['portaldoor'] = enc(pd, (384, 656), 84)

# montante con el número
T2 = Image.new('RGB', (384, 80), (26, 32, 44)); td = ImageDraw.Draw(T2)
td.rectangle((0, 0, 384, 8), fill=fr); td.rectangle((0, 72, 384, 80), fill=fr); td.rectangle((0, 0, 8, 80), fill=fr); td.rectangle((376, 0, 384, 80), fill=fr)
for x in range(40, 384, 60): td.rectangle((x - 3, 8, x + 3, 72), fill=iron)
td.rectangle((150, 14, 234, 66), fill=(210, 200, 170)); td.text((162, 14), '13', font=font(SERIF, 40), fill=(20, 20, 20))
tex['transom'] = enc(grime(T2, 20, col=(90, 80, 60), alpha=(10, 40), r=(6, 20)), (384, 80))

# portero automático
IW, IH = 180, 300
ic = brushed(IW, IH, (168, 168, 160), 10, vertical=True); idr = ImageDraw.Draw(ic)
idr.rectangle((0, 0, IW - 1, IH - 1), outline=(90, 90, 86), width=4)
for yy in range(20, 80, 9):
    for xx in range(40, 140, 9): idr.ellipse((xx - 2, yy - 2, xx + 2, yy + 2), fill=(30, 30, 30))
fl = font(SANS_B, 9)
for r_ in range(12):
    for c_ in range(2):
        k = r_ * 2 + c_
        lab = f'{k // 4 + 1}º{"ABCD"[k % 4]}'
        x = 18 + c_ * 82; y = 92 + r_ * 15
        idr.rectangle((x, y, x + 22, y + 11), fill=(40, 40, 40)); idr.rectangle((x + 2, y + 2, x + 20, y + 9), fill=(120, 120, 116))
        idr.rectangle((x + 28, y, x + 70, y + 11), fill=(230, 226, 205)); idr.text((x + 31, y), lab, font=fl, fill=(20, 20, 20))
idr.text((62, 282), 'PORTERÍA', font=fl, fill=(30, 30, 30))
tex['intercom'] = enc(grime(scratches(ic, 40, col=(255, 255, 255)), 12), (180, 300))

# placa cerámica del número (fachada)
pl = Image.new('RGB', (160, 120), (238, 234, 222)); pdd = ImageDraw.Draw(pl)
pdd.rectangle((4, 4, 156, 116), outline=(30, 60, 140), width=8); pdd.rectangle((14, 14, 146, 106), outline=(30, 60, 140), width=2)
pdd.text((44, 18), '13', font=font(SERIF, 64), fill=(30, 60, 140))
tex['plaque'] = enc(grime(pl, 10, alpha=(10, 30)), (160, 120))

# ---------------- cuadro de punto de cruz (portería) ----------------
SW, SH = 520, 390
cloth = Image.new('RGB', (SW, SH), (232, 224, 200)); cdr = ImageDraw.Draw(cloth)
for x in range(0, SW, 4): cdr.line((x, 0, x, SH), fill=(220, 210, 184))
for y in range(0, SH, 4): cdr.line((0, y, SW, y), fill=(220, 210, 184))
cell = 6
def xstitch(dr, cx, cy, col):
    dr.line((cx, cy, cx + cell - 1, cy + cell - 1), fill=col, width=2); dr.line((cx + cell - 1, cy, cx, cy + cell - 1), fill=col, width=2)
def stitch_text(txt, y, fsize, col):
    tmp = Image.new('L', (400, 40), 0); tdd = ImageDraw.Draw(tmp); f_ = font(SANS_B, fsize)
    tw = tdd.textlength(txt, font=f_); tdd.text((0, 0), txt, font=f_, fill=255)
    tmp = tmp.crop((0, 0, int(tw) + 2, fsize + 6))
    gw, gh = tmp.size; x0 = (SW - gw * cell) // 2
    px = tmp.load()
    for j in range(gh):
        for i in range(gw):
            if px[i, j] > 110: xstitch(cdr, x0 + i * cell, y + j * cell, col)
stitch_text('BENDICE', 60, 13, (150, 28, 34))
stitch_text('SEÑOR', 150, 13, (150, 28, 34))
stitch_text('ESTA CASA', 240, 11, (40, 90, 50))
# cenefa
for i in range(0, SW // cell):
    for j in [3, 4, SH // cell - 5, SH // cell - 4]:
        if (i + j) % 4 < 2: xstitch(cdr, i * cell, j * cell, (40, 90, 50))
for j in range(0, SH // cell):
    for i in [3, 4, SW // cell - 5, SW // cell - 4]:
        if (i + j) % 4 < 2: xstitch(cdr, i * cell, j * cell, (40, 90, 50))
for cx, cy in [(60, 330), (440, 330), (60, 40), (440, 40)]:
    for (dx, dy) in [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)]: xstitch(cdr, cx + dx * cell, cy + dy * cell, (170, 40, 60))
cloth = grime(cloth, 40, col=(120, 90, 40), alpha=(8, 30), r=(20, 80))
# marco de madera
fw = 34
frame = Image.new('RGB', (SW + 2 * fw, SH + 2 * fw), (70, 44, 24)); fdr = ImageDraw.Draw(frame)
for k in range(fw):
    v = int(70 + 30 * math.sin(k / fw * math.pi))
    fdr.rectangle((k, k, SW + 2 * fw - 1 - k, SH + 2 * fw - 1 - k), outline=(v, int(v * 0.64), int(v * 0.34)))
frame.paste(cloth, (fw, fw))
tex['sampler'] = enc(scratches(frame, 60, col=(200, 170, 120)), (512, 400))

# ---------------- retrato de Rosario (sepia, ovalado) ----------------
im = Image.open(R + 'portera_ref.png').convert('L'); w, h = im.size
por = im.crop((int(w * 0.3), int(h * 0.02), int(w * 0.7), int(h * 0.33)))
por = ImageEnhance.Contrast(por).enhance(1.35)
pw_, ph_ = 300, 400
por = por.resize((pw_, int(por.size[1] * pw_ / por.size[0])))
por = por.crop((0, 0, pw_, ph_)) if por.size[1] >= ph_ else por.resize((pw_, ph_))
sep = ImageOps.colorize(por, (40, 24, 12), (232, 210, 170))
sep = noise(sep, 22)
mask = Image.new('L', (pw_, ph_), 0); ImageDraw.Draw(mask).ellipse((22, 18, pw_ - 22, ph_ - 18), fill=255); mask = mask.filter(ImageFilter.GaussianBlur(10))
card = Image.new('RGB', (pw_, ph_), (214, 200, 168))
card = grime(card, 30, col=(140, 110, 60), alpha=(10, 40))
card.paste(sep, (0, 0), mask)
cd = ImageDraw.Draw(card); cd.text((96, ph_ - 26), 'Rosario, 1962', font=font(SERIF_I, 18), fill=(70, 50, 30))
card = grime(card, 25, col=(120, 90, 50), alpha=(10, 35), r=(4, 20))
fw = 26
fr2 = Image.new('RGB', (pw_ + 2 * fw, ph_ + 2 * fw), (30, 20, 14)); fdr = ImageDraw.Draw(fr2)
for k in range(fw):
    v = int(30 + 34 * math.sin(k / fw * math.pi)); fdr.rectangle((k, k, pw_ + 2 * fw - 1 - k, ph_ + 2 * fw - 1 - k), outline=(v, int(v * 0.7), int(v * 0.5)))
fr2.paste(card, (fw, fw))
# (retrato de Rosario descartado)

# ---------------- hoja de lengua de suegra y maceta ----------------
lw, lh = 64, 256
leaf = Image.new('RGB', (lw, lh), (40, 80, 40)); ld = ImageDraw.Draw(leaf)
for y in range(0, lh, 6):
    k = random.randint(-6, 6)
    ld.line((0, y, lw, y + random.randint(-3, 3)), fill=(70 + k, 110 + k, 60 + k), width=random.randint(1, 3))
ld.rectangle((0, 0, 5, lh), fill=(176, 160, 70)); ld.rectangle((lw - 6, 0, lw, lh), fill=(176, 160, 70))
leaf = noise(leaf, 12)
tex['leaf'] = enc(leaf, (64, 256))
pot = Image.new('RGB', (256, 128), (70, 92, 74)); pdr = ImageDraw.Draw(pot)
for y in range(128):
    v = int(12 * math.sin(y / 9)); pdr.line((0, y, 256, y), fill=(66 + v, 88 + v, 70 + v))
pdr.rectangle((0, 0, 256, 14), fill=(150, 120, 80)); pdr.rectangle((0, 20, 256, 26), fill=(40, 52, 42))
for x in range(0, 256, 32): pdr.ellipse((x + 6, 56, x + 26, 76), outline=(190, 170, 110), width=2)
pot = grime(pot, 20, col=(30, 26, 20), alpha=(10, 40), r=(6, 20))
tex['pot'] = enc(pot, (256, 128))

# ---------------- cama: nogal, cabecero tallado y colcha de ganchillo ----------------
def walnut(w, h, seed=3):
    rnd_ = random.Random(seed)
    # fibras: ruido por columnas estirado en vertical
    base = Image.new('L', (w, 6)); bp = base.load()
    for x in range(w):
        for y in range(6): bp[x, y] = int(128 + rnd_.gauss(0, 38))
    fib = base.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.8))
    fine = Image.effect_noise((w, max(1, h // 12)), 40).resize((w, h), Image.BICUBIC)
    fib = ImageChops.blend(fib, fine, 0.3)
    # ondulación suave de la veta
    fp = fib.load(); out = Image.new('L', (w, h)); op = out.load()
    for y in range(h):
        sh = int(4 * math.sin(y / h * 6.283 * 2 + seed) + 2 * math.sin(y / h * 6.283 * 5))
        for x in range(w): op[x, y] = fp[(x + sh) % w, y]
    col = ImageOps.colorize(out, (40, 22, 12), (150, 98, 58))
    return noise(col, 8)
wal = walnut(256, 256)
tex['walnut'] = enc(wal, (256, 256))
# cabecero: marco con moldura y panel central con arco
HW, HH = 512, 256
hb = walnut(HW, HH, 7)
hd = ImageDraw.Draw(hb, 'RGBA')
def bevel(box_, w_=6, hi=(255, 220, 170, 60), lo=(0, 0, 0, 110)):
    x0, y0, x1, y1 = box_
    for k in range(w_):
        hd.line((x0 + k, y0 + k, x1 - k, y0 + k), fill=hi); hd.line((x0 + k, y0 + k, x0 + k, y1 - k), fill=hi)
        hd.line((x0 + k, y1 - k, x1 - k, y1 - k), fill=lo); hd.line((x1 - k, y0 + k, x1 - k, y1 - k), fill=lo)
bevel((0, 0, HW - 1, HH - 1), 10)
for bx in [(30, 40, 150, 220), (362, 40, 482, 220)]:
    hd.rectangle(bx, fill=(0, 0, 0, 40)); bevel(bx, 5, lo=(255, 220, 170, 50), hi=(0, 0, 0, 100))
hd.rounded_rectangle((176, 30, 336, 226), 60, fill=(0, 0, 0, 50))
hd.rounded_rectangle((176, 30, 336, 226), 60, outline=(0, 0, 0, 120), width=5)
hd.rounded_rectangle((182, 36, 330, 220), 54, outline=(255, 220, 170, 50), width=3)
for cx, cy in [(256, 110)]:   # flor tallada
    for a in range(8):
        ang = a / 8 * 6.283; hd.ellipse((cx + math.cos(ang) * 22 - 12, cy + math.sin(ang) * 22 - 12, cx + math.cos(ang) * 22 + 12, cy + math.sin(ang) * 22 + 12), outline=(0, 0, 0, 110), width=3)
    hd.ellipse((cx - 10, cy - 10, cx + 10, cy + 10), fill=(0, 0, 0, 70))
hb = scratches(hb, 60, col=(200, 160, 110), alpha=35)
tex['headboard'] = enc(hb, (512, 256))
# colcha de ganchillo color crudo sobre sábana granate
CS = 512; M_ = 64
col_ = Image.new('RGB', (CS, CS), (92, 24, 28)); cd_ = ImageDraw.Draw(col_)
thread = (226, 214, 186); shade = (176, 160, 130)
for gy in range(CS // M_):
    for gx in range(CS // M_):
        cx, cy = gx * M_ + M_ / 2, gy * M_ + M_ / 2
        cd_.rectangle((gx * M_ + 1, gy * M_ + 1, gx * M_ + M_ - 2, gy * M_ + M_ - 2), outline=thread, width=3)
        cd_.ellipse((cx - 27, cy - 27, cx + 27, cy + 27), outline=thread, width=5)
        for a in range(12):
            ang = a / 12 * 6.283
            cd_.line((cx + math.cos(ang) * 8, cy + math.sin(ang) * 8, cx + math.cos(ang) * 25, cy + math.sin(ang) * 25), fill=thread, width=4)
        cd_.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=thread)
        cd_.ellipse((cx - 4, cy - 4, cx + 4, cy + 4), fill=shade)
        for (dx, dy) in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
            ex, ey = cx + dx * 28, cy + dy * 28; cd_.ellipse((ex - 5, ey - 5, ex + 5, ey + 5), fill=thread)
col_ = col_.filter(ImageFilter.GaussianBlur(0.7))
col_ = noise(col_, 14)
col_ = grime(col_, 20, col=(90, 70, 40), alpha=(8, 26), r=(20, 80))
tex['colcha'] = enc(col_, (512, 512))

# ---------------- aparador: cajones arriba, dos puertas con cuarterones, tiradores de latón ----------------
AW, AH = 640, 280
ap = walnut(AW, AH, 11); ad = ImageDraw.Draw(ap, 'RGBA')
def bev(b, w_=5, inset=False):
    x0, y0, x1, y1 = b; hi, lo = (255, 220, 170, 55), (0, 0, 0, 115)
    if inset: hi, lo = lo, hi
    for k in range(w_):
        ad.line((x0 + k, y0 + k, x1 - k, y0 + k), fill=hi); ad.line((x0 + k, y0 + k, x0 + k, y1 - k), fill=hi)
        ad.line((x0 + k, y1 - k, x1 - k, y1 - k), fill=lo); ad.line((x1 - k, y0 + k, x1 - k, y1 - k), fill=lo)
def handle(cx, cy, w_=34):
    ad.rounded_rectangle((cx - w_ // 2, cy - 4, cx + w_ // 2, cy + 4), 4, fill=(176, 140, 70, 255)); ad.line((cx - w_ // 2 + 3, cy - 2, cx + w_ // 2 - 3, cy - 2), fill=(240, 210, 140, 255), width=2)
    for ex in (cx - w_ // 2 - 2, cx + w_ // 2 + 2): ad.ellipse((ex - 5, cy - 5, ex + 5, cy + 5), fill=(150, 116, 56, 255))
bev((0, 0, AW - 1, AH - 1), 8)
for i in range(3):   # cajones
    x0 = 14 + i * 206; b = (x0, 14, x0 + 198, 70); ad.rectangle(b, fill=(0, 0, 0, 25)); bev(b, 4); handle(x0 + 99, 42)
for i in range(2):   # puertas
    x0 = 14 + i * 310; b = (x0, 80, x0 + 302, 266); bev(b, 4)
    ib = (x0 + 26, 100, x0 + 276, 246); ad.rectangle(ib, fill=(0, 0, 0, 35)); bev(ib, 5, inset=True)
    ad.rounded_rectangle((x0 + 50, 118, x0 + 252, 228), 30, outline=(0, 0, 0, 90), width=3)
    kx = x0 + (286 if i == 0 else 16); ad.ellipse((kx - 6, 166, kx + 6, 178), fill=(170, 136, 66, 255)); ad.rectangle((kx - 1, 170, kx + 1, 176), fill=(20, 12, 6, 255))
ap = scratches(ap, 90, col=(210, 170, 120), alpha=40)
ap = grime(ap, 20, col=(20, 10, 4), alpha=(8, 30), r=(10, 50))
tex['aparador'] = enc(ap, (640, 280))

# ---------------- pilas: blíster de 4 y cuerpo de la pila ----------------
cw_, ch_ = 200, 320
card = Image.new('RGB', (cw_, ch_), (196, 30, 36)); cdd = ImageDraw.Draw(card)
cdd.rectangle((0, 0, cw_, 70), fill=(240, 196, 40)); cdd.ellipse((cw_ / 2 - 14, 18, cw_ / 2 + 14, 40), fill=(60, 50, 40))
cdd.polygon([(0, 70), (cw_, 70), (cw_, 96), (0, 120)], fill=(240, 196, 40))
cdd.text((16, 230), 'PILAS', font=font(SANS_B, 28), fill=(255, 255, 255)); cdd.text((16, 262), 'ALCALINAS', font=font(SANS_B, 22), fill=(255, 255, 255))
cdd.text((16, 292), 'LR6 · AA · 1,5 V', font=font(SANS_B, 14), fill=(255, 230, 120))
cdd.rounded_rectangle((20, 112, cw_ - 20, 222), 10, fill=(230, 226, 220))
card = grime(noise(card, 8), 10, alpha=(6, 20))
tex['battcard'] = enc(card, (200, 320))
bb = Image.new('RGB', (128, 64), (20, 20, 22)); bd = ImageDraw.Draw(bb)
bd.rectangle((0, 0, 30, 64), fill=(212, 170, 50)); bd.rectangle((30, 0, 34, 64), fill=(120, 90, 20))
bd.text((44, 22), '1,5V', font=font(SANS_B, 16), fill=(220, 200, 150)); bd.rectangle((118, 0, 128, 64), fill=(170, 170, 170))
tex['battery'] = enc(noise(bb, 6), (128, 64))

# ---------------- cara de la portera en el espejo del 4ºD ----------------
im = Image.open(R + 'portera_ref.png').convert('RGB'); w, h = im.size
fc = im.crop((int(w * 0.36), int(h * 0.035), int(w * 0.64), int(h * 0.245)))
fc = fc.resize((230, 307), Image.LANCZOS)
fc = ImageEnhance.Contrast(fc).enhance(1.3); fc = ImageEnhance.Brightness(fc).enhance(0.75)
MW, MH = 420, 400
bg = noise(Image.new('RGB', (MW, MH), (44, 45, 47)), 8)
mask = Image.new('L', fc.size, 0); ImageDraw.Draw(mask).ellipse((18, 10, 212, 297), fill=255); mask = mask.filter(ImageFilter.GaussianBlur(22))
bg.paste(fc, ((MW - 230) // 2 + 20, (MH - 307) // 2 + 10), mask)
fc = bg
tex['mirrorface'] = enc(noise(fc, 6), (420, 400))

js = '/* texturas añadidas (Higgsfield + hechas a mano con gen_extra.py) */\nObject.assign(ASSET_DATA.tex, {\n' + ',\n'.join(f'  {k}: "{v}"' for k, v in tex.items()) + '\n});\n'
open(OUT, 'w').write(js)
import os
os.makedirs(PREV, exist_ok=True)
for k in ['mirrorface', 'aparador', 'battcard', 'battery', 'walnut', 'headboard', 'colcha', 'buzones2', 'portaldoor', 'transom', 'intercom', 'plaque', 'sampler', 'leaf', 'pot']:
    raw = base64.b64decode(tex[k].split(',')[1]); open(PREV + k + '.jpg', 'wb').write(raw)
print('ok', len(js))
