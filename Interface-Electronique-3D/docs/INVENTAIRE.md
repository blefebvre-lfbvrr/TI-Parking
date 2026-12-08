# Inventaire des composants

_Généré automatiquement depuis `src/data/` le 08/12/2026 (`npm run docs`). Ne pas modifier à la main._

| Composant | Référence | Statut réf. | Catégorie | Alimentation | Logique | Broches utilisées | Câbles |
|---|---|---|---|---|---|---|---|
| Arduino Mega 2560 | Arduino Mega 2560 R3 (ou compatible) | Déduit (une seule source) | Commande centrale | 5 V par l’USB-B (chargeur 5 V 2 A d’après le plan) ou 7-12 V sur le jack | 5 V (niveau haut ≈ 5 V) | 28 / 88 | 16 |
| Grove Mega Shield | Shield Grove pour Mega (Seeed Studio), version exacte inconnue | À vérifier | Commande centrale | 5 V de la Mega par les broches empilées | 5 V (simple prolongement des broches de la Mega) | 49 / 132 | 34 |
| NodeMCU ESP8266 | NodeMCU 1.0 (ESP-12E), format Amica supposé | Déduit (une seule source) | Communication | 5 V par le micro-USB (régulateur 3,3 V intégré) | 3,3 V : les broches ne tolèrent pas 5 V | 3 / 31 | 3 |
| Breadboard (pont diviseur) | Platine d’essai sans soudure, format non précisé (400 points représentée) | À vérifier | Composants passifs | Aucune (élément passif) | Sans objet | 8 / 8 | 4 |
| Résistance R1 1 kΩ | Résistance 1 kΩ (marron-noir-rouge), puissance non précisée | Confirmé (schéma + code) | Composants passifs | Sans objet | Sans objet | 2 / 2 | 0 |
| Résistance R2 2 kΩ | Résistance 2 kΩ (rouge-noir-rouge), puissance non précisée | Confirmé (schéma + code) | Composants passifs | Sans objet | Sans objet | 2 / 2 | 0 |
| Lecteur RFID RC522 | Module RFID-RC522 (puce NXP MFRC522), 13,56 MHz | Déduit (une seule source) | Organes de commande | 3,3 V (broche 3.3V de la Mega) | 3,3 V : entrées non prévues pour 5 V selon la documentation du MFRC522 | 7 / 8 | 7 |
| Clavier matriciel 4×4 | Clavier 16 touches 4×4, nappe 8 fils (membrane supposée) | À vérifier | Organes de commande | Aucune (contacts passifs) | 5 V (entrées de la Mega avec résistances de tirage internes) | 8 / 8 | 8 |
| Écran Grove LCD RGB | Grove - LCD RGB Backlight (16 × 2 caractères), version non précisée | Déduit (une seule source) | Signalisation | 5 V par le câble Grove | I2C 5 V | 4 / 4 | 4 |
| LED Grove verte | Module Grove LED, couleur verte | Déduit (une seule source) | Signalisation | 5 V par le câble Grove | Sortie numérique 5 V | 3 / 4 | 3 |
| LED Grove rouge | Module Grove LED, couleur rouge | Déduit (une seule source) | Signalisation | 5 V par le câble Grove | Sortie numérique 5 V | 3 / 4 | 3 |
| Buzzer Grove | Module Grove Buzzer | Déduit (une seule source) | Signalisation | 5 V par le câble Grove | Sortie numérique 5 V (signal carré 2 kHz) | 3 / 4 | 3 |
| Servomoteur barrière d’entrée | Micro-servo 3 fils (SG90 ou MG90S probable, non confirmé) | À vérifier | Actionnement | 5 V du bloc servo du shield (rail 5 V de la Mega) | Signal PWM 5 V, période 20 ms | 3 / 3 | 3 |
| Servomoteur barrière de sortie | Micro-servo 3 fils (SG90 ou MG90S probable, non confirmé) | À vérifier | Actionnement | 5 V du bloc servo du shield (rail 5 V de la Mega) | Signal PWM 5 V, période 20 ms | 3 / 3 | 3 |
| Laser barrière d’entrée | Module diode laser 2 fils (rouge / bleu), modèle non précisé | À vérifier | Détection | 5 V (VCC du port Grove) | Aucun signal logique | 2 / 2 | 2 |
| Laser barrière de sortie | Module diode laser 2 fils (rouge / bleu), modèle non précisé | À vérifier | Détection | 5 V (VCC du port Grove) | Aucun signal logique | 2 / 2 | 2 |
| Photorésistance (LDR) entrée | Module photorésistance raccordé en Grove (modèle non précisé) | À vérifier | Détection | 5 V par le câble Grove | Tension analogique 0-5 V | 3 / 4 | 3 |
| Photorésistance (LDR) sortie | Module photorésistance raccordé en Grove (modèle non précisé) | À vérifier | Détection | 5 V par le câble Grove | Tension analogique 0-5 V | 3 / 4 | 3 |
| Capteur ultrason place PMR | Grove - Ultrasonic Ranger (1 seule broche SIG) : déduit du code | Déduit (une seule source) | Détection | 5 V par le câble Grove | Numérique 5 V, broche bidirectionnelle | 3 / 4 | 3 |
| Chargeur USB 5 V 2 A | Bloc secteur USB 5 V 2 A (modèle non précisé) | À vérifier | Alimentation | Secteur 230 V | Sans objet | 1 / 1 | 1 |
| Alimentation USB de la NodeMCU | Câble micro-USB, source non précisée | À vérifier | Alimentation | Inconnue | Sans objet | 1 / 1 | 1 |

Vignettes : `public/thumbs/`. Modèles 3D : `models/*.glb` (unités : mm).
