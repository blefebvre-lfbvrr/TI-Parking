"""Paramètres de la maquette (cotes en mm). Repère : origine au coin avant gauche,
X vers la droite (0 -> 500), Y vers le fond (0 -> 350), Z vers le haut.
Toutes les pièces sont générées à partir de ces valeurs : modifier ici, puis relancer
build_maquette.py. Plan validé : MAQUETTE_3D/01_analyse/plan_implantation_v0.png"""

# ---------------- Socle et modules ----------------
L, W = 500.0, 350.0              # socle complet
SEAM_X, SEAM_Y = 250.0, 175.0    # lignes de découpe (4 modules de 250 x 175)
H = 20.0                          # hauteur totale du socle (dessus du plateau)
DECK = 2.4                        # épaisseur du plateau
WALL = 2.0                        # paroi périphérique de chaque module
RIB = 1.6                         # épaisseur des nervures
INLAY = 0.4                       # profondeur des marquages incrustés (2 couches de 0,2)
ARCH_W, ARCH_H = 15.0, 12.0       # passages de câbles dans les nervures (largeur x hauteur)

# Nervures internes de chaque module, en coordonnées globales.
# Placées pour ne pas tomber sous les trous de passage de câbles.
RIBS_X = {"A": [62, 150, 200], "C": [62, 150, 200], "B": [310, 390, 450], "D": [310, 390, 450]}
RIBS_Y = {"A": [60, 120], "B": [85, 130], "C": [215, 290], "D": [230, 290]}

# ---------------- Assemblage ----------------
CLR_SLIDE = 0.20                  # jeu par côté des clés papillon (ajusté par la pièce de test)
KEY_LEN, KEY_END, KEY_NECK = 8.0, 6.0, 3.0   # demi-longueur, demi-largeur aux bouts, au col
KEY_DEPTH = 10.0                  # profondeur de la poche (depuis le dessous)
KEY_H = 9.6                       # hauteur de la clé
BOSS_D, BOSS_W = 10.0, 20.0       # bossage de part et d'autre du joint
KEYS_ON_SEAM_X = [45, 130]        # positions Y des clés sur la découpe X = 250
KEYS_ON_SEAM_Y = [60, 190, 310, 440]  # positions X des clés sur la découpe Y = 175

# ---------------- Bordures vissées (M3) ----------------
CURB_W, CURB_H = 8.0, 6.0
CURBS_BACK = [(0, 125), (125, 192), (232, 375), (375, 492)]   # le long du fond (X)
CURBS_RIGHT = [(0, 87), (87, 262), (262, 342)]                # côté droit (Y)
M3_CLEAR, M3_PILOT, M3_BOSS = 3.4, 2.5, 8.0   # vis M3 autotaraudeuses directement dans le PLA (sans insert)
PILOT_TESTS = (2.4, 2.5, 2.6)              # avant-trous du bloc d essai de vissage

# ---------------- Implantation (plan v0 validé) ----------------
LANE_END = 175.0
LANE_IN = (90.0, 150.0)
ISLAND = (150.0, 175.0)
LANE_OUT = (175.0, 235.0)
PLACES_Y = (238.0, 338.0)
PLACES = [("PMR", 175, 250), ("P1", 250, 305), ("P2", 305, 360), ("P3", 360, 415), ("P4", 415, 470)]
AISLE = (175.0, 492.0, 100.0, 238.0)
JUNCTION = (175.0, 290.0, 90.0, 238.0)
LINE = 2.0                        # largeur des lignes blanches
EDGE_LINE = 1.6                   # lignes de rive des voies

BARRIER_X = 110.0
PIVOT_Z = H + 15.0                # axe du bras : 15 mm au-dessus de la chaussée
ARM_LEN, ARM_SEC = 60.0, 4.0
BEAM_Z = H + 12.0                 # hauteur du faisceau laser

LOCAL = (290.0, 490.0, 8.0, 100.0)        # local technique (x0, x1, y0, y1)
LOCAL_H = 60.0
BORNE = (15.0, 75.0, 15.0, 65.0)
BORNE_H = 80.0

# Butées de roue (pièces séparées à ergots)
STOP_Y = 297.0                    # milieu de la butée
STOP_D, STOP_H = 4.0, 3.0
PEG_D, PEG_HOLE, PEG_L = 2.0, 2.4, 2.0

# Trous de passage de câbles dans le plateau : (nom, x, y, diamètre)
HOLES = [
    ("servo_entree", 110, 70, 10), ("ldr_entree", 130, 76, 8),
    ("terre_plein", 132, 162, 10), ("laser_sortie", 134, 249, 8),
    ("servo_sortie", 110, 255, 10), ("ultrason_pmr", 212, 343.5, 8),
    ("borne", 47, 40, 12),
]
TRAPPE = (330.0, 380.0, 30.0, 70.0)       # ouverture sous le local technique

# Véhicule de référence (à remplacer par les mesures réelles)
CAR = (32.0, 75.0, 30.0)                  # largeur, longueur, hauteur
CAR_FRONT_Y = 309.0
CAR_GROUND = 3.5                          # garde au sol (à mesurer) : doit dépasser la hauteur des butées

# Couleurs (AMS lite) : rôle -> RVB
COLORS = {
    "asphalte": (0.11, 0.115, 0.13), "blanc": (0.92, 0.92, 0.92),
    "bleu": (0.10, 0.33, 0.80), "gris_clair": (0.55, 0.57, 0.56),
    "provisoire": (0.95, 0.55, 0.15), "vehicule": (0.75, 0.10, 0.10),
    "bordure": (0.62, 0.62, 0.62), "cle": (0.85, 0.75, 0.25),
}
BED = 256.0
PLA_DENSITY = 1.24                        # g/cm3
