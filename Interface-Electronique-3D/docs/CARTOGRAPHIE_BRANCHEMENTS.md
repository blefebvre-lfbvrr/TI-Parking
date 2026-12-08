# Cartographie des branchements

_Généré automatiquement depuis `src/data/` le 08/12/2026 (`npm run docs`). Ne pas modifier à la main._

Statuts : **confirmé** = le schéma de câblage et le code v4 concordent ; **déduit** = une seule source ou une déduction technique ; **à vérifier** = hypothèse ou information manquante. Aucun branchement n’a été contrôlé sur le matériel réel.

## Communications

| Id | Depuis | Vers | Signal | Tension | Fonction | Statut | Sources |
|---|---|---|---|---|---|---|---|
| `rfid_sda` | RFID RC522 · SDA | Mega 2560 · 53 | Signal de commande | Logique 5 V côté Mega, 3,3 V côté lecteur | Sélection du lecteur sur le bus SPI (SS) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 34 : #define RFID_SS 53 ; Schéma de câblage de la Mega (image 2) |
| `rfid_sck` | RFID RC522 · SCK | Mega 2560 · 52 | Autre signal (horloge, I2C, clavier) | Logique 5 V côté Mega, 3,3 V côté lecteur | Horloge du bus SPI, imposée par la Mega | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 34 (commentaire SCK 52) ; SPI matériel de la Mega ; Schéma de câblage de la Mega (image 2) |
| `rfid_mosi` | RFID RC522 · MOSI | Mega 2560 · 51 | Transmission TX | Logique 5 V côté Mega, 3,3 V côté lecteur | Données de la Mega vers le lecteur (Master Out Slave In) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 34 (commentaire MOSI 51) ; Schéma de câblage de la Mega (image 2) |
| `rfid_miso` | RFID RC522 · MISO | Mega 2560 · 50 | Réception RX | Logique 5 V côté Mega, 3,3 V côté lecteur | Données du lecteur vers la Mega (UID du badge) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 34 (commentaire MISO 50) ; Schéma de câblage de la Mega (image 2) |
| `rfid_rst` | RFID RC522 · RST | Mega 2560 · 49 | Signal de commande | Logique 5 V côté Mega, 3,3 V côté lecteur | Remise à zéro du lecteur au démarrage (PCD_Init) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 35 : #define RFID_RST 49 ; Schéma de câblage de la Mega (image 2) |
| `uart_tx1` | Shield Grove · UART1 · TX1 (→ Mega D18) | Breadboard · a10 | Transmission TX | 0 / 5 V, 9600 bauds | Sortie TX1 (Serial1) de la Mega : trame JSON toutes les 500 ms, vers l’entrée du pont diviseur | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), lignes 52, 336 et 345 ; Schéma de câblage de la Mega (image 2) |
| `r1_a` | R1 1 kΩ · Patte 1 | Breadboard · c10 | Transmission TX | 5 V (TX1 à l’état haut) | R1 enfichée sur la piste 10 (côté TX1) | Déduit (une seule source) | Schéma de câblage de la Mega (image 2) |
| `r1_b` | R1 1 kΩ · Patte 2 | Breadboard · c15 | Transmission TX | ≈ 3,3 V | R1 enfichée sur la piste 15 (point milieu du pont) | Déduit (une seule source) | Schéma de câblage de la Mega (image 2) |
| `r2_a` | R2 2 kΩ · Patte 1 | Breadboard · d15 | Transmission TX | ≈ 3,3 V | R2 enfichée sur la piste 15 (point milieu du pont) | Déduit (une seule source) | Schéma de câblage de la Mega (image 2) |
| `node_rx` | Breadboard · a15 | NodeMCU · RX | Transmission TX | 0 / ≈ 3,3 V | Signal série abaissé à ≈ 3,3 V vers l’entrée RX (GPIO3) de la NodeMCU ⚠ Débrancher ce fil pendant le téléversement du programme de la NodeMCU (consigne du code NodeMCU). | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) ; Parking_NodeMCU.ino (08/12/2026), lignes 62 et 81 |
| `lcd_scl` | Shield Grove · I2C · SCL (→ Mega D21) | Écran LCD RGB · SCL | Autre signal (horloge, I2C, clavier) | I2C 5 V | Horloge du bus I2C (SCL = broche 21) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 51 ; Schéma de câblage de la Mega (image 2) |
| `lcd_sda` | Shield Grove · I2C · SDA (→ Mega D20) | Écran LCD RGB · SDA | Autre signal (horloge, I2C, clavier) | I2C 5 V | Données du bus I2C (SDA = broche 20) : texte et couleur du rétroéclairage | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 51 ; Schéma de câblage de la Mega (image 2) |

