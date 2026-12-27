"""Plays back what tools/photo.mjs wrote down on a real OpenGL, to see what a browser would show.
It needs an X display with Mesa, such as one from Xvfb: python3 tools/photo.py folder"""
import base64, ctypes as C, glob, json, sys
X = C.CDLL('libX11.so.6'); G = C.CDLL('libGL.so.1')
P = C.c_void_p
X.XOpenDisplay.restype = P; X.XOpenDisplay.argtypes = [C.c_char_p]
X.XDefaultRootWindow.restype = C.c_ulong; X.XDefaultRootWindow.argtypes = [P]
X.XCreateSimpleWindow.restype = C.c_ulong
X.XCreateSimpleWindow.argtypes = [P, C.c_ulong, C.c_int, C.c_int, C.c_uint, C.c_uint, C.c_uint, C.c_ulong, C.c_ulong]
G.glXChooseVisual.restype = P; G.glXChooseVisual.argtypes = [P, C.c_int, P]
G.glXCreateContext.restype = P; G.glXCreateContext.argtypes = [P, P, P, C.c_int]
G.glXMakeCurrent.argtypes = [P, C.c_ulong, P]
d = X.XOpenDisplay(None)
if not d: sys.exit('No display')
visual = G.glXChooseVisual(d, 0, (C.c_int * 16)(4, 8, 8, 9, 8, 10, 8, 12, 24, 0))
context = G.glXCreateContext(d, visual, None, 1)
window = X.XCreateSimpleWindow(d, X.XDefaultRootWindow(d), 0, 0, 64, 64, 0, 0, 0)
G.glXMakeCurrent(d, window, context)

def picture(path):
    shot = json.load(open(path)); w, h = shot['width'], shot['height']; ids = {}; keep = []
    # Draw into a buffer of its own, with four samples per dot like most browsers.
    def target(samples):
        fbo, bufs = C.c_uint(), (C.c_uint * 2)()
        G.glGenFramebuffers(1, C.byref(fbo)); G.glBindFramebuffer(0x8D40, fbo); G.glGenRenderbuffers(2, bufs)
        for b, form, to in ((bufs[0], 0x8058, 0x8CE0), (bufs[1], 0x81A6, 0x8D00)):
            G.glBindRenderbuffer(0x8D41, b); G.glRenderbufferStorageMultisample(0x8D41, samples, form, w, h)
            G.glFramebufferRenderbuffer(0x8D40, to, 0x8D41, b)
        return fbo
    flat = target(0); many = target(4)
    val = lambda a: ids[a['id']] if isinstance(a, dict) and 'id' in a else 0 if a is None else a
    raw = lambda a: base64.b64decode(a['data'])
    def floats(a):
        if isinstance(a, dict): b = raw(a); return (C.c_float * (len(b) // 4)).from_buffer_copy(b), len(b) // 4
        return (C.c_float * len(a))(*a), len(a)
    for name, *a in shot['calls']:
        gl = 'gl' + name[0].upper() + name[1:]
        if name == 'createShader' or name == 'createProgram': pass
        if name == 'createProgram': ids[a[0]['id']] = G.glCreateProgram()
        elif name == 'createShader': ids[a[0]['id']] = None
        elif name in ('createBuffer', 'createVertexArray'):
            n = C.c_uint(); (G.glGenBuffers if name == 'createBuffer' else G.glGenVertexArrays)(1, C.byref(n)); ids[a[0]['id']] = n.value
        elif name == 'shaderSource':
            s = G.glCreateShader(35633 if 'gl_Position' in a[1] else 35632); ids[a[0]['id']] = s
            G.glShaderSource(s, 1, C.byref(C.c_char_p(a[1].encode())), None)
        elif name in ('compileShader', 'linkProgram'):
            o = ids[a[0]['id']]; getattr(G, gl)(o); ok = C.c_int(); log = C.create_string_buffer(4000)
            kind = 'Shader' if name == 'compileShader' else 'Program'
            getattr(G, 'glGet%siv' % kind)(o, 35713 if kind == 'Shader' else 35714, C.byref(ok))
            getattr(G, 'glGet%sInfoLog' % kind)(o, 4000, None, log)
            if log.value or not ok.value: print(kind, ok.value, log.value.decode())
            if not ok.value: sys.exit(1)
        elif name == 'getUniformLocation': ids[a[2]['id']] = G.glGetUniformLocation(ids[a[0]['id']], a[1].encode())
        elif name == 'bufferData': b = raw(a[1]); G.glBufferData(a[0], C.c_ssize_t(len(b)), b, a[2])
        elif name == 'vertexAttribPointer': G.glVertexAttribPointer(a[0], a[1], a[2], int(a[3]), a[4], P(a[5]))
        elif name == 'vertexAttribIPointer': G.glVertexAttribIPointer(a[0], a[1], a[2], a[3], P(a[4]))
        elif name == 'drawElementsInstanced': G.glDrawElementsInstanced(a[0], a[1], a[2], P(a[3]), a[4])
        elif name == 'uniform3fv': f, n = floats(a[1]); G.glUniform3fv(val(a[0]), n // 3, f)
        elif name == 'uniformMatrix4fv': f, n = floats(a[2]); G.glUniformMatrix4fv(val(a[0]), 1, 0, f)
        elif name.startswith('uniform'): getattr(G, gl)(val(a[0]), *[C.c_float(x) for x in a[1:]])
        elif name != 'addEventListener': getattr(G, gl)(*[int(val(x)) for x in a])
    e = G.glGetError()
    if e: print(path, 'GL error', hex(e))
    G.glBindFramebuffer(0x8CA8, many); G.glBindFramebuffer(0x8CA9, flat)
    G.glBlitFramebuffer(0, 0, w, h, 0, 0, w, h, 0x4000, 0x2600)
    G.glBindFramebuffer(0x8CA8, flat); out = C.create_string_buffer(w * h * 4)
    G.glPixelStorei(0x0D05, 1); G.glReadPixels(0, 0, w, h, 0x1908, 0x1401, out)
    open(path[:-5] + '.rgba', 'wb').write(out.raw)

for path in sorted(glob.glob(sys.argv[1] + '/*.json')): picture(path)
