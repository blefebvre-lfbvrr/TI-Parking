# Points à vérifier

_Généré automatiquement depuis `src/data/` le 08/12/2026 (`npm run docs`). Ne pas modifier à la main._

## Branchements non confirmés

- **Déduit (une seule source)** · `uart_gnd` Shield Grove · UART1 · GND (→ Mega GND1) → Breadboard · − (20) : Masse de la Mega amenée sur le rail − de la breadboard (masse commune avec la NodeMCU). Le schéma impose une masse commune mais ne dit pas par quel fil : le fil noir du câble Grove UART1 est représenté.
- **Déduit (une seule source)** · `r1_a` R1 1 kΩ · Patte 1 → Breadboard · c10 : R1 enfichée sur la piste 10 (côté TX1). Trous choisis pour la représentation.
- **Déduit (une seule source)** · `r1_b` R1 1 kΩ · Patte 2 → Breadboard · c15 : R1 enfichée sur la piste 15 (point milieu du pont).
- **Déduit (une seule source)** · `r2_a` R2 2 kΩ · Patte 1 → Breadboard · d15 : R2 enfichée sur la piste 15 (point milieu du pont).
- **Déduit (une seule source)** · `r2_b` R2 2 kΩ · Patte 2 → Breadboard · − (15) : R2 enfichée sur le rail de masse.
- **À vérifier** · `usb_mega` Chargeur USB · USB-A → Mega 2560 · USB-B : Alimentation 5 V de la Mega (et de tous les modules) par le port USB-B. ⚠ Branchement déduit d’une mention du plan, non confirmé par le schéma.
- **À vérifier** · `usb_node` USB NodeMCU · USB-A → NodeMCU · micro-USB : Alimentation 5 V de la NodeMCU par son micro-USB. ⚠ Source de l’alimentation non précisée.

## Par composant

### Arduino Mega 2560

- Carte d’origine ou clone (le clone change le convertisseur USB, pas le brochage)
- Source d’alimentation réelle (chargeur USB 5 V 2 A selon le plan)

### Grove Mega Shield

- Référence et version exactes du shield
- Emplacement réel des ports sur la carte (positions schématiques ici)
- Présence de connecteurs femelles traversants pour les fils Dupont du lecteur RFID et du clavier
- Autres ports Grove présents sur la carte (non représentés car non documentés)

### NodeMCU ESP8266

- Format de la carte (Amica ou LoLin) et convertisseur USB (CP2102 ou CH340)
- Broche GND utilisée (4 broches GND sur la carte ; celle de la rangée RX/TX est représentée)
- Source de l’alimentation USB de la NodeMCU

### Breadboard (pont diviseur)

- Format exact
- Trous réellement utilisés

### Résistance R1 1 kΩ

- Tolérance et puissance

### Résistance R2 2 kΩ

- Tolérance et puissance. Si 2 kΩ n’est pas disponible, une valeur proche change le niveau obtenu

### Lecteur RFID RC522

- Dimensions et sens du connecteur
- Niveaux logiques 5 V appliqués sur SCK, MOSI, SS et RST (voir points de vigilance)

### Clavier matriciel 4×4

- Sens de la nappe : le code indique « fil 1 sur 36 » et l’inverse si la nappe est retournée
- Type de clavier

### Écran Grove LCD RGB

- Version du module (tension minimale, adresses)
- Dimensions

### LED Grove verte

- Version du module (potentiomètre de luminosité ou non)

### LED Grove rouge

- Version du module

### Buzzer Grove

- Version du module

### Servomoteur barrière d’entrée

- Modèle exact
- Capacité du 5 V de la Mega à alimenter deux servos (voir points de vigilance)

### Servomoteur barrière de sortie

- Modèle exact
- Capacité du 5 V de la Mega à alimenter deux servos (voir points de vigilance)

### Laser barrière d’entrée

- Modèle et classe du laser (sécurité oculaire)
- Raccordement des 2 fils sur la fiche Grove

### Laser barrière de sortie

- Modèle et classe du laser (sécurité oculaire)
- Raccordement des 2 fils sur la fiche Grove

### Photorésistance (LDR) entrée

- Modèle du module (le schéma nomme la broche « D1 (signal) »)
- Sens de variation réel (tension qui monte ou descend avec la lumière)

### Photorésistance (LDR) sortie

- Modèle du module (le schéma nomme la broche « D1 (signal) »)
- Sens de variation réel (tension qui monte ou descend avec la lumière)

### Capteur ultrason place PMR

- Modèle exact. La photo d’ambiance montre un HC-SR04 (4 broches, 2 signaux) incompatible avec le code
- Votre consigne mentionne un capteur infrarouge pour la place PMR : aucun capteur IR dans le code v4 ni le schéma

### Chargeur USB 5 V 2 A

- Mention « USB chargeur 5 V 2 A · USB NodeMCU » sur le plan : branchement exact à confirmer
- Modèle du chargeur

### Alimentation USB de la NodeMCU

- Source de l’alimentation (mention « USB NodeMCU » sur le plan)

## Étapes exclues du guide de câblage

- Alimentation des servos (à valider) : Fils rouges des servos sur le VCC du bloc servo, comme sur le schéma.
- Alimentations USB (à confirmer) : Dernière étape, après contrôle visuel de tout le câblage : USB de la Mega (chargeur 5 V 2 A d’après le plan) et USB de la NodeMCU.
