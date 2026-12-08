# Sauvegarde avant modifications (08/12/2026)

État du jumeau numérique **avant** toute intervention. Ne pas modifier.

| Fichier | Origine |
|---|---|
| `jumeau-numerique-phase3.html` | Google Drive, « 00 - Sujet et consignes du prof », 19/11/2026. Version compilée (un seul fichier, `npm run build:single`) |
| `TI-Parking-jumeau-3d.zip` | Google Drive, même dossier. Archive d'origine, historique git compris (branche `jumeau-3d-maquette`, 3 commits) |
| `jumeau-3d/` | Sources extraites de l'archive (sans `node_modules`) : React 18 + TypeScript + Vite 5 + Three.js (React Three Fiber, Drei) + Zustand |

Vérifié le 08/12/2026 : `jumeau-numerique-phase3.html` correspond au dernier commit des sources
(même code `/data`, même délai de 2,5 s). Les sources compilent (`tsc --noEmit` sans erreur).
