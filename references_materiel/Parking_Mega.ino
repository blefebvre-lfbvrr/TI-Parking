// =====================================================================
//  PROJET 4 - GESTION DE PARKING - Arduino MEGA 2560 + Grove Mega Shield
//  Version 4 : 2 barrieres (entree + sortie), 4 places classiques + 1 PMR
//
//  - Barriere d'ENTREE (servo D7) : s'ouvre avec le badge RFID ou un code
//    au clavier 4x4. Capteur d'entree = laser + photoresistance (LDR A0)
//    en travers de la voie, sous la barriere.
//  - Barriere de SORTIE (servo D6) : s'ouvre seule quand une voiture coupe
//    le faisceau de sortie (laser + LDR A6), sous la barriere.
//  - Chaque barriere reste levee tant que son faisceau est coupe, puis se
//    baisse 1 s apres le passage. Le passage met le compteur a jour.
//  - Places classiques (4) : pas de capteur, comptees par entrees - sorties.
//  - Place PMR (1) : ultrason Grove (D2) au fond de la place.
//  - Ecran Grove LCD RGB, LED Grove verte (A2) et rouge (A4), buzzer Grove (D4)
//  - Trame JSON vers la NodeMCU par Serial1 (TX1 = broche 18) toutes les 500 ms
//
//  Bibliotheques a installer (Outils > Gerer les bibliotheques) :
//    - MFRC522                 (auteur : GithubCommunity)
//    - Keypad                  (auteur : Mark Stanley, Alexander Brevig)
//    - Grove LCD RGB Backlight (auteur : Seeed Studio) -> fichier rgb_lcd.h
//  Deja fournies avec l'IDE : SPI, Wire, Servo
// =====================================================================

#include <SPI.h>
#include <Wire.h>
#include <Servo.h>
#include <MFRC522.h>
#include <Keypad.h>
#include "rgb_lcd.h"

// ---------------------------------------------------------------------
// 1) BROCHES  (identiques au schema et au tableau du dossier)
// ---------------------------------------------------------------------
#define RFID_SS        53   // lecteur RFID : SDA   (SCK 52, MOSI 51, MISO 50)
#define RFID_RST       49   // lecteur RFID : RST
#define LDR_ENTREE     A0   // photoresistance sous la barriere d'entree : port Grove A0-A1
#define LDR_SORTIE     A6   // photoresistance sous la barriere de sortie : port Grove A6-A7
#define US_PMR         2    // ultrason de la place PMR : port Grove D2/D3
#define SERVO_ENTREE   7    // servo d'entree : rangee D7 du bloc GND/VCC/PWM
#define SERVO_SORTIE   6    // servo de sortie : rangee D6 du bloc GND/VCC/PWM
#define BUZZER         4    // buzzer Grove : port Grove D4/D5
#define LED_VERTE      A2   // LED Grove verte : port Grove A2-A3
#define LED_ROUGE      A4   // LED Grove rouge : port Grove A4-A5
// Lasers : ports Grove A10-A11 (entree) et A12-A13 (sortie), alimentation seule

// Clavier 4x4 (nappe branchee dans le sens constate : fil 1 sur 36)
byte brochesLignes[4]   = {36, 34, 32, 30};
byte brochesColonnes[4] = {28, 26, 24, 22};
// Si la nappe est retournee : lignes {22,24,26,28} et colonnes {30,32,34,36}

// Ecran Grove LCD RGB : port Grove I2C (SDA 20, SCL 21)
// NodeMCU : port Grove UART1, fil blanc = TX1 (18) -> pont diviseur -> RX NodeMCU

