"""Renders recorded Canvas 2D JSON scenes to PNG using libcairo."""
import ctypes as C, json, math, re, sys

L = C.CDLL('libcairo.so.2')
P = C.c_void_p
D = C.c_double
for fn in (
    'cairo_image_surface_create',
    'cairo_create',
    'cairo_pattern_create_linear',
    'cairo_pattern_create_radial',
):
    getattr(L, fn).restype = P

def call(name, c, *a):
    getattr(L, 'cairo_' + name)(P(c), *a)

def nums(*a):
    return [D(x) for x in a]

class Extents(C.Structure):
    _fields_ = [(n, D) for n in ('xb', 'yb', 'w', 'h', 'xa', 'ya')]

def parse_color(val, alpha=1.0):
    if not isinstance(val, str):
        return (0.0, 0.0, 0.0, alpha)
    val = val.strip()
    if val.startswith('#'):
        h = val[1:]
        if len(h) == 3:
            h = ''.join(ch * 2 for ch in h)
        r = int(h[0:2], 16) / 255.0
        g = int(h[2:4], 16) / 255.0
        b = int(h[4:6], 16) / 255.0
        return (r, g, b, alpha)
    m = re.match(r'rgba?\(([^)]+)\)', val)
    if m:
        parts = [float(p.strip()) for p in m.group(1).split(',')]
        a = parts[3] if len(parts) > 3 else 1.0
        return (parts[0] / 255.0, parts[1] / 255.0, parts[2] / 255.0, a * alpha)
    return (0.0, 0.0, 0.0, alpha)

def apply_style(c, style, alpha):
    if isinstance(style, dict) and style.get('kind') in ('linear', 'radial'):
        if style['kind'] == 'linear':
            pat = L.cairo_pattern_create_linear(*nums(*style['args']))
        else:
            pat = L.cairo_pattern_create_radial(*nums(*style['args']))
        for stop, col in style['stops']:
            r, g, b, a = parse_color(col, alpha)
            L.cairo_pattern_add_color_stop_rgba(P(pat), D(stop), D(r), D(g), D(b), D(a))
        L.cairo_set_source(P(c), P(pat))
        L.cairo_pattern_destroy(P(pat))
    else:
        r, g, b, a = parse_color(style, alpha)
        call('set_source_rgba', c, D(r), D(g), D(b), D(a))

