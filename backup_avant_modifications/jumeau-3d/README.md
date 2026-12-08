# Jumeau numérique 3D — Site Mairie (parking + gymnase)

Maquette (étape 3) de l'application de supervision 3D. React + TypeScript + Vite,
Three.js via React Three Fiber et Drei.

## Lancer

```bash
npm install
npm run dev          # http://localhost:5173 (mode démonstration)
```

- `npm run build` : version de production dans `dist/`.
- `npm run build:single` : un seul fichier `dist-single/index.html`, autonome,
  qui s'ouvre par double-clic, sans serveur et sans Internet.

## Sources de données

| Adresse | Source |
|---|---|
| `http://localhost:5173/` | Démonstration : reprise à l'identique du mode démo de `page.html` |
| `http://localhost:5173/?source=reel` | API `/data` de la NodeMCU, relayée par le serveur Vite vers `ESP_URL` (par défaut `http://192.168.4.1`) |

Le format de `/data` n'est pas modifié. Les mesures du gymnase sont **simulées**
(aucune trame environnementale n'est encore définie) et signalées comme telles.

## Organisation

```
src/
  config/      géométrie du site, capteurs, points de vue caméra
  data/        parking (API /data, démo) et mesures environnementales (démo)
  state/       navigation et affichage
  scene/       scène 3D unique : site/, parking/, gym/, sensors/, caméra, zones
  ui/          barre de navigation, tableaux de bord, fiche capteur
```
