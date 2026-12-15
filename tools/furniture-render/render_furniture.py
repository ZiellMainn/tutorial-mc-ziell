"""Render gambar furnitur untuk halaman Furniture Catalog (furniture.html).

Hasil: <out_dir>/<id>.webp (256x256, latar transparan, sudut kamera = tampilan item di inventory).

Cara pakai:
  1. Ekstrak jar mod (mis. ziellskills-1.1.15.jar) ke satu folder, cukup assets/ dan data/ziellskills/furniture.json.
  2. Siapkan folder tekstur vanilla (blok minecraft, nama file = nama tekstur, mis. oak_planks.png).
     Bisa diambil dari folder assets/minecraft/textures/block di client.jar Minecraft.
  3. pip install numpy pillow
  4. python render_furniture.py <folder_jar> <folder_tekstur_vanilla> ../../img/furniture [id_furnitur ...]
     Tanpa id = render semua furnitur. Dengan id = hanya furnitur itu (untuk item baru).
  5. Blok bangunan House Shop (house_*):
     python render_furniture.py --house <folder_jar> <folder_tekstur_vanilla> ../../img/house [id_blok ...]
"""
import json, math, os, sys
import numpy as np
from PIL import Image

ARGS = [a for a in sys.argv[1:] if a != '--house']
HOUSE = '--house' in sys.argv
ROOT, VAN, OUT = ARGS[0], ARGS[1], ARGS[2]
ONLY = set(ARGS[3:])
NS = os.path.join(ROOT, 'assets', 'ziellskills')
os.makedirs(OUT, exist_ok=True)

SIZE = 256         # final px
SS = 2              # supersample
YAW, PITCH = math.radians(225), math.radians(30)  # same as model's gui display rotation
SHADE = {'up': 1.0, 'down': 0.5, 'north': 0.8, 'south': 0.8, 'east': 0.6, 'west': 0.6}

_tex = {}
def tex(ref):
    if ref in _tex:
        return _tex[ref]
    ns, path = ref.split(':', 1) if ':' in ref else ('minecraft', ref)
    if ns == 'minecraft':
        p = os.path.join(VAN, path.split('/')[-1] + '.png')
    else:
        p = os.path.join(ROOT, 'assets', ns, 'textures', path + '.png')
    im = Image.open(p).convert('RGBA')
    # animated strips: take first frame
    if im.height > im.width and im.height % im.width == 0 and ns == 'minecraft':
        im = im.crop((0, 0, im.width, im.width))
    a = np.asarray(im).astype(np.float32) / 255.0
    _tex[ref] = a
    return a

def resolve(textures, key):
    seen = 0
    while key.startswith('#') and seen < 10:
        key = textures.get(key[1:], '')
        seen += 1
    return key

def face_corners(f, t, name):
    x1, y1, z1 = f; x2, y2, z2 = t
    # TL, TR, BL in model space (texture top-left, top-right, bottom-left)
    return {
        'north': ((x2, y2, z1), (x1, y2, z1), (x2, y1, z1)),
        'south': ((x1, y2, z2), (x2, y2, z2), (x1, y1, z2)),
        'east':  ((x2, y2, z2), (x2, y2, z1), (x2, y1, z2)),
        'west':  ((x1, y2, z1), (x1, y2, z2), (x1, y1, z1)),
        'up':    ((x1, y2, z1), (x2, y2, z1), (x1, y2, z2)),
        'down':  ((x1, y1, z2), (x2, y1, z2), (x1, y1, z1)),
    }[name]

def default_uv(f, t, name):
    # UV bawaan Minecraft kalau model tidak menulis uv
    x1, y1, z1 = f; x2, y2, z2 = t
    return {
        'north': [16 - x2, 16 - y2, 16 - x1, 16 - y1],
        'south': [x1, 16 - y2, x2, 16 - y1],
        'east':  [16 - z2, 16 - y2, 16 - z1, 16 - y1],
        'west':  [z1, 16 - y2, z2, 16 - y1],
        'up':    [x1, z1, x2, z2],
        'down':  [x1, 16 - z2, x2, 16 - z1],
    }[name]

def rot(p):
    x, y, z = p
    # yaw about Y (MC: positive = counterclockwise seen from above -> use -yaw for right-handed screen)
    c, s = math.cos(YAW), math.sin(YAW)
    x, z = x * c - z * s, x * s + z * c
    c, s = math.cos(PITCH), math.sin(PITCH)
    y, z = y * c - z * s, y * s + z * c
    return x, y, z  # screen x right, y up, z toward viewer

