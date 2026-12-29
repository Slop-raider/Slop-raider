"""Paints what tools/page.mjs wrote down, with Cairo: python3 tools/paint.py shot.json [more.json]"""
import ctypes as C, json, math, re, sys
L = C.CDLL('libcairo.so.2'); P = C.c_void_p; D = C.c_double
for f in ('cairo_image_surface_create', 'cairo_create', 'cairo_get_source'): getattr(L, f).restype = P
def call(name, c, *a): getattr(L, 'cairo_' + name)(P(c), *a)
def nums(*a): return [D(x) for x in a]
class Extents(C.Structure): _fields_ = [(n, D) for n in ('xb', 'yb', 'w', 'h', 'xa', 'ya')]
def color(c, hexa, alpha): call('set_source_rgba', c, *nums(*(int(hexa[i:i+2], 16) / 255 for i in (1, 3, 5)), alpha))
def trace(c, ops):
    for n, *a in ops:
        if n == 'moveTo': call('move_to', c, *nums(*a))
        elif n == 'lineTo': call('line_to', c, *nums(*a))
        elif n == 'quadraticCurveTo':
            x, y, X, Y = a; px, py = D(), D()
            call('get_current_point', c, C.byref(px), C.byref(py)); u, v = px.value, py.value
            call('curve_to', c, *nums(u + (x - u) * 2 / 3, v + (y - v) * 2 / 3, X + (x - X) * 2 / 3, Y + (y - Y) * 2 / 3, X, Y))
        elif n == 'bezierCurveTo': call('curve_to', c, *nums(*a))
        elif n == 'rect': call('rectangle', c, *nums(*a))
        elif n == 'closePath': call('close_path', c)
        elif n == 'ellipse':
            x, y, rx, ry, turn, s, e = a; m = (D * 6)()
            call('get_matrix', c, m)
            call('translate', c, *nums(x, y)); call('rotate', c, D(turn)); call('scale', c, *nums(max(rx, 1e-6), max(ry, 1e-6)))
            call('arc', c, *nums(0, 0, 1, s, min(e, s + 2 * math.pi))); call('set_matrix', c, m)
def render(w, h, ops, sheets, done):
    surface = L.cairo_image_surface_create(0, w, h); c = L.cairo_create(P(surface))
    st = dict(fillStyle='#000000', strokeStyle='#000000', globalAlpha=1, lineWidth=1, font='900 10px x', textAlign='left'); stack = []
    call('select_font_face', c, b'DejaVu Sans', 0, 1)
    caps = {'butt': 0, 'round': 1, 'square': 2}; joins = {'miter': 0, 'round': 1, 'bevel': 2}
    call('new_path', c)
    for n, *a in ops:
        if n in st: st[n] = a[0]
        if n == 'lineWidth': call('set_line_width', c, D(a[0]))
        elif n == 'lineCap': call('set_line_cap', c, caps[a[0]])
        elif n == 'lineJoin': call('set_line_join', c, joins[a[0]])
        elif n in st or n == 'textBaseline': pass
        elif n == 'save': call('save', c); stack.append(dict(st))
        elif n == 'restore': call('restore', c); st = stack.pop()
        elif n == 'setTransform': call('set_matrix', c, (D * 6)(*a))
        elif n in ('translate', 'scale'): call(n, c, *nums(*a))
        elif n == 'rotate': call(n, c, D(a[0]))
        elif n == 'beginPath': call('new_path', c)
        elif n in ('fill', 'stroke', 'clip'):
            if a: call('new_path', c); trace(c, a[0])
            if n != 'clip': color(c, st['fillStyle' if n == 'fill' else 'strokeStyle'], st['globalAlpha'])
            call(n + '_preserve', c)
        elif n == 'clearRect': pass # The page forgets everything before it.
        elif n == 'drawImage':
            i, x, y, *size = a; s = sheets[i]; W, H = size or (s['width'], s['height'])
            if i not in done: done[i] = render(s['width'], s['height'], s['ops'], sheets, done)
            call('save', c); call('translate', c, *nums(x, y)); call('scale', c, *nums(W / s['width'], H / s['height']))
            call('set_source_surface', c, P(done[i]), *nums(0, 0)); call('paint_with_alpha', c, D(st['globalAlpha'])); call('restore', c)
        elif n == 'fillRect': call('new_path', c); trace(c, [['rect', *a]]); color(c, st['fillStyle'], st['globalAlpha']); call('fill', c)
        elif n in ('fillText', 'strokeText'):
            size = float(re.match(r'900 ([\d.]+)px', st['font']).group(1)); words, x, y = a[0].encode(), a[1], a[2]
            call('set_font_size', c, D(size)); e = Extents(); call('text_extents', c, words, C.byref(e))
            call('new_path', c); call('move_to', c, *nums(x - e.xa * {'left': 0, 'center': .5, 'right': 1}[st['textAlign']], y + size * .36))
            call('text_path', c, words); color(c, st['fillStyle' if n == 'fillText' else 'strokeStyle'], st['globalAlpha'])
            call('fill' if n == 'fillText' else 'stroke', c)
        else: trace(c, [[n, *a]])
    return surface
def paint(path):
    shot = json.load(open(path))
    surface = render(shot['width'], shot['height'], shot['ops'], shot.get('sheets', []), {})
    L.cairo_surface_write_to_png(P(surface), (path[:-5] + '.png').encode())
for p in sys.argv[1:]: paint(p)