## Alimentations

| Id | Depuis | Vers | Signal | Tension | Fonction | Statut | Sources |
|---|---|---|---|---|---|---|---|
| `rfid_3v3` | RFID RC522 · 3.3V | Mega 2560 · 3.3V | Alimentation positive | 3,3 V | Alimentation 3,3 V du lecteur par le régulateur 3,3 V de la Mega | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `lcd_vcc` | Shield Grove · I2C · VCC (→ Mega 5V) | Écran LCD RGB · VCC | Alimentation positive | 5 V | Alimentation 5 V du module par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `led_v_vcc` | Shield Grove · A2-A3 · VCC (→ Mega 5V) | LED verte · VCC | Alimentation positive | 5 V | Alimentation 5 V du module par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `led_r_vcc` | Shield Grove · A4-A5 · VCC (→ Mega 5V) | LED rouge · VCC | Alimentation positive | 5 V | Alimentation 5 V du module par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `buzzer_vcc` | Shield Grove · D4/D5 · VCC (→ Mega 5V) | Buzzer · VCC | Alimentation positive | 5 V | Alimentation 5 V du module par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `ldr_in_vcc` | Shield Grove · A0-A1 · VCC (→ Mega 5V) | LDR entrée · VCC | Alimentation positive | 5 V | Alimentation 5 V du module par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `ldr_out_vcc` | Shield Grove · A6-A7 · VCC (→ Mega 5V) | LDR sortie · VCC | Alimentation positive | 5 V | Alimentation 5 V du module par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `ultrason_vcc` | Shield Grove · D2/D3 · VCC (→ Mega 5V) | Ultrason PMR · VCC | Alimentation positive | 5 V | Alimentation 5 V du module par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `laser_in_vcc` | Shield Grove · A10-A11 · VCC (→ Mega 5V) | Laser entrée · + (fil rouge) | Alimentation positive | 5 V | Alimentation permanente du laser d’entrée (port A10, alimentation seule) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 44 ; Schéma de câblage de la Mega (image 2) |
| `laser_out_vcc` | Shield Grove · A12-A13 · VCC (→ Mega 5V) | Laser sortie · + (fil rouge) | Alimentation positive | 5 V | Alimentation permanente du laser de sortie (port A12, alimentation seule) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 44 ; Schéma de câblage de la Mega (image 2) |
| `servo_in_vcc` | Shield Grove · D7 VCC (→ Mega 5V) | Servo entrée · + (rouge) | Alimentation positive | 5 V | Alimentation du moteur par le rail 5 V de la Mega ⚠ Alimentation des deux servos par la Mega : capacité en courant à vérifier (voir points de vigilance). | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 39 et 354 ; Schéma de câblage de la Mega (image 2) |
| `servo_out_vcc` | Shield Grove · D6 VCC (→ Mega 5V) | Servo sortie · + (rouge) | Alimentation positive | 5 V | Alimentation du moteur par le rail 5 V de la Mega ⚠ Alimentation des deux servos par la Mega : capacité en courant à vérifier (voir points de vigilance). | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 40 et 355 ; Schéma de câblage de la Mega (image 2) |
| `usb_mega` | Chargeur USB · USB-A | Mega 2560 · USB-B | Alimentation positive | 5 V | Alimentation 5 V de la Mega (et de tous les modules) par le port USB-B ⚠ Branchement déduit d’une mention du plan, non confirmé par le schéma. | À vérifier | Vue de dessus cotée (image 3) : « USB chargeur 5 V 2 A » |
| `usb_node` | USB NodeMCU · USB-A | NodeMCU · micro-USB | Alimentation positive | 5 V | Alimentation 5 V de la NodeMCU par son micro-USB ⚠ Source de l’alimentation non précisée. | À vérifier | Vue de dessus cotée (image 3) : « USB NodeMCU » |

## Masses GND

