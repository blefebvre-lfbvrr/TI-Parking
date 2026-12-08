# Interface 3D de l'architecture électronique · Parking G1 (Gr_C)

Site web interactif qui documente le câblage électronique du projet Parking (EPF 3A, « Transmission de l'information »). Il sert de support de soutenance et de documentation de câblage.

- Il s'ouvre dans un navigateur, sans installation, sans Blender, sans carte Arduino ni ESP8266.
- Il fonctionne hors ligne : aucune police, bibliothèque ou image n'est chargée depuis Internet.
- Navigateurs : Chrome, Edge, Firefox et Safari récents (WebGL requis), sur ordinateur, tablette et téléphone.

> Toute la câblerie affichée provient de `references_materiel/Parking_Mega.ino` (v4), `Parking_NodeMCU.ino` et du schéma de câblage (image 2). **Aucun branchement n'a été contrôlé sur le matériel réel.** Les statuts « confirmé / déduit / à vérifier » sont expliqués dans l'interface et dans `docs/`.

## Utiliser le site

| Action | Comment |
|---|---|
| Tourner / zoomer / déplacer | Glisser, molette, clic droit (un doigt / deux doigts sur tablette) |
| Vues prédéfinies | Barre d'outils à droite de la vue 3D (iso, dessus, dessous, face, côté, recadrer) |
| Fiche d'un composant, câble ou broche | Clic dans la 3D, dans le schéma 2D ou dans l'arborescence |
| Vue éclatée | Curseur « Éclatement » en bas, ou touches `E` / `C` |
| Modes | Barre du haut ou touches `1` à `0` |
| Scénarios animés | Mode « Scénarios » : lecture, pause, étape par étape (`Espace`, flèches) |
| Guide de câblage | Mode « Guide » : étapes avec câble animé, avertissements, étapes exclues barrées |
| Présentation | Touche `P` (masque les panneaux) ; plein écran `F` ; réinitialiser `R` |

Les 10 modes : Architecture, Vue éclatée, Alimentation, Communication, Capteurs, Actionneurs, Schéma 2D (synchronisé avec la 3D), Inventaire (export CSV), Scénarios, Guide de câblage.

## Lancer en local

```bash
npm install
```

```bash
npm run dev
```

Puis ouvrir l'adresse affichée (http://localhost:5173).

Pour vérifier la version compilée :

```bash
npm run build
```

```bash
npm run preview
```

La version compilée est dans `dist/`. Elle utilise des chemins relatifs : on peut copier `dist/` sur n'importe quel hébergement statique, dans n'importe quel sous-dossier.

## Contenu du dossier

| Dossier | Contenu |
|---|---|
| `src/data/` | **Source de données unique** : composants, broches, branchements, anomalies, scénarios, guide. La 3D, le schéma 2D, les fiches, le guide et la documentation lisent ces fichiers. |
| `src/models/` | Modèles 3D procéduraux (dimensions réelles en mm, sérigraphie dessinée par canvas) |
| `src/scene/` | Scène 3D (câbles, animations, caméra) |
| `src/ui/` | Panneaux, barres, schéma 2D, inventaire, inspection |
| `models/` | Chaque composant au format GLB (unités mm), exporté depuis l'interface |
| `public/thumbs/` | Vignettes de l'inventaire (rendues depuis les modèles) |
| `public/photos/` | Documents d'origine affichés dans l'interface (schéma, vue de dessus, vue éclatée) |
| `schemas/` | Schéma de câblage 2D exporté (SVG et PNG) |
| `docs/` | Cartographie des branchements, inventaire (MD et CSV), points à vérifier, anomalies, méthode |
| `scripts/` | Génération de la documentation (`npm run docs`) |
| `dist/` | Version compilée, prête à héberger |

## Modifier un branchement

1. Modifier `src/data/connections.ts` (ou `pins.ts`, `components.ts`). Chaque branchement a un identifiant, une source et une destination (composant + broche), un type de signal, une tension, une fonction, ses sources et son statut.
2. Régénérer la documentation : `npm run docs`.
3. Recompiler : `npm run build`.
4. Republier (voir ci-dessous).

## Mettre le site en ligne et le mettre à jour

### Option 1 : lien claude.ai (déjà en place)

La version compilée est publiée sur claude.ai : https://claude.ai/artifact/FWww3BD9Uw1dW4SBsQENXM . Elle est **privée au départ**. Pour la partager : ouvrir la page sur claude.ai, menu **Partager**, puis choisir l'accès par lien public. Pour la mettre à jour, demander à Claude de republier `dist/` sur la même page (même adresse).

Dans cette page hébergée, les téléchargements lancés par la page sont bloqués par le cadre de claude.ai (export CSV, SVG, GLB). Les fichiers sont fournis dans `docs/`, `schemas/` et `models/`, et ces boutons fonctionnent dans les options 2 et 3.

### Option 2 : GitHub Pages

Le dépôt est public et GitHub Pages y est déjà activé. Si Pages publie une branche (Settings → Pages → « Deploy from a branch »), il suffit que ce dossier soit dans cette branche : le site est alors à l'adresse
`https://<compte>.github.io/<dépôt>/Interface-Electronique-3D/dist/`.

Pour une publication automatique à chaque modification, copier `deploiement/github-pages.yml` dans `.github/workflows/`. Ensuite, Settings → Pages → Source : **GitHub Actions**.

⚠ Ce changement de source remplace ce que Pages publie aujourd'hui.

### Option 3 : autre hébergement statique (Netlify, Cloudflare Pages, Vercel)

Déposer le contenu de `dist/` (glisser-déposer sur app.netlify.com/drop par exemple). Aucune configuration n'est nécessaire.

## Sécurité

- Le site ne contient ni identifiant Wi-Fi, ni mot de passe, ni UID de badge.
- Les fichiers `.ino` ne sont pas copiés dans le site.
- Vérification avant chaque publication :

```bash
grep -rnE "(NOM_WIFI|MDP_WIFI)\s*=|badges(Normaux|PMR)\[[^]]*\]\s*=|softAP\(\"" dist src docs
```

La commande ne doit rien afficher. Le site cite les noms des constantes (`softAP(NOM_WIFI, MDP_WIFI)`) mais jamais leurs valeurs.

⚠ Les programmes d'origine (`references_materiel/*.ino`) contiennent, eux, le nom et le mot de passe du point d'accès, et le dépôt GitHub est public. Voir `docs/METHODE.md`.
