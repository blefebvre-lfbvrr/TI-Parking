# Génère la vue de dessus PROPOSÉE (phase 2, à valider) en SVG.
# Toutes les cotes en mm. Origine : coin avant gauche, X vers la droite, Y vers le fond.
import sys
S = 2.2            # pixels par mm
M = 70             # marge du dessin en px
L, W = 500, 350    # socle

def X(x): return M + x * S
def Y(y): return M + 40 + (W - y) * S

out = []
def rect(x0, y0, x1, y1, fill, stroke="none", sw=1, extra=""):
    out.append(f'<rect x="{X(x0):.1f}" y="{Y(y1):.1f}" width="{(x1-x0)*S:.1f}" height="{(y1-y0)*S:.1f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" {extra}/>')
def text(x, y, t, size=12, fill="#222", anchor="middle", weight="normal"):
    out.append(f'<text x="{X(x):.1f}" y="{Y(y):.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}" font-family="DejaVu Sans, sans-serif">{t}</text>')
def line(x0, y0, x1, y1, stroke, sw=1, dash=""):
    d = f'stroke-dasharray="{dash}"' if dash else ""
    out.append(f'<line x1="{X(x0):.1f}" y1="{Y(y0):.1f}" x2="{X(x1):.1f}" y2="{Y(y1):.1f}" stroke="{stroke}" stroke-width="{sw}" {d}/>')

ASPH, WHITE = "#3a3d42", "#f4f4f4"
# Socle
rect(0, 0, L, W, "#d9d4c7", "#6b5a3e", 2)
# Voies et allée (asphalte)
rect(0, 90, 175, 150, ASPH)          # voie d'entrée
rect(0, 175, 175, 235, ASPH)         # voie de sortie
rect(175, 90, 290, 238, ASPH)        # jonction allée côté voies
rect(175, 100, 494, 238, ASPH)       # allée
rect(175, 238, 470, 338, ASPH)       # zone des places
rect(0, 150, 175, 175, "#9aa39a")    # terre-plein central
# Places
places = [("PMR", 175, 250), ("P1", 250, 305), ("P2", 305, 360), ("P3", 360, 415), ("P4", 415, 470)]
for name, x0, x1 in places:
    if name == "PMR":
        rect(x0 + 2, 240, x1 - 2, 336, "#2f6fd6")
    for xl in (x0, x1):
        rect(xl - 1, 238, xl + 1, 338, WHITE)
    rect(x0 + 10, 300, x1 - 10, 304, "#c9c9c9")   # butée de roue
    text((x0 + x1) / 2, 275, name, 15, WHITE, weight="bold")
    text((x0 + x1) / 2, 258, f"{x1-x0} × 100", 10, "#dddddd")
rect(175, 337, 470, 339, WHITE)  # ligne de fond
# Bordures
rect(0, 344, L, W, "#8c8c8c"); rect(494, 0, L, W, "#8c8c8c")
# Ultrason PMR
rect(197, 339, 227, 349, "#0b7285"); text(212, 352, "ultrason PMR", 10, "#0b7285")
# Lignes de rive des voies
for y in (90, 150, 175, 235):
    rect(0, y - 0.8, 175, y + 0.8, WHITE)
# Flèches de sens
text(60, 114, "ENTRÉE  →", 13, WHITE, weight="bold")
text(60, 199, "←  SORTIE", 13, WHITE, weight="bold")
text(380, 160, "→  sens unique  →", 11, "#cfcfcf")
text(380, 220, "←  ←  ←", 11, "#cfcfcf")
# Barrières (pivot X=110) et faisceaux (X=130)
rect(97, 62, 123, 88, "#e8590c"); text(110, 52, "servo entrée", 10, "#e8590c")
rect(108, 88, 112, 148, "#e03131")
rect(97, 237, 123, 263, "#e8590c"); text(110, 268, "servo sortie", 10, "#e8590c")
rect(108, 177, 112, 237, "#e03131")
line(130, 80, 130, 160, "#ff2b2b", 1.5, "4 3")
line(134, 165, 134, 245, "#ff2b2b", 1.5, "4 3")
rect(124, 70, 136, 82, "#2f9e44"); text(150, 72, "LDR", 9, "#2f9e44", "start")
rect(124, 154, 136, 162, "#a07b4f"); rect(128, 163, 140, 171, "#2f9e44")
rect(128, 243, 140, 255, "#a07b4f"); text(144, 250, "laser", 9, "#a07b4f", "start")
# Borne d'entrée
rect(15, 15, 80, 70, "#f8f9fa", "#222", 1.5)
text(47, 50, "borne entrée", 10, weight="bold"); text(47, 37, "RFID · clavier", 9); text(47, 26, "LCD · LED · buzzer", 9)
# Local technique
rect(290, 8, 490, 100, "#f8f9fa", "#222", 2)
text(390, 72, "local technique 200 × 92", 12, weight="bold")
text(390, 52, "Mega + shield · breadboard · NodeMCU", 10)
text(390, 34, "toit amovible ventilé", 10)
# Lignes de découpe des 4 modules
line(250, 0, 250, W, "#c2255c", 2, "10 6"); line(0, 175, L, 175, "#c2255c", 2, "10 6")
for nm, cx, cy in (("Module A", 40, 5), ("Module B", 460, 115), ("Module C", 40, 330), ("Module D", 270, 330)):
    pass
text(225, 6, "A", 14, "#c2255c", weight="bold"); text(262, 6, "B", 14, "#c2255c", weight="bold")
text(225, 180, "C", 14, "#c2255c", weight="bold"); text(262, 180, "D", 14, "#c2255c", weight="bold")
# Cotes
def cote_h(x0, x1, y, t):
    line(x0, y, x1, y, "#555", 1); text((x0 + x1) / 2, y - 6, t, 11, "#333")
def cote_v(y0, y1, x, t):
    line(x, y0, x, y1, "#555", 1)
    out.append(f'<text x="{X(x)-6:.1f}" y="{(Y(y0)+Y(y1))/2:.1f}" font-size="11" fill="#333" text-anchor="middle" font-family="DejaVu Sans" transform="rotate(-90 {X(x)-6:.1f} {(Y(y0)+Y(y1))/2:.1f})">{t}</text>')
cote_h(0, 500, -12, "500"); cote_h(0, 175, -24, "voies 175"); cote_h(175, 470, 362, "5 places : 75 + 4 × 55 = 295")
cote_v(0, 350, -12, "350"); cote_v(90, 150, -24, "60"); cote_v(150, 175, -24, "25"); cote_v(175, 235, -24, "60")
cote_v(100, 238, 500 + 12, "allée 138")

w, h = L * S + 2 * M, W * S + 2 * M + 70
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w:.0f}" height="{h:.0f}"><rect width="100%" height="100%" fill="white"/>' \
      f'<text x="{M}" y="30" font-size="18" font-weight="bold" font-family="DejaVu Sans">Proposition d\'implantation (v0, à valider) — cotes en mm</text>' \
      f'<text x="{M}" y="50" font-size="12" fill="#555" font-family="DejaVu Sans">Pointillés roses : découpe en 4 modules de 250 × 175. Rouge : barrières et faisceaux laser.</text>' \
      + "".join(out) + "</svg>"
open(sys.argv[1], "w").write(svg)