| Id | Depuis | Vers | Signal | Tension | Fonction | Statut | Sources |
|---|---|---|---|---|---|---|---|
| `rfid_gnd` | RFID RC522 · GND | Mega 2560 · GND | Masse GND | 0 V | Masse du lecteur | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `uart_gnd` | Shield Grove · UART1 · GND (→ Mega GND1) | Breadboard · − (20) | Masse GND | 0 V | Masse de la Mega amenée sur le rail − de la breadboard (masse commune avec la NodeMCU) | Déduit (une seule source) | Schéma de câblage de la Mega (image 2) |
| `r2_b` | R2 2 kΩ · Patte 2 | Breadboard · − (15) | Masse GND | 0 V | R2 enfichée sur le rail de masse | Déduit (une seule source) | Schéma de câblage de la Mega (image 2) |
| `node_gnd` | NodeMCU · GND | Breadboard · − (24) | Masse GND | 0 V | Masse de la NodeMCU reliée à la masse de la Mega : indispensable pour que le niveau du signal ait un sens | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `lcd_gnd` | Shield Grove · I2C · GND (→ Mega GND1) | Écran LCD RGB · GND | Masse GND | 0 V | Masse commune par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `led_v_gnd` | Shield Grove · A2-A3 · GND (→ Mega GND1) | LED verte · GND | Masse GND | 0 V | Masse commune par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `led_r_gnd` | Shield Grove · A4-A5 · GND (→ Mega GND1) | LED rouge · GND | Masse GND | 0 V | Masse commune par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `buzzer_gnd` | Shield Grove · D4/D5 · GND (→ Mega GND1) | Buzzer · GND | Masse GND | 0 V | Masse commune par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `ldr_in_gnd` | Shield Grove · A0-A1 · GND (→ Mega GND1) | LDR entrée · GND | Masse GND | 0 V | Masse commune par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `ldr_out_gnd` | Shield Grove · A6-A7 · GND (→ Mega GND1) | LDR sortie · GND | Masse GND | 0 V | Masse commune par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `ultrason_gnd` | Shield Grove · D2/D3 · GND (→ Mega GND1) | Ultrason PMR · GND | Masse GND | 0 V | Masse commune par le câble Grove | Confirmé (schéma + code) | Schéma de câblage de la Mega (image 2) |
| `laser_in_gnd` | Shield Grove · A10-A11 · GND (→ Mega GND1) | Laser entrée · − (fil bleu) | Masse GND | 0 V | Masse du laser | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 44 ; Schéma de câblage de la Mega (image 2) |
| `laser_out_gnd` | Shield Grove · A12-A13 · GND (→ Mega GND1) | Laser sortie · − (fil bleu) | Masse GND | 0 V | Masse du laser | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 44 ; Schéma de câblage de la Mega (image 2) |
| `servo_in_gnd` | Shield Grove · D7 GND (→ Mega GND1) | Servo entrée · − (marron) | Masse GND | 0 V | Masse du servo | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 39 et 354 ; Schéma de câblage de la Mega (image 2) |
| `servo_out_gnd` | Shield Grove · D6 GND (→ Mega GND1) | Servo sortie · − (marron) | Masse GND | 0 V | Masse du servo | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 40 et 355 ; Schéma de câblage de la Mega (image 2) |

## Signaux de commande