// ---------------------------------------------------------------------
// 2) REGLAGES  (a ajuster pendant les tests)
// ---------------------------------------------------------------------
const int  NB_CLASSIQUES    = 4;     // places classiques (sans capteur)
const int  SEUIL_LDR        = 500;   // en dessous : faisceau coupe = voiture sous la barriere
const bool AFFICHER_LDR     = false; // true : affiche les valeurs des LDR chaque seconde (reglage)
const int  SEUIL_PMR_CM     = 6;     // voiture garee sur la place PMR si distance < 6 cm
const int  BARRIERE_FERMEE  = 0;     // angle du servo, barriere baissee
const int  BARRIERE_OUVERTE = 90;    // angle du servo, barriere levee
const unsigned long DELAI_APRES_PASSAGE = 1000;   // ms entre le passage et la fermeture
const unsigned long DELAI_MAX_PASSAGE   = 10000;  // ms : refermeture si personne ne passe
const String CODE_NORMAL = "1234";   // code employe (valider avec #)
const String CODE_PMR    = "4321";   // code employe PMR (valider avec #)

// Badges : passer le badge, lire "Badge : XXXXXXXX" dans le moniteur serie (9600 bauds)
// et recopier les 8 caracteres ici. Tant que ce n'est pas fait, les badges sont refuses.
const int NB_BADGES = 3;
const String badgesNormaux[NB_BADGES] = {"A1B2C3D4", "11223344", "XXXXXXXX"};
const int NB_BADGES_PMR = 1;
const String badgesPMR[NB_BADGES_PMR] = {"DEADBEEF"};

// ---------------------------------------------------------------------
// 3) OBJETS
// ---------------------------------------------------------------------
MFRC522 rfid(RFID_SS, RFID_RST);
Servo servoEntree;
Servo servoSortie;
rgb_lcd lcd;

char touches[4][4] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};
Keypad clavier = Keypad(makeKeymap(touches), brochesLignes, brochesColonnes, 4, 4);

// ---------------------------------------------------------------------
// 4) ETAT DU SYSTEME
// ---------------------------------------------------------------------
// Une barriere : son servo, sa photoresistance et son etat
struct Barriere {
  Servo *servo;
  int ldr;
  bool ouverte;
  bool voitureVue;               // le faisceau a ete coupe depuis l'ouverture
  unsigned long heureOuverture;
  unsigned long libreDepuis;     // 0 = faisceau coupe ou pas encore vu
};
Barriere entree = {&servoEntree, LDR_ENTREE, false, false, 0, 0};
Barriere sortie = {&servoSortie, LDR_SORTIE, false, false, 0, 0};

int  voituresDedans = 0;         // entrees - sorties (classiques + PMR)
bool pmrOccupee = false;         // capteur de la place PMR
int  pmrStable = 0;              // anti-rebond du capteur PMR
String saisie  = "";
String message = "Bienvenue";

// =====================================================================
//  FONCTIONS UTILITAIRES
// =====================================================================

// Ultrason Grove : la meme broche declenche puis ecoute l'echo
int distanceCm(int sig) {
  pinMode(sig, OUTPUT);
  digitalWrite(sig, LOW);
  delayMicroseconds(2);
  digitalWrite(sig, HIGH);
  delayMicroseconds(5);
  digitalWrite(sig, LOW);
  pinMode(sig, INPUT);
  long duree = pulseIn(sig, HIGH, 20000);   // 20 ms max
  if (duree == 0) return 999;               // pas d'echo = rien devant
  return duree / 58;
}

bool faisceauCoupe(int ldr) { return analogRead(ldr) < SEUIL_LDR; }

// Voitures sur les places classiques = voitures entrees - voiture sur la place PMR
int classiquesOccupees() {
  int n = voituresDedans - (pmrOccupee ? 1 : 0);
  if (n < 0) n = 0;
  if (n > NB_CLASSIQUES) n = NB_CLASSIQUES;
  return n;
}
int classiquesLibres() { return NB_CLASSIQUES - classiquesOccupees(); }
int pmrLibre()         { return pmrOccupee ? 0 : 1; }

void bip(int duree) { tone(BUZZER, 2000, duree); }

void fondNormal() { lcd.setRGB(0, 120, 255); }   // bleu  : attente
void fondOK()     { lcd.setRGB(0, 200, 0);   }   // vert  : barriere ouverte
void fondRefus()  { lcd.setRGB(255, 0, 0);   }   // rouge : refus / complet

