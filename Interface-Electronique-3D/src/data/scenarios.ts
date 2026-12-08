// =====================================================================
//  Scénarios pédagogiques : échanges LOGIQUES tirés du code v4.
//  Ce n'est pas une simulation électrique : les impulsions lumineuses
//  représentent le trajet de l'information, pas des électrons.
// =====================================================================
import { SRC } from './sources';

export interface PulseDef {
  /** Identifiant de connexion. */
  id: string;
  /** true : l'information va de « to » vers « from ». */
  reverse?: boolean;
}

export interface SceneEffects {
  lcd?: { l1: string; l2: string; color: 'bleu' | 'vert' | 'rouge' };
  servo_in?: number;
  servo_out?: number;
  led_v?: boolean;
  led_r?: boolean;
  buzzer?: boolean;
  beam_in?: 'actif' | 'coupe';
  beam_out?: 'actif' | 'coupe';
  /** Objet (badge, voiture…) symbolisé près d'un composant. */
  badge?: boolean;
  pmrCar?: boolean;
  wifi?: boolean;
  json?: string;
}

export interface ScenarioStep {
  title: string;
  text: string;
  /** Rôle de chaque composant actif à cette étape. */
  roles: Record<string, string>;
  pulses: PulseDef[];
  effects?: SceneEffects;
  code?: string;
  /** Durée de l'étape à vitesse 1, en secondes. */
  duration?: number;
}

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  sources: string[];
  steps: ScenarioStep[];
}

const LCD_ATTENTE = { l1: 'Libres N:4 PMR:1', l2: 'Bienvenue', color: 'bleu' as const };
const TRAME =
  '{"libN":3,"totN":4,"libP":1,"totP":1,"pl":[1,0,0,0,0],"bar":0,"ded":1,"msg":"Entree validee"}';

const spi = (rev = false): PulseDef[] => [
  { id: 'rfid_sda' },
  { id: 'rfid_sck' },
  rev ? { id: 'rfid_miso', reverse: true } : { id: 'rfid_mosi' },
];
const toNode: PulseDef[] = [{ id: 'uart_tx1' }, { id: 'r1_a' }, { id: 'r1_b' }, { id: 'node_rx' }];

