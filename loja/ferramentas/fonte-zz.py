"""Gera ios/App/MamadaWidget/SonoZZ.ttf (item 116) sem bibliotecas de fora.

Cada algarismo, de 0 a 9, é um quadro dos zz; os dois-pontos são vazios. Todos têm a mesma largura (1 em).
O widget mostra o relógio do sistema nesta fonte e recorta só o último algarismo (a unidade dos segundos):
assim o quadro muda a cada segundo, sem o app aberto. Uso: python loja/ferramentas/fonte-zz.py <saida.ttf>
"""
import struct, sys

EM = 1000

def z(x, y, w, h, t):
    """Contorno de um z cheio (sentido horário, y para cima): barra de cima, diagonal e barra de baixo."""
    d = int(t * 1.5)
    return [(x, y + h), (x + w, y + h), (x + w, y + h - t), (x + d, y + t), (x + w, y + t), (x + w, y),
            (x, y), (x, y + t), (x + w - d, y + h - t), (x, y + h - t)]

SMALL = z(80, 80, 330, 360, 90)
BIG = z(500, 430, 450, 500, 110)
FRAMES = [[], [SMALL], [SMALL, BIG], [SMALL, BIG]]
CYCLE = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1]

def glyph(contours):
    if not contours:
        return b''
    pts = [p for c in contours for p in c]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    out = struct.pack('>hhhhh', len(contours), min(xs), min(ys), max(xs), max(ys))
    end = -1
    for c in contours:
        end += len(c)
        out += struct.pack('>H', end)
    out += struct.pack('>H', 0) + bytes([1] * len(pts))   # sem instruções; todos os pontos na curva
    for axis in (0, 1):
        prev = 0
        for p in pts:
            out += struct.pack('>h', p[axis] - prev)
            prev = p[axis]
    return out + b'\0' * (len(out) % 2)

# glifo 0 = .notdef, 1 = espaço, 2 = dois-pontos, 3..12 = algarismos 0..9
glyphs = [b'', b'', b''] + [glyph(FRAMES[CYCLE[d]]) for d in range(10)]
n = len(glyphs)

glyf, loca = b'', [0]
for g in glyphs:
    glyf += g
    loca.append(len(glyf))
loca = b''.join(struct.pack('>H', o // 2) for o in loca)

def lsb(g):
    return struct.unpack('>h', g[2:4])[0] if g else 0

hmtx = b''.join(struct.pack('>Hh', EM, lsb(g)) for g in glyphs)
head = struct.pack('>IIIIHHqqhhhhHHhhh', 0x00010000, 0x00010000, 0, 0x5F0F3CF5, 3, EM, 0, 0,
                   0, 0, 950, 930, 0, 8, 2, 0, 0)
hhea = struct.pack('>IhhhHhhhhhhhhhhhH', 0x00010000, 950, -50, 0, EM, 0, 0, 950, 1, 0, 0, 0, 0, 0, 0, 0, n)
maxp = struct.pack('>IHHHHHHHHHHHHHH', 0x00010000, n, 20, 2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)
os2 = struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHIIhhHHH',
                  4, EM, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0, b'\0' * 10,
                  1, 0, 0, 0, b'SNCA', 0x40, 0x20, 0x3A, 950, -50, 0, 950, 50, 1, 0, 500, 700, 0, 0x20, 0)

# cmap formato 4: espaço (32) -> 1; "0".."9" (48..57) -> 3..12; ":" (58) -> 2
segs = [(32, 32, 1), (48, 57, 3), (58, 58, 2), (0xFFFF, 0xFFFF, 0)]
sc = len(segs)
sr = 2 * 2 ** (sc.bit_length() - 1)
sub = struct.pack('>HHHHHHH', 4, 16 + 8 * sc, 0, 2 * sc, sr, sc.bit_length() - 1, 2 * sc - sr)
sub += b''.join(struct.pack('>H', e) for _, e, _ in segs) + b'\0\0'
sub += b''.join(struct.pack('>H', s) for s, _, _ in segs)
sub += b''.join(struct.pack('>H', (g - s) & 0xFFFF) for s, _, g in segs)
sub += b'\0\0' * sc
cmap = struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub

names = {1: 'SonoZZ', 2: 'Regular', 3: 'SonoZZ 1.0', 4: 'SonoZZ', 5: 'Version 1.0', 6: 'SonoZZ'}
recs, data = b'', b''
for i, s in names.items():
    b = s.encode('utf-16-be')
    recs += struct.pack('>HHHHHH', 3, 1, 0x409, i, len(b), len(data))
    data += b
name = struct.pack('>HHH', 0, len(names), 6 + len(recs)) + recs + data
post = struct.pack('>IIhhIIIII', 0x00030000, 0, -100, 50, 0, 0, 0, 0, 0)

tables = {'OS/2': os2, 'cmap': cmap, 'glyf': glyf, 'head': head, 'hhea': hhea, 'hmtx': hmtx,
          'loca': loca, 'maxp': maxp, 'name': name, 'post': post}

def checksum(b):
    b += b'\0' * (-len(b) % 4)
    return sum(struct.unpack('>%dI' % (len(b) // 4), b)) & 0xFFFFFFFF

k = len(tables)
es = k.bit_length() - 1
font = struct.pack('>IHHHH', 0x00010000, k, 16 * 2 ** es, es, 16 * k - 16 * 2 ** es)
offset, body, where = 12 + 16 * k, b'', {}
for tag in sorted(tables):
    t = tables[tag]
    where[tag] = offset + len(body)
    font += struct.pack('>4sIII', tag.encode(), checksum(t), where[tag], len(t))
    body += t + b'\0' * (-len(t) % 4)
font = bytearray(font + body)
struct.pack_into('>I', font, where['head'] + 8, (0xB1B0AFBA - checksum(bytes(font))) & 0xFFFFFFFF)
open(sys.argv[1], 'wb').write(font)
print(len(font), 'bytes')