| Id | Depuis | Vers | Signal | Tension | Fonction | Statut | Sources |
|---|---|---|---|---|---|---|---|
| `clavier_f1` | Clavier 4×4 · Fil 1 (L1) | Mega 2560 · 36 | Autre signal (horloge, I2C, clavier) | Logique 5 V | Ligne L1 du clavier, lue par la Mega (entrée avec tirage interne) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 47 : brochesLignes ; Schéma de câblage de la Mega (image 2) |
| `clavier_f2` | Clavier 4×4 · Fil 2 (L2) | Mega 2560 · 34 | Autre signal (horloge, I2C, clavier) | Logique 5 V | Ligne L2 du clavier, lue par la Mega (entrée avec tirage interne) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 47 : brochesLignes ; Schéma de câblage de la Mega (image 2) |
| `clavier_f3` | Clavier 4×4 · Fil 3 (L3) | Mega 2560 · 32 | Autre signal (horloge, I2C, clavier) | Logique 5 V | Ligne L3 du clavier, lue par la Mega (entrée avec tirage interne) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 47 : brochesLignes ; Schéma de câblage de la Mega (image 2) |
| `clavier_f4` | Clavier 4×4 · Fil 4 (L4) | Mega 2560 · 30 | Autre signal (horloge, I2C, clavier) | Logique 5 V | Ligne L4 du clavier, lue par la Mega (entrée avec tirage interne) | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 47 : brochesLignes ; Schéma de câblage de la Mega (image 2) |
| `clavier_f5` | Clavier 4×4 · Fil 5 (C1) | Mega 2560 · 28 | Autre signal (horloge, I2C, clavier) | Logique 5 V | Colonne C1 du clavier, mise à l’état bas tour à tour par la Mega | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 48 : brochesColonnes ; Schéma de câblage de la Mega (image 2) |
| `clavier_f6` | Clavier 4×4 · Fil 6 (C2) | Mega 2560 · 26 | Autre signal (horloge, I2C, clavier) | Logique 5 V | Colonne C2 du clavier, mise à l’état bas tour à tour par la Mega | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 48 : brochesColonnes ; Schéma de câblage de la Mega (image 2) |
| `clavier_f7` | Clavier 4×4 · Fil 7 (C3) | Mega 2560 · 24 | Autre signal (horloge, I2C, clavier) | Logique 5 V | Colonne C3 du clavier, mise à l’état bas tour à tour par la Mega | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 48 : brochesColonnes ; Schéma de câblage de la Mega (image 2) |
| `clavier_f8` | Clavier 4×4 · Fil 8 (C4) | Mega 2560 · 22 | Autre signal (horloge, I2C, clavier) | Logique 5 V | Colonne C4 du clavier, mise à l’état bas tour à tour par la Mega | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 48 : brochesColonnes ; Schéma de câblage de la Mega (image 2) |
| `led_v_sig` | Shield Grove · A2-A3 · A2 (→ Mega A2) | LED verte · SIG | Signal de commande | 0 / 5 V | Allume la LED verte quand une barrière est ouverte | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 42 ; Schéma de câblage de la Mega (image 2) |
| `led_r_sig` | Shield Grove · A4-A5 · A4 (→ Mega A4) | LED rouge · SIG | Signal de commande | 0 / 5 V | Allume la LED rouge 0,8 s en cas de refus | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 43 ; Schéma de câblage de la Mega (image 2) |
| `buzzer_sig` | Shield Grove · D4/D5 · D4 (→ Mega D4) | Buzzer · SIG | Signal de commande | 0 / 5 V | Signal carré 2 kHz (tone) pendant 30, 150 ou 600 ms | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), lignes 41 et 142 ; Schéma de câblage de la Mega (image 2) |
| `servo_in_pwm` | Shield Grove · D7 PWM (→ Mega D7) | Servo entrée · Signal (orange) | Signal de commande | PWM 5 V, période 20 ms | Consigne d’angle de la barrière d’entrée : 0° fermée, 90° ouverte | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 39 et 354 ; Schéma de câblage de la Mega (image 2) |
| `servo_out_pwm` | Shield Grove · D6 PWM (→ Mega D6) | Servo sortie · Signal (orange) | Signal de commande | PWM 5 V, période 20 ms | Consigne d’angle de la barrière de sortie : 0° fermée, 90° ouverte | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), ligne 40 et 355 ; Schéma de câblage de la Mega (image 2) |

## Signaux des capteurs

| Id | Depuis | Vers | Signal | Tension | Fonction | Statut | Sources |
|---|---|---|---|---|---|---|---|
| `ldr_in_sig` | Shield Grove · A0-A1 · A0 (→ Mega A0) | LDR entrée · SIG | Signal de capteur | Analogique 0-5 V | Tension de la photorésistance d’entrée : < 500 (≈ 2,4 V) = faisceau coupé | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), lignes 36 et 130 ; Schéma de câblage de la Mega (image 2) |
| `ldr_out_sig` | Shield Grove · A6-A7 · A6 (→ Mega A6) | LDR sortie · SIG | Signal de capteur | Analogique 0-5 V | Tension de la photorésistance de sortie : < 500 = voiture qui sort | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), lignes 37 et 130 ; Schéma de câblage de la Mega (image 2) |
| `ultrason_sig` | Shield Grove · D2/D3 · D2 (→ Mega D2) | Ultrason PMR · SIG | Signal de capteur | 0 / 5 V | Impulsion de déclenchement (Mega → capteur) puis écho (capteur → Mega) sur le même fil | Confirmé (schéma + code) | Parking_Mega.ino (version 4, 08/12/2026), lignes 38 et 117-128 ; Schéma de câblage de la Mega (image 2) |

## Broches de la Mega utilisées

3V3, 5V, GND1, A0, A2, A4, A6, D7, D6, D4, D2, D18, D20, D21, D22, D24, D26, D28, D30, D32, D34, D36, D49, D50, D51, D52, D53, USB