def render(w, h, ops, layers=(), done=None):
    done = {} if done is None else done
    surface = L.cairo_image_surface_create(0, int(w), int(h))
    c = L.cairo_create(P(surface))
    st = dict(
        fillStyle='#000000',
        strokeStyle='#000000',
        globalAlpha=1.0,
        lineWidth=1.0,
        font='700 12px sans-serif',
        textAlign='left',
        textBaseline='alphabetic',
    )
    stack = []
    caps = {'butt': 0, 'round': 1, 'square': 2}
    joins = {'miter': 0, 'round': 1, 'bevel': 2}
    call('select_font_face', c, b'DejaVu Sans', 0, 1)

    for op in ops:
        n, *a = op
        if n in st:
            st[n] = a[0]
            if n == 'lineWidth':
                call('set_line_width', c, D(a[0]))
            continue
        if n == 'globalCompositeOperation':
            call('set_operator', c, {'source-over': 2, 'lighter': 12, 'screen': 15, 'multiply': 14, 'destination-out': 8}[a[0]])
        elif n == 'lineCap':
            call('set_line_cap', c, caps.get(a[0], 0))
        elif n == 'lineJoin':
            call('set_line_join', c, joins.get(a[0], 0))
        elif n == 'setLineDash':
            arr = a[0]
            if arr:
                dashes = (D * len(arr))(*arr)
                L.cairo_set_dash(P(c), dashes, len(arr), D(0))
            else:
                L.cairo_set_dash(P(c), None, 0, D(0))
        elif n == 'save':
            call('save', c)
            stack.append(dict(st))
        elif n == 'restore':
            call('restore', c)
            st = stack.pop()
        elif n == 'setTransform':
            call('set_matrix', c, (D * 6)(*a))
        elif n == 'translate':
            call('translate', c, *nums(*a))
        elif n == 'scale':
            call('scale', c, *nums(*a))
        elif n == 'rotate':
            call('rotate', c, D(a[0]))
        elif n == 'beginPath':
            call('new_path', c)
        elif n == 'moveTo':
            call('move_to', c, *nums(*a))
        elif n == 'lineTo':
            call('line_to', c, *nums(*a))
        elif n == 'quadraticCurveTo':
            x, y, X, Y = a
            px, py = D(), D()
            call('get_current_point', c, C.byref(px), C.byref(py))
            u, v = px.value, py.value
            call('curve_to', c, *nums(u + (x - u) * 2 / 3, v + (y - v) * 2 / 3, X + (x - X) * 2 / 3, Y + (y - Y) * 2 / 3, X, Y))
        elif n == 'bezierCurveTo':
            call('curve_to', c, *nums(*a))
        elif n == 'rect':
            call('rectangle', c, *nums(*a))
        elif n == 'drawImage':
            i, x, y, dw, dh = a[:5]
            if i not in done:
                done[i] = render(layers[i]['width'], layers[i]['height'], layers[i]['ops'], layers, done)
            call('save', c)
            call('translate', c, *nums(x, y))
            call('scale', c, *nums(dw / layers[i]['width'], dh / layers[i]['height']))
            call('set_source_surface', c, P(done[i]), D(0), D(0))
            call('paint_with_alpha', c, D(st['globalAlpha']))
            call('restore', c)
        elif n == 'clearRect':
            call('save', c)
            call('set_operator', c, 0)
            call('new_path', c)
            call('rectangle', c, *nums(*a))
            call('fill', c)
            call('restore', c)
        elif n == 'clip':
            call('clip_preserve', c)
        elif n == 'closePath':
            call('close_path', c)
        elif n == 'arc':
            x, y, r, s, e = a[:5]
            call('arc_negative' if len(a) > 5 and a[5] else 'arc', c, *nums(x, y, r, s, e))
        elif n == 'ellipse':
            x, y, rx, ry, turn, s, e = a
            m = (D * 6)()
            call('get_matrix', c, m)
            call('translate', c, *nums(x, y))
            call('rotate', c, D(turn))
            call('scale', c, *nums(max(rx, 1e-6), max(ry, 1e-6)))
            call('arc', c, *nums(0, 0, 1, s, min(e, s + 2 * math.pi)))
            call('set_matrix', c, m)
        elif n == 'fill':
            apply_style(c, st['fillStyle'], st['globalAlpha'])
            call('fill_preserve', c)
        elif n == 'stroke':
            apply_style(c, st['strokeStyle'], st['globalAlpha'])
            call('stroke_preserve', c)
        elif n == 'fillRect':
            call('new_path', c)
            call('rectangle', c, *nums(*a))
            apply_style(c, st['fillStyle'], st['globalAlpha'])
            call('fill', c)
        elif n == 'strokeRect':
            call('new_path', c)
            call('rectangle', c, *nums(*a))
            apply_style(c, st['strokeStyle'], st['globalAlpha'])
            call('stroke', c)
        elif n in ('fillText', 'strokeText'):
            m = re.search(r'([\d.]+)px', st['font'])
            size = float(m.group(1)) if m else 12.0
            serif = 'Georgia' in st['font'] or 'serif' in st['font'] and 'sans-serif' not in st['font']
            bold = 1 if any(k in st['font'] for k in ('700', '800', '900', 'bold')) else 0
            call('select_font_face', c, b'DejaVu Serif' if serif else b'DejaVu Sans', 1 if 'italic' in st['font'] else 0, bold)
            call('set_font_size', c, D(size))
            words = str(a[0]).encode('utf-8')
            x, y = a[1], a[2]
            ext = Extents()
            call('text_extents', c, words, C.byref(ext))
            dx = {'left': 0.0, 'center': 0.5, 'right': 1.0}.get(st['textAlign'], 0.0)
            dy = {'middle': 0.36, 'top': 0.85, 'bottom': -0.1}.get(st['textBaseline'], 0.0)
            call('new_path', c)
            call('move_to', c, *nums(x - ext.xa * dx, y + size * dy))
            call('text_path', c, words)
            apply_style(c, st['fillStyle' if n == 'fillText' else 'strokeStyle'], st['globalAlpha'])
            call('fill' if n == 'fillText' else 'stroke', c)
    return surface

for path in sys.argv[1:]:
    shot = json.load(open(path))
    surf = render(shot['width'], shot['height'], shot['ops'], shot.get('layers', ()))
    L.cairo_surface_write_to_png(P(surf), (path[:-5] + '.png').encode('utf-8'))