def render(model):
    textures = model.get('textures', {})
    quads = []
    for e in model['elements']:
        fr, to = e['from'], e['to']
        for name, fc in e['faces'].items():
            ref = resolve(textures, fc.get('texture', ''))
            if not ref:
                continue
            uv = fc.get('uv') or default_uv(fr, to, name)
            TL, TR, BL = (rot(p) for p in face_corners(fr, to, name))
            quads.append((TL, TR, BL, uv, ref, SHADE[name]))
    pts = np.array([p for q in quads for p in (q[0], q[1], q[2],
                    tuple(np.add(q[1], np.subtract(q[2], q[0]))))])
    mn, mx = pts.min(0), pts.max(0)
    W = SIZE * SS
    pad = 0.06 * W
    scale = (W - 2 * pad) / max(mx[0] - mn[0], mx[1] - mn[1], 1e-6)
    cx, cy = (mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2
    def scr(p):
        return np.array([(p[0] - cx) * scale + W / 2, W / 2 - (p[1] - cy) * scale, p[2]])
    color = np.zeros((W, W, 3), np.float32)
    alpha = np.zeros((W, W), np.float32)
    zbuf = np.full((W, W), -1e9, np.float32)
    translucent = []
    for TL, TR, BL, uv, ref, sh in quads:
        a, b, c = scr(TL), scr(TR), scr(BL)
        U, V = b - a, c - a
        det = U[0] * V[1] - U[1] * V[0]
        if abs(det) < 1e-6:
            continue
        # back-face cull: normal z = cross(U,V).z sign in screen (y down)
        if det < 0:
            continue
        xs = [a[0], b[0], c[0], b[0] + V[0]]; ys = [a[1], b[1], c[1], b[1] + V[1]]
        x0, x1 = max(int(math.floor(min(xs))), 0), min(int(math.ceil(max(xs))), W)
        y0, y1 = max(int(math.floor(min(ys))), 0), min(int(math.ceil(max(ys))), W)
        if x0 >= x1 or y0 >= y1:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        dx, dy = gx - a[0], gy - a[1]
        s = (dx * V[1] - dy * V[0]) / det
        t = (U[0] * dy - U[1] * dx) / det
        inside = (s >= 0) & (s <= 1) & (t >= 0) & (t <= 1)
        if not inside.any():
            continue
        z = a[2] + s * U[2] + t * V[2]
        T = tex(ref)
        th, tw = T.shape[:2]
        u = uv[0] + s * (uv[2] - uv[0]); v = uv[1] + t * (uv[3] - uv[1])
        ti = np.clip((u / 16 * tw).astype(int), 0, tw - 1)
        tj = np.clip((v / 16 * th).astype(int), 0, th - 1)
        px = T[tj, ti]
        pa = px[..., 3]
        sub = (slice(y0, y1), slice(x0, x1))
        op = inside & (pa >= 0.9) & (z > zbuf[sub])
        if op.any():
            zb = zbuf[sub]; zb[op] = z[op]
            col = color[sub]; col[op] = px[..., :3][op] * sh
            al = alpha[sub]; al[op] = 1.0
        tr = inside & (pa > 0.05) & (pa < 0.9)
        if tr.any():
            translucent.append((float(z[tr].mean()), sub, tr, z, px, sh))
    translucent.sort(key=lambda q: q[0])
    for _, sub, tr, z, px, sh in translucent:
        m = tr & (z > zbuf[sub])
        if not m.any():
            continue
        pa = px[..., 3][m][:, None]
        col = color[sub]; col[m] = col[m] * (1 - pa) + px[..., :3][m] * sh * pa
        al = alpha[sub]; al[m] = al[m] + (1 - al[m]) * pa[:, 0]
    # premultiplied downsample
    pre = np.dstack([color * alpha[..., None], alpha])
    pre = pre.reshape(SIZE, SS, SIZE, SS, 4).mean((1, 3))
    a = pre[..., 3:4]
    rgb = np.where(a > 0, pre[..., :3] / np.maximum(a, 1e-6), 0)
    out = np.dstack([rgb, a]).clip(0, 1)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA')

# Model induk vanilla yang dipakai blok House Shop
def _box(f, t, tx):
    return {'from': f, 'to': t, 'faces': {n: {'texture': tx[n]} for n in SHADE}}
def _tx(top, bottom, side):
    return {'up': top, 'down': bottom, 'north': side, 'south': side, 'east': side, 'west': side}
VANILLA = {
    'block/cube_all': lambda: [_box([0, 0, 0], [16, 16, 16], _tx('#all', '#all', '#all'))],
    'block/cube_column': lambda: [_box([0, 0, 0], [16, 16, 16], _tx('#end', '#end', '#side'))],
    'block/cube_bottom_top': lambda: [_box([0, 0, 0], [16, 16, 16], _tx('#top', '#bottom', '#side'))],
    'block/slab': lambda: [_box([0, 0, 0], [16, 8, 16], _tx('#top', '#bottom', '#side'))],
    'block/stairs': lambda: [_box([0, 0, 0], [16, 8, 16], _tx('#top', '#bottom', '#side')),
                             _box([8, 8, 0], [16, 16, 16], _tx('#top', '#bottom', '#side'))],
}

def load_model(ref):
    """Baca model + gabungkan induknya (parent)."""
    ns, path = ref.split(':', 1) if ':' in ref else ('minecraft', ref)
    if ns == 'minecraft':
        if path not in VANILLA:
            raise ValueError('induk vanilla belum didukung: ' + ref)
        return {'elements': VANILLA[path](), 'textures': {}}
    m = json.load(open(os.path.join(ROOT, 'assets', ns, 'models', path + '.json')))
    if 'parent' in m and m['parent'] != 'minecraft:item/generated':
        base = load_model(m['parent'])
        base['textures'] = {**base.get('textures', {}), **m.get('textures', {})}
        if 'elements' in m:
            base['elements'] = m['elements']
        return base
    return m

def flat_icon(ref):
    """Item gambar datar (item/generated): perbesar pixel art ke tengah kanvas."""
    T = tex(ref)
    im = Image.fromarray((T * 255 + 0.5).astype(np.uint8), 'RGBA')
    box = im.getbbox() or (0, 0, im.width, im.height)
    im = im.crop(box)
    k = max(1, int((SIZE * 0.84) // max(im.width, im.height)))
    im = im.resize((im.width * k, im.height * k), Image.NEAREST)
    out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    out.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2), im)
    return out

def render_item(item_file):
    item = json.load(open(item_file))
    model = load_model(item['model']['model'])
    if 'elements' not in model:
        return flat_icon(model['textures']['layer0'])
    return render(model)

def main_furniture():
    F = json.load(open(os.path.join(ROOT, 'data', 'ziellskills', 'furniture.json')))
    fails = []
    for f in F:
        if ONLY and f['id'] not in ONLY:
            continue
        try:
            img = render_item(os.path.join(NS, 'items', 'furniture', f['id'] + '.json'))
            img.save(os.path.join(OUT, f['id'] + '.webp'), 'WEBP', quality=88, method=6)
        except Exception as ex:
            fails.append((f['id'], repr(ex)))
    print('rendered', len(F) - len(fails) if not ONLY else len(ONLY) - len(fails), 'fails', fails)

# jendela, pintu, pagar baru: model 3D dari blok yang terpasang (ikon 16 px-nya kurang jelas di web)
MODEL3D = ('house_slimwin_', 'house_fanwin_', 'house_picwin_', 'house_picket_', 'house_gate_', 'house_door_french_')

def placed_model(i):
    def mdl(suf):
        return load_model('ziellskills:block/house/' + i + suf)
    if i.startswith('house_gate_'):
        return mdl('_l')
    if not i.startswith('house_door_'):
        return mdl('')
    m, top = mdl('_bottom_left'), mdl('_top_left')
    up = [{**e, 'from': [e['from'][0], e['from'][1] + 16, e['from'][2]], 'to': [e['to'][0], e['to'][1] + 16, e['to'][2]],
           'faces': {n: {**f, 'uv': f.get('uv') or default_uv(e['from'], e['to'], n)} for n, f in e['faces'].items()}} for e in top['elements']]
    return {**m, 'elements': m['elements'] + up}

def render_placed(i):
    global YAW, PITCH
    old = YAW, PITCH
    if i.startswith('house_fanwin_'):      # lengkungannya paling jelas dari depan
        YAW, PITCH = math.radians(180), 0.0
    try:
        return render(placed_model(i))
    finally:
        YAW, PITCH = old

def tex_path(sid):
    m = json.load(open(os.path.join(NS, 'models', 'item', 'sticker', sid + '.json')))
    ref = next(v for k, v in m['textures'].items() if k != 'particle')
    return (ref.split(':')[-1] + '.png').split('/')

def main_house():
    ids = sorted(n[:-5] for n in os.listdir(os.path.join(NS, 'items'))
                 if n.startswith('house_') and n.endswith('.json') and not n.startswith('house_wallpaper_'))
    done, fails = 0, []
    for i in ids:
        if ONLY and i not in ONLY:
            continue
        try:
            (render_placed(i) if i.startswith(MODEL3D) else render_item(os.path.join(NS, 'items', i + '.json'))).save(
                os.path.join(OUT, i + '.webp'), 'WEBP', quality=88, method=6)
            done += 1
        except Exception as ex:
            fails.append((i, repr(ex)))
    # stiker dinding (wallpaper, panel, lis, tanaman rambat): wallpaper = motif penuh 2x2, lainnya = ikon item
    for s in json.load(open(os.path.join(ROOT, 'data', 'ziellskills', 'stickers.json'), encoding='utf-8')):
        i = 'sticker_' + s['id']
        if ONLY and i not in ONLY:
            continue
        if s['group'] == 'paper':
            t = Image.open(os.path.join(NS, 'textures', *tex_path(s['id']))).convert('RGBA')
            two = Image.new('RGBA', (t.width * 2, t.width * 2))
            for a in (0, t.width):
                for b in (0, t.width):
                    two.paste(t.crop((0, 0, t.width, t.width)), (a, b))
            k = max(1, 208 // two.width)
            two = two.resize((two.width * k, two.width * k), Image.NEAREST)
            im = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            im.paste(two, ((SIZE - two.width) // 2, (SIZE - two.height) // 2))
        else:
            im = flat_icon('ziellskills:item/sticker/' + s['id'])
        im.save(os.path.join(OUT, i + '.webp'), 'WEBP', quality=88, method=6)
        done += 1
    print('rendered', done, 'fails', fails)

if HOUSE:
    main_house()
else:
    main_furniture()