void afficherLCD() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Libres N:");
  lcd.print(classiquesLibres());
  lcd.print(" PMR:");
  lcd.print(pmrLibre());
  lcd.setCursor(0, 1);
  lcd.print(message.substring(0, 16));
}

void majVoyants() {
  if (entree.ouverte || sortie.ouverte) {
    digitalWrite(LED_VERTE, HIGH);
    fondOK();
  } else {
    digitalWrite(LED_VERTE, LOW);
    fondNormal();
  }
}

// =====================================================================
//  BARRIERES
// =====================================================================
void ouvrir(Barriere &b, String raison) {
  Serial.print("OUVERTURE ");
  Serial.println(raison);
  b.servo->write(BARRIERE_OUVERTE);
  b.ouverte = true;
  b.voitureVue = false;
  b.libreDepuis = 0;
  b.heureOuverture = millis();
  digitalWrite(LED_ROUGE, LOW);
  bip(150);
  message = raison;
  majVoyants();
  afficherLCD();
}

void fermer(Barriere &b, String raison) {
  Serial.print("FERMETURE ");
  Serial.println(raison);
  b.servo->write(BARRIERE_FERMEE);
  b.ouverte = false;
  message = raison;
  majVoyants();
  afficherLCD();
}

void refuser(String raison) {
  Serial.print("REFUS : ");
  Serial.println(raison);
  digitalWrite(LED_ROUGE, HIGH);
  fondRefus();
  bip(600);
  message = raison;
  afficherLCD();
  delay(800);
  digitalWrite(LED_ROUGE, LOW);
  majVoyants();
}

// Demande d'entree : pmr = true pour un badge ou un code PMR
void demandeEntree(bool pmr) {
  Serial.print("Places libres classiques : ");
  Serial.print(classiquesLibres());
  Serial.print("  PMR : ");
  Serial.println(pmrLibre());
  if (entree.ouverte) return;                              // deja ouverte
  if (pmr && pmrLibre() > 0)      ouvrir(entree, "Entree PMR");
  else if (classiquesLibres() > 0) ouvrir(entree, "Entree OK");
  else                             refuser("Complet");
}

// Suit une barriere ouverte : passage, securite, fermeture. Renvoie true si une voiture est passee.
bool suivreBarriere(Barriere &b, String nom) {
  if (!b.ouverte) return false;
  bool coupe = faisceauCoupe(b.ldr);
  if (coupe) {
    b.voitureVue = true;
    b.libreDepuis = 0;                                     // jamais de fermeture sur une voiture
    return false;
  }
  if (b.voitureVue) {                                      // la voiture est passee, faisceau libre
    if (b.libreDepuis == 0) b.libreDepuis = millis();
    if (millis() - b.libreDepuis >= DELAI_APRES_PASSAGE) {
      fermer(b, nom + " validee");
      return true;
    }
    return false;
  }
  if (millis() - b.heureOuverture > DELAI_MAX_PASSAGE) {   // personne n'est passe
    fermer(b, "Delai depasse");
  }
  return false;
}

// =====================================================================
//  LECTURES
// =====================================================================
void lireBadge() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  rfid.PICC_HaltA();
  Serial.print("Badge : ");
  Serial.println(uid);                                     // UID a recopier ci-dessus
  for (int i = 0; i < NB_BADGES_PMR; i++) if (uid == badgesPMR[i])     { demandeEntree(true);  return; }
  for (int i = 0; i < NB_BADGES; i++)     if (uid == badgesNormaux[i]) { demandeEntree(false); return; }
  refuser("Badge refuse");
}

void lireClavier() {
  char t = clavier.getKey();
  if (!t) return;
  Serial.print("Touche : ");
  Serial.println(t);
  bip(30);
  if (t == '*') {
    saisie = "";
    message = "Code efface";
  } else if (t == '#') {
    Serial.print("Code tape : ");
    Serial.println(saisie);
    if (saisie == CODE_PMR)         demandeEntree(true);
    else if (saisie == CODE_NORMAL) demandeEntree(false);
    else                            refuser("Code faux");
    saisie = "";
    return;
  } else if (saisie.length() < 8) {
    saisie += t;
    message = "Code: ";
    for (unsigned int i = 0; i < saisie.length(); i++) message += "*";
  }
  afficherLCD();
}

