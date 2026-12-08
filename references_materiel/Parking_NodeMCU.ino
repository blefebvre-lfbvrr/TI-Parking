// ===== NodeMCU ESP8266 - Projet 4 Parking =====
// Cree son propre reseau Wi-Fi (point d'acces autonome) et affiche l'etat du parking.
// Recoit la trame JSON de la Mega sur RX (via le pont diviseur 1k / 2k).
// Le gardien se connecte au Wi-Fi "Parking-G4" puis ouvre http://192.168.4.1
// ATTENTION : debrancher le fil RX pendant le televersement.

#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>

const char* NOM_WIFI = "Parking-G4";
const char* MDP_WIFI = "parking123";      // 8 caracteres minimum

ESP8266WebServer server(80);
String trame = "{\"libN\":0,\"totN\":4,\"libP\":0,\"totP\":1,\"pl\":[0,0,0,0,0],\"bar\":0,\"ded\":0,\"msg\":\"En attente\"}";
unsigned long derniereTrame = 0;

const char PAGE[] PROGMEM = R"rawliteral(
<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Parking mairie</title>
<style>
 body{font-family:sans-serif;background:#f2f4f7;margin:0;padding:16px;text-align:center;color:#222}
 h1{font-size:22px;margin:4px 0 16px}
 .cartes{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
 .carte{background:#fff;border-radius:12px;padding:14px 20px;min-width:130px;box-shadow:0 1px 4px #0002}
 .grand{font-size:48px;font-weight:bold}
 .places{display:flex;gap:10px;justify-content:center;margin:18px 0}
 .place{width:64px;height:90px;border-radius:8px;display:flex;flex-direction:column;justify-content:center;color:#fff;font-weight:bold}
 .libre{background:#2e9d4f}.occupee{background:#c8372d}
 .info{margin-top:8px;color:#555}
 #alerte{color:#c8372d;font-weight:bold}
</style></head><body>
<h1>Parking de la mairie</h1>
<div class="cartes">
 <div class="carte">Places normales libres<div class="grand"><span id="libN">-</span>/<span id="totN">-</span></div></div>
 <div class="carte">Places PMR libres<div class="grand"><span id="libP">-</span>/<span id="totP">-</span></div></div>
</div>
<div class="places" id="places"></div>
<div class="info">Barriere : <b id="bar">-</b> &middot; Vehicules entres : <b id="ded">-</b></div>
<div class="info">Dernier evenement : <b id="msg">-</b></div>
<div class="info" id="alerte"></div>
<script>
async function maj(){
 try{
  const d = await (await fetch('/data')).json();
  for (const k of ['libN','totN','libP','totP','ded','msg']) document.getElementById(k).textContent = d[k];
  document.getElementById('bar').textContent = d.bar ? 'OUVERTE' : 'fermee';
  let h = '';
  d.pl.forEach((o,i) => {
    const nom = (i == d.pl.length-1) ? 'P'+(i+1)+' PMR' : 'P'+(i+1);
    h += '<div class="place '+(o?'occupee':'libre')+'">'+nom+'<br>'+(o?'occupee':'libre')+'</div>';
  });
  document.getElementById('places').innerHTML = h;
  document.getElementById('alerte').textContent = d.age > 3000 ? 'Plus de donnees de la Mega !' : '';
 }catch(e){ document.getElementById('alerte').textContent = 'Connexion perdue'; }
}
setInterval(maj, 500);   // mise a jour toutes les 0,5 s (< 2 s demande)
maj();
</script></body></html>)rawliteral";

void setup() {
  Serial.begin(9600);                         // meme vitesse que Serial1 de la Mega
  Serial.setTimeout(50);
  WiFi.mode(WIFI_AP);
  WiFi.softAP(NOM_WIFI, MDP_WIFI);            // point d'acces autonome
  Serial.println();
  Serial.print("Adresse de la page : http://");
  Serial.println(WiFi.softAPIP());            // 192.168.4.1

  server.on("/", [] { server.send_P(200, "text/html", PAGE); });
  server.on("/data", [] {
    // on ajoute l'age de la derniere trame pour detecter une Mega debranchee
    String rep = trame.substring(0, trame.length() - 1) + ",\"age\":" + String(millis() - derniereTrame) + "}";
    server.send(200, "application/json", rep);
  });
  server.begin();
}

void loop() {
  if (Serial.available()) {
    String ligne = Serial.readStringUntil('\n');
    ligne.trim();                                       // enleve le '\r'
    if (ligne.startsWith("{\"libN\":") && ligne.endsWith("}")) {   // trames valides uniquement
      trame = ligne;
      derniereTrame = millis();
    }
  }
  server.handleClient();
}
