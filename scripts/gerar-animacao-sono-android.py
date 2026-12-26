# Gera os desenhos das animações do sono na notificação do Android (item 129): a notificação não anima
# sozinha, então cada momento é um vetor pronto e o SonoAnim.java os troca num ViewFlipper.
# Rodar da raiz do repositório: python scripts/gerar-animacao-sono-android.py
import pathlib

RES = pathlib.Path('android/app/src/main/res')
PASSO = 0.08                      # segundos por quadro (o mesmo do SonoAnim.java)
NS = 'xmlns:android="http://schemas.android.com/apk/res/android"'
AVISO = '<!-- Gerado por scripts/gerar-animacao-sono-android.py (item 129). Não editar à mão. -->'

CORPO = 'M73 54H12C7 54 5.5 51 5.5 45.5C5.5 30 16 19 35 18.4C45 18.1 53 18.2 58 18.6C62 18.9 64 20 66.5 20C70 20 73.5 15.5 81 15.5H100C108.5 15.5 113 21 113 31V42C113 46.5 111 49 106.5 49H83C78.5 49 77.5 54 73 54Z'
ORELHA = 'M80 15.8C80 9.5 86.5 8.5 87.5 14.6'
FOCINHO = 'M107.6 24.6L108.3 28'
PATA = 'M57 54C58 48.5 65.5 47.5 68.5 53'
OLHO = 'M85.5 26.5Q90 30.5 94.5 27'
ZS = [('M103 4H109L103 10H109', 106, 7), ('M114 -6H123L114 3H123', 118.5, -1.5)]

def p(t, a, d): return max(0.0, min(1.0, (t - a) / d))
def ease(v): return 2 * v * v if v < .5 else 1 - (-2 * v + 2) ** 2 / 2
def mix(a, b, v): return a + (b - a) * v
def n(v): return ('%.3f' % v).rstrip('0').rstrip('.') or '0'

def traco(d, largura='2.6', alfa=1):
    a = '' if alfa >= 1 else f' android:strokeAlpha="{n(alfa)}"'
    return (f'<path android:pathData="{d}" android:strokeColor="@color/sono_capi" android:strokeWidth="{largura}"'
            f' android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="@android:color/transparent"{a}/>')

def vetor(w, h, vw, vh, corpo, extra=''):
    return (f'<?xml version="1.0" encoding="utf-8"?>\n{AVISO}\n<vector {NS}{extra}\n    android:width="{w}dp" android:height="{h}dp"'
            f' android:viewportWidth="{vw}" android:viewportHeight="{vh}">\n{corpo}\n</vector>\n')

def capivara(sx, sy, graus, olho, zs):
    face = (f'<path android:pathData="M{n(90 - 2.6)} 27a2.6 {n(2.6 * olho)} 0 1 0 5.2 0a2.6 {n(2.6 * olho)} 0 1 0 -5.2 0z" android:fillColor="@color/sono_capi"/>'
            if olho > 0.05 else traco(OLHO))
    c = ['<group android:translateY="10">',
         f'<group android:pivotX="60" android:pivotY="54" android:scaleX="{n(sx)}" android:scaleY="{n(sy)}" android:rotation="{n(graus)}">',
         traco(CORPO), traco(ORELHA), face, traco(FOCINHO), traco(PATA), '</group>']
    for (d, x, y), (alfa, escala) in zip(ZS, zs):
        if alfa > 0.02:
            c += [f'<group android:pivotX="{n(x)}" android:pivotY="{n(y)}" android:scaleX="{n(escala)}" android:scaleY="{n(escala)}">',
                  traco(d, '1.8', alfa), '</group>']
    c.append('</group>')
    return vetor(104, 54, 130, 68, '\n'.join(c))

# Cor do sono: a capivara se acomoda e os dois z entram.
def capi_cor(t):
    s = ease(p(t, .9, .45)) - ease(p(t, 1.35, .45))
    zs = [(p(t, 1.6 + .22 * i, .4), mix(.4, 1, p(t, 1.6 + .22 * i, .4))) for i in range(2)]
    return capivara(1 + .03 * s, 1 - .12 * s, 0, 0, zs)