export const SCENARIOS: Scenario[] = [
  {
    id: 'entree',
    title: '1 · Détection d’un véhicule entrant',
    summary:
      'Un employé présente son badge, la barrière d’entrée se lève, la voiture coupe le faisceau laser d’entrée, puis la barrière se referme et le compteur augmente.',
    sources: [`${SRC.mega} : lireBadge(), demandeEntree(), ouvrir(), suivreBarriere(), loop()`],
    steps: [
      {
        title: 'Attente',
        text: 'La barrière d’entrée est fermée. La Mega lit le lecteur RFID et le clavier à chaque tour de loop(). L’écran affiche les places libres sur fond bleu.',
        roles: { mega: 'Boucle principale', rc522: 'Attend un badge', lcd: 'Affiche les places libres' },
        pulses: spi(),
        effects: { lcd: LCD_ATTENTE, servo_in: 0, beam_in: 'actif', led_v: false },
        code: 'if (!entree.ouverte) { lireBadge(); lireClavier(); }',
      },
      {
        title: 'Lecture du badge',
        text: 'Le badge approche : le RC522 détecte la carte et renvoie son UID par MISO. La Mega le convertit en texte hexadécimal et le compare aux listes de badges.',
        roles: { rc522: 'Lit l’UID du badge', mega: 'Compare l’UID aux badges autorisés' },
        pulses: [{ id: 'rfid_sda' }, { id: 'rfid_sck' }, { id: 'rfid_miso', reverse: true }],
        effects: { badge: true, lcd: LCD_ATTENTE, beam_in: 'actif' },
        code: 'rfid.PICC_ReadCardSerial() … uid == badgesNormaux[i]',
      },
      {
        title: 'Décision',
        text: 'Le badge est connu et il reste une place classique libre : demandeEntree() appelle ouvrir(entree). Sinon, refuser("Complet") allumerait la LED rouge.',
        roles: { mega: 'classiquesLibres() > 0 : ouverture autorisée' },
        pulses: [],
        effects: { badge: true },
        code: 'else if (classiquesLibres() > 0) ouvrir(entree, "Entree OK");',
        duration: 2,
      },
      {
        title: 'Ouverture de la barrière',
        text: 'La Mega commande le servo d’entrée à 90° (D7), émet un bip de 150 ms (D4), allume la LED verte (A2) et passe l’écran au vert par I2C.',
        roles: {
          servo_in: 'Lève la barrière à 90°',
          buzzer: 'Bip 150 ms à 2 kHz',
          led_v: 'Allumée : barrière ouverte',
          lcd: 'Fond vert, « Entree OK »',
        },
        pulses: [{ id: 'servo_in_pwm' }, { id: 'buzzer_sig' }, { id: 'led_v_sig' }, { id: 'lcd_sda' }, { id: 'lcd_scl' }],
        effects: { servo_in: 90, buzzer: true, led_v: true, lcd: { l1: 'Libres N:4 PMR:1', l2: 'Entree OK', color: 'vert' }, beam_in: 'actif' },
        code: 'b.servo->write(BARRIERE_OUVERTE); bip(150); digitalWrite(LED_VERTE, HIGH);',
      },
      {
        title: 'Passage : faisceau coupé',
        text: 'La voiture passe sous la barrière et coupe le faisceau du laser d’entrée. La valeur lue sur A0 passe sous 500 : la Mega mémorise qu’une voiture a été vue et ne referme pas.',
        roles: { laser_in: 'Émet en continu', ldr_in: 'Faisceau coupé : tension basse', mega: 'analogRead(A0) < 500' },
        pulses: [{ id: 'ldr_in_sig', reverse: true }],
        effects: { servo_in: 90, led_v: true, beam_in: 'coupe', lcd: { l1: 'Libres N:4 PMR:1', l2: 'Entree OK', color: 'vert' } },
        code: 'bool coupe = faisceauCoupe(b.ldr); if (coupe) { b.voitureVue = true; … }',
      },
      {
        title: 'Faisceau libéré, fermeture',
        text: 'Le faisceau est de nouveau reçu. Une seconde plus tard, la Mega referme la barrière, ajoute 1 au compteur de voitures et met l’écran à jour.',
        roles: { ldr_in: 'Faisceau rétabli', servo_in: 'Redescend à 0°', mega: 'voituresDedans++', lcd: 'Libres N:3' },
        pulses: [{ id: 'ldr_in_sig', reverse: true }, { id: 'servo_in_pwm' }, { id: 'lcd_sda' }, { id: 'led_v_sig' }],
        effects: { servo_in: 0, led_v: false, beam_in: 'actif', lcd: { l1: 'Libres N:3 PMR:1', l2: 'Entree validee', color: 'bleu' } },
        code: 'if (millis() - b.libreDepuis >= DELAI_APRES_PASSAGE) fermer(b, nom + " validee");',
      },
      {
        title: 'Envoi de l’état',
        text: 'Au prochain envoi (500 ms au plus), la trame JSON contient libN = 3 et ded = 1. Elle part sur TX1, traverse le pont diviseur et arrive sur RX de la NodeMCU.',
        roles: { mega: 'envoyerJSON()', r1: 'Pont diviseur (haut)', r2: 'Pont diviseur (bas)', nodemcu: 'Reçoit la trame' },
        pulses: toNode,
        effects: { json: TRAME, lcd: { l1: 'Libres N:3 PMR:1', l2: 'Entree validee', color: 'bleu' } },
        code: 'Serial1.println(j);',
      },
    ],
  },
  {
    id: 'pmr',
    title: '2 · Occupation de la place PMR',
    summary: 'Une voiture se gare sur la place PMR : le capteur ultrason mesure moins de 6 cm trois fois de suite et la place devient occupée.',
    sources: [`${SRC.mega} : distanceCm(), lirePlacePMR(), envoyerJSON()`],
    steps: [
      {
        title: 'Déclenchement',
        text: 'Toutes les 300 ms, la Mega met D2 en sortie et envoie une impulsion de 5 µs au capteur ultrason.',
        roles: { mega: 'Impulsion de 5 µs sur D2', ultrason: 'Émet une salve d’ultrasons à 40 kHz' },
        pulses: [{ id: 'ultrason_sig' }],
        effects: { lcd: LCD_ATTENTE },
        code: 'digitalWrite(sig, HIGH); delayMicroseconds(5); digitalWrite(sig, LOW);',
      },
      {
        title: 'Écho',
        text: 'La Mega repasse D2 en entrée. Le capteur maintient D2 à l’état haut pendant le trajet aller-retour du son. Une voiture au fond de la place renvoie l’écho très vite.',
        roles: { ultrason: 'Signal haut pendant la durée de l’écho', mega: 'pulseIn(D2, HIGH, 20000)' },
        pulses: [{ id: 'ultrason_sig', reverse: true }],
        effects: { pmrCar: true, lcd: LCD_ATTENTE },
        code: 'long duree = pulseIn(sig, HIGH, 20000); return duree / 58;',
      },
      {
        title: 'Anti-rebond',
        text: 'Distance < 6 cm : la lecture brute dit « occupée ». Il faut 3 lectures identiques de suite (soit environ 0,9 s) pour changer l’état, ce qui évite les fausses détections.',
        roles: { mega: 'pmrStable compte jusqu’à 3' },
        pulses: [{ id: 'ultrason_sig' }, { id: 'ultrason_sig', reverse: true }],
        effects: { pmrCar: true },
        code: 'if (pmrStable >= 3 && pmrOccupee != brut) pmrOccupee = brut;',
      },
      {
        title: 'Mise à jour de l’écran',
        text: 'La place PMR est déclarée occupée : l’écran affiche PMR:0 par le bus I2C.',
        roles: { lcd: 'Libres … PMR:0' },
        pulses: [{ id: 'lcd_sda' }, { id: 'lcd_scl' }],
        effects: { pmrCar: true, lcd: { l1: 'Libres N:4 PMR:0', l2: 'Bienvenue', color: 'bleu' } },
        code: 'afficherLCD();',
      },
      {
        title: 'Transmission',
        text: 'La trame suivante contient libP = 0 et le dernier élément du tableau pl passe à 1. La page web affichera la place PMR en rouge.',
        roles: { mega: 'envoyerJSON()', nodemcu: 'Mémorise la trame' },
        pulses: toNode,
        effects: {
          pmrCar: true,
          json: '{"libN":4,"totN":4,"libP":0,"totP":1,"pl":[0,0,0,0,1],"bar":0,"ded":0,"msg":"Bienvenue"}',
          lcd: { l1: 'Libres N:4 PMR:0', l2: 'Bienvenue', color: 'bleu' },
        },
        code: 'j += pmrOccupee ? "1" : "0";',
      },
    ],
  },
  {
    id: 'uart',
    title: '3 · Communication Arduino / ESP8266',
    summary: 'La Mega envoie toutes les 500 ms une ligne JSON sur Serial1 ; la NodeMCU ne garde que les lignes valides.',
    sources: [`${SRC.mega} : envoyerJSON(), loop() ; ${SRC.node} : loop()`],
    steps: [
      {
        title: 'Construction de la trame',
        text: 'Toutes les 500 ms, la Mega assemble une chaîne JSON : places libres (libN, libP), totaux, état de chaque place (pl), barrière (bar), voitures entrées (ded) et dernier message.',
        roles: { mega: 'envoyerJSON()' },
        pulses: [],
        effects: { json: '{"libN":4,"totN":4,"libP":1,"totP":1,"pl":[0,0,0,0,0],"bar":0,"ded":0,"msg":"Bienvenue"}' },
        code: 'if (millis() - dernierEnvoi >= 500) envoyerJSON();',
        duration: 2.5,
      },
      {
        title: 'Émission sur TX1 (5 V)',
        text: 'Serial1.println() envoie les caractères un par un à 9600 bauds sur la broche 18, en niveaux 0 / 5 V. Une trame d’environ 90 caractères dure environ 95 ms.',
        roles: { mega: 'TX1 = broche 18', shield: 'Port Grove UART1, fil blanc' },
        pulses: [{ id: 'uart_tx1' }],
        code: 'Serial1.println(j);',
      },
      {
        title: 'Pont diviseur',
        text: 'Sur la breadboard, R1 (1 kΩ) et R2 (2 kΩ) abaissent le niveau haut de 5 V à environ 3,3 V, supportable par l’ESP8266.',
        roles: { r1: '1 kΩ en série', r2: '2 kΩ vers la masse', breadboard: 'Relie les pattes' },
        pulses: [{ id: 'r1_a' }, { id: 'r1_b' }, { id: 'r2_a' }, { id: 'r2_b' }],
        code: '5 V × 2 kΩ / (1 kΩ + 2 kΩ) ≈ 3,33 V',
      },
      {
        title: 'Réception sur RX (3,3 V)',
        text: 'La NodeMCU lit les caractères jusqu’au retour à la ligne, enlève le \\r final et vérifie le début {"libN": et la fin }. Une ligne valide remplace la trame précédente et l’heure est notée.',
        roles: { nodemcu: 'Serial.readStringUntil(\'\\n\')' },
        pulses: [{ id: 'node_rx' }],
        code: 'if (ligne.startsWith("{\\"libN\\":") && ligne.endsWith("}")) { trame = ligne; derniereTrame = millis(); }',
      },
      {
        title: 'Masse commune',
        text: 'Le niveau d’un signal n’a de sens que par rapport à une masse. Les deux cartes ont des alimentations USB séparées : leurs masses sont reliées sur le rail − de la breadboard.',
        roles: { breadboard: 'Rail − commun' },
        pulses: [{ id: 'uart_gnd' }, { id: 'node_gnd', reverse: true }],
      },
    ],
  },
  {
    id: 'web',
    title: '4 · Transmission des données (ESP8266)',
    summary: 'La NodeMCU crée son point d’accès Wi-Fi et répond au navigateur ; la page se met à jour toutes les 500 ms.',
    sources: [`${SRC.node} : setup(), server.on("/data"), page web`],
    steps: [
      {
        title: 'Point d’accès',
        text: 'Au démarrage, la NodeMCU crée son propre réseau Wi-Fi protégé par mot de passe (identifiants non reproduits ici). Elle n’a pas besoin d’Internet ni de box.',
        roles: { nodemcu: 'WiFi.softAP(…) : adresse 192.168.4.1' },
        pulses: [],
        effects: { wifi: true },
        code: 'WiFi.mode(WIFI_AP); WiFi.softAP(NOM_WIFI, MDP_WIFI);',
      },
      {
        title: 'Dernière trame en mémoire',
        text: 'La NodeMCU garde en mémoire la dernière trame valide reçue de la Mega, et l’instant de sa réception.',
        roles: { nodemcu: 'Variable trame + derniereTrame' },
        pulses: toNode,
        effects: { wifi: true, json: TRAME },
      },
      {
        title: 'Requête /data',
        text: 'Le navigateur du gardien, connecté au Wi-Fi du parking, appelle /data toutes les 500 ms. La NodeMCU renvoie la trame en ajoutant « age » : le temps en ms depuis la dernière trame.',
        roles: { nodemcu: 'server.on("/data") : ajoute "age"' },
        pulses: [],
        effects: { wifi: true, json: TRAME.replace('}', ',"age":120}') },
        code: 'String rep = trame.substring(0, trame.length() - 1) + ",\\"age\\":" + String(millis() - derniereTrame) + "}";',
      },
      {
        title: 'Affichage et surveillance',
        text: 'La page affiche les places libres et l’état de chaque place. Si age dépasse 3000 ms, elle affiche « Plus de données de la Mega ! » ; si la requête échoue, « Connexion perdue ».',
        roles: { nodemcu: 'Sert la page (route /)' },
        pulses: [],
        effects: { wifi: true },
        code: "d.age > 3000 ? 'Plus de donnees de la Mega !' : ''",
      },
    ],
  },
];