// Place PMR : lue toutes les 300 ms, anti-rebond de 3 lectures identiques
void lirePlacePMR() {
  static unsigned long derniereLecture = 0;
  static bool derniere = false;
  if (millis() - derniereLecture < 300) return;
  derniereLecture = millis();
  bool brut = distanceCm(US_PMR) < SEUIL_PMR_CM;
  if (brut == derniere) {
    if (pmrStable < 3) pmrStable++;
  } else {
    pmrStable = 0;
    derniere = brut;
  }
  if (pmrStable >= 3 && pmrOccupee != brut) {
    pmrOccupee = brut;
    Serial.println(pmrOccupee ? "Place PMR occupee" : "Place PMR libre");
    afficherLCD();
  }
}

void afficherLDR() {
  static unsigned long dernier = 0;
  if (!AFFICHER_LDR || millis() - dernier < 1000) return;
  dernier = millis();
  Serial.print("LDR entree = ");
  Serial.print(analogRead(LDR_ENTREE));
  Serial.print("   LDR sortie = ");
  Serial.println(analogRead(LDR_SORTIE));
}

// =====================================================================
//  TRAME JSON VERS LA NODEMCU
// =====================================================================
// pl : les 4 places classiques (1 = occupee, remplies dans l'ordre) puis la place PMR
void envoyerJSON() {
  String j = "{\"libN\":" + String(classiquesLibres());
  j += ",\"totN\":" + String(NB_CLASSIQUES);
  j += ",\"libP\":" + String(pmrLibre());
  j += ",\"totP\":1";
  j += ",\"pl\":[";
  for (int i = 0; i < NB_CLASSIQUES; i++) {
    j += (i < classiquesOccupees()) ? "1," : "0,";
  }
  j += pmrOccupee ? "1" : "0";
  j += "],\"bar\":" + String((entree.ouverte || sortie.ouverte) ? 1 : 0);
  j += ",\"ded\":" + String(voituresDedans);
  j += ",\"msg\":\"" + message + "\"}";
  Serial1.println(j);                  // vers la NodeMCU
  // Serial.println(j);                // enlever les // pour voir la trame dans le moniteur serie
}

// =====================================================================
//  SETUP ET LOOP
// =====================================================================
void setup() {
  Serial.begin(9600);                  // moniteur serie (USB)
  Serial1.begin(9600);                 // vers la NodeMCU

  SPI.begin();
  rfid.PCD_Init();

  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(BUZZER, OUTPUT);

  servoEntree.attach(SERVO_ENTREE);
  servoSortie.attach(SERVO_SORTIE);
  servoEntree.write(BARRIERE_FERMEE);
  servoSortie.write(BARRIERE_FERMEE);

  lcd.begin(16, 2);
  fondNormal();
  afficherLCD();

  Serial.println("Parking pret.");
}

void loop() {
  lirePlacePMR();
  afficherLDR();

  // Entree : badge ou code
  if (!entree.ouverte) {
    lireBadge();
    lireClavier();
  }

  // Sortie : une voiture coupe le faisceau de sortie -> ouverture automatique
  if (!sortie.ouverte && faisceauCoupe(LDR_SORTIE)) {
    delay(100);                                   // confirme que ce n'est pas un parasite
    if (faisceauCoupe(LDR_SORTIE)) ouvrir(sortie, "Sortie");
  }

  // Suivi des deux barrieres
  if (suivreBarriere(entree, "Entree")) {
    voituresDedans++;
    afficherLCD();
  }
  if (suivreBarriere(sortie, "Sortie")) {
    if (voituresDedans > 0) voituresDedans--;
    afficherLCD();
  }

  static unsigned long dernierEnvoi = 0;
  if (millis() - dernierEnvoi >= 500) {
    dernierEnvoi = millis();
    envoyerJSON();
  }
}