# Espreguiça: os mesmos trechos do iPhone (SonoWidget.swift), a partir de 0,6 s.
def capi_esp(t):
    u, sx, sy, g = t - .6, 1.0, 1.0, 0.0
    for a, d, x, y, gr in [(0, .33, 1.05, .84, 0), (.33, .42, .95 / 1.05, 1.18 / .84, 0), (.75, .18, 1, 1, -2),
                           (.93, .3, 1.03 / .95, .95 / 1.18, 2), (1.23, .27, 1 / 1.03, 1 / .95, 0)]:
        v = ease(p(u, a, d))
        sx *= mix(1, x, v); sy *= mix(1, y, v); g += gr * v
    zs = [(1 - p(t, .3 + .13 * i, .32), 1 + .9 * p(t, .3 + .13 * i, .32)) for i in range(2)]
    return capivara(sx, sy, g, p(u, .85, .26), zs)

# A onda de cor: nasce no centro do botão e some. None = sem onda nesse quadro.
def onda(t):
    if t <= .6: return None
    cresce = ease(p(t, .6, 1.7))
    alfa = p(t, .6, .5) if t < 1.45 else 1 - p(t, 1.45, .85)
    if alfa <= 0.02: return None
    r = 380 * mix(.05, 1.1, cresce)
    c = (f'<group>\n<clip-path android:pathData="M16 0H312Q328 0 328 16V86Q328 102 312 102H16Q0 102 0 86V16Q0 0 16 0Z"/>\n'
         f'<path android:pathData="M0 0H328V102H0Z" android:fillAlpha="{n(alfa)}">\n<aapt:attr name="android:fillColor">\n'
         f'<gradient android:type="radial" android:centerX="164" android:centerY="82" android:gradientRadius="{n(r)}">\n'
         '<item android:offset="0" android:color="@color/sono_onda_clara"/>\n'
         '<item android:offset="0.5" android:color="@color/sono_botao_texto"/>\n'
         '<item android:offset="0.94" android:color="@color/sono_onda_fim"/>\n'
         '</gradient>\n</aapt:attr>\n</path>\n</group>')
    return vetor(328, 40, 328, 102, c, ' xmlns:aapt="http://schemas.android.com/aapt"')

# O ícone do toque entra girando, com um leve salto.
ICONES = {'lua': 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z', 'ok': 'M5 12.5l4.5 4.5L19 7.5'}
def icone(d, v, cor):
    e = mix(.4, 1.15, v)
    c = (f'<group android:pivotX="12" android:pivotY="12" android:rotation="{n(-120 * (1 - v))}" android:scaleX="{n(e)}" android:scaleY="{n(e)}">\n'
         f'<path android:pathData="{d}" android:strokeColor="@color/{cor}" android:strokeAlpha="{n(v)}" android:strokeWidth="2"'
         ' android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="@android:color/transparent"/>\n</group>')
    return vetor(24, 24, 24, 24, c)

for velho in (RES / 'drawable').glob('sono_an_*.xml'): velho.unlink()
arrays = {}
def serie(nome, fim, desenho):
    vistos, itens = {}, []
    for i in range(int(round(fim / PASSO)) + 1):
        x = desenho(i * PASSO)
        if x is None: itens.append('@null'); continue
        if x not in vistos:
            vistos[x] = f'sono_an_{nome}_{len(vistos)}'
            (RES / 'drawable' / f'{vistos[x]}.xml').write_text(x, encoding='utf-8', newline='\n')
        itens.append('@drawable/' + vistos[x])
    arrays['sono_an_' + nome] = itens

serie('cor_capi', 2.56, capi_cor)
serie('cor_onda', 2.56, onda)
serie('esp_capi', 2.4, capi_esp)
serie('lua', .56, lambda t: icone(ICONES['lua'], p(t, .2, .35), 'ninar_botao_texto'))
serie('ok', .56, lambda t: icone(ICONES['ok'], p(t, .2, .35), 'sono_botao_texto'))
linhas = ['<?xml version="1.0" encoding="utf-8"?>', AVISO, '<resources>']
for nome, itens in arrays.items():
    linhas += [f'    <array name="{nome}">'] + [f'        <item>{i}</item>' for i in itens] + ['    </array>']
(RES / 'values' / 'sono_animacao.xml').write_text('\n'.join(linhas + ['</resources>', '']), encoding='utf-8', newline='\n')
print({k: len(v) for k, v in arrays.items()}, len(list((RES / 'drawable').glob('sono_an_*.xml'))))
