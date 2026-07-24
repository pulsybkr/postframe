# Postframe frontend

Application React qui fournit la bibliothèque, l’authentification et l’éditeur de visuels. Elle consomme l’API Rails et ne contient aucune clé Cloudinary ni logique de persistance métier.

## Stack

- React 19, TypeScript et Vite 8
- Fabric.js pour le canevas, les calques et l’export PNG
- Phosphor Icons pour les icônes
- react-hot-toast pour les notifications
- Oxlint pour le lint

## Démarrer

Le démarrage via Docker Compose à la racine du dépôt est recommandé :

```bash
cp ../.env.example ../.env
cd ..
docker compose up --build
```

Pour travailler uniquement sur le frontend :

```bash
npm install
cp .env.example .env
npm run dev
```

Variables disponibles :

```dotenv
VITE_API_URL=http://localhost:3001
```

`VITE_API_URL` est utilisé uniquement en développement. En production, il doit rester vide : le client appelle alors `/api` et Vercel transmet la requête à Render.

## Commandes

```bash
npm run dev
npm run lint
npm run build
npm run preview
```

## Architecture

```text
src/
├── App.tsx                     point d’entrée, session, navigation et opérations de projets
├── pages/
│   ├── PublicHome.tsx          accueil non connecté
│   ├── Dashboard.tsx           bibliothèque privée
│   └── EditorWorkspace.tsx     orchestration de l’éditeur et de la sauvegarde
├── components/
│   ├── FabricCanvas.tsx        cycle de vie du canevas Fabric
│   ├── fabric/                  types, effets, métadonnées et commandes Fabric
│   ├── editor/                  inspecteur, outils, panneaux et viewport
│   ├── ProjectDialog.tsx       création ou import d’un projet
│   ├── AuthDialog.tsx          inscription et connexion
│   └── …                       composants de menus et dialogues réutilisables
├── lib/
│   ├── api.ts                  client HTTP et mapping API vers le modèle frontend
│   └── projects.ts             types et formats de projet
├── App.css                     point d’entrée des feuilles de styles
├── styles/                     styles séparés par surface fonctionnelle
└── index.css                   tokens et styles globaux
```

Les fichiers sont volontairement courts et orientés responsabilité. Aucun fichier source de l’éditeur ne dépasse 300 lignes : une modification d’interface se fait généralement dans `components/editor`, une modification du moteur dans `components/fabric`, et une modification de composition dans `FabricCanvas.tsx`.

Les composants ne contactent pas directement `fetch` à l’exception de l’export local. Les appels API passent par `src/lib/api.ts`, qui ajoute `credentials: 'include'` pour transmettre le cookie de session.

## Éditeur et persistance

`FabricCanvas` conserve deux représentations complémentaires :

1. Le JSON Fabric dans `project.content.fabric`, nécessaire pour rouvrir les calques et les modifier.
2. Un PNG aplati, produit par `exportPng()`, nécessaire pour l’aperçu de la bibliothèque et le téléchargement.

Lors d’une sauvegarde, `EditorWorkspace` demande les deux représentations puis envoie un `FormData` à l’API. Ne pas remplacer le JSON Fabric par le PNG : cela empêcherait l’édition ultérieure.

Les images ajoutées comme calques supplémentaires sont aujourd’hui converties en data URL et enregistrées dans le JSON Fabric. Leur taille est volontairement limitée à 2 Mo. Pour une évolution à grande échelle, créer des assets dédiés côté Rails et stocker leurs URLs Cloudinary dans le JSON Fabric.

### Organisation de l’éditeur Fabric

- `components/fabric/types.ts` contient le contrat public (`FabricCanvasHandle`, calques, filtres et réglages).
- `components/fabric/objectHelpers.ts` centralise la création des objets, les métadonnées `postframe*`, les presets de texte et le cadrage des images.
- `components/fabric/effects.ts` contient les filtres, réglages globaux et l’aplatissement final appliqué à l’export.
- `components/fabric/createCanvasApi.ts` expose les actions impératives utilisées par les panneaux, sans mélanger leur interface avec le cycle de vie React.
- `components/editor/EditorInspector.tsx` compose les panneaux de calques, image, texte, formes, réglages, format et filtre.
- `components/editor/useCanvasViewport.ts` gère le zoom, le déplacement et le redimensionnement de la zone de travail.

Pour ajouter une action, étendre d’abord `FabricCanvasHandle`, l’implémenter dans `createCanvasApi.ts`, puis l’exposer dans le panneau concerné. Les composants d’interface ne doivent pas manipuler directement les objets Fabric.

## API consommée

Les types de réponse sont centralisés dans `src/lib/api.ts`.

| Méthode | Route | Usage |
|---|---|---|
| `POST` | `/api/v1/registration` | inscription et ouverture de session |
| `POST` | `/api/v1/session` | connexion |
| `GET` | `/api/v1/session` | restauration de session |
| `DELETE` | `/api/v1/session` | déconnexion |
| `GET` | `/api/v1/projects` | bibliothèque |
| `GET` | `/api/v1/projects/:publicId` | chargement d’un projet |
| `POST` | `/api/v1/projects` | création |
| `PATCH` | `/api/v1/projects/:publicId` | sauvegarde, renommage et rendu PNG |
| `DELETE` | `/api/v1/projects/:publicId` | suppression |

Les créations et mises à jour utilisent du `multipart/form-data` afin de transférer l’image source et le PNG final. Le champ `content_json` contient le JSON Fabric sérialisé.

## Ajouter une fonctionnalité d’édition

1. Ajouter le contrat de l’opération dans `components/fabric/types.ts`.
2. Implémenter l’action dans `components/fabric/createCanvasApi.ts`, puis appeler `emitChange()` après chaque modification.
3. Ajouter ou modifier un panneau dans `components/editor/` et le connecter via `EditorInspector.tsx`.
4. Vérifier que l’opération est reflétée par `exportPng()` si elle modifie le rendu final.
5. Tester un nouveau projet, puis la fermeture, la réouverture, la sauvegarde et l’export du même projet.

Les objets Fabric reçoivent des métadonnées `postframe*` afin de préserver leur rôle dans les calques. Les contrôles de sélection sont configurés dans le même composant pour rester visibles sur les images claires comme sombres.

## Déploiement Vercel

Les styles sont répartis dans `src/styles/` par surface (`dashboard`, dialogues de projet, éditeur, inspecteur et responsive). `App.css` ne fait que les importer dans un ordre stable. Ajouter les styles d’un nouveau panneau dans la feuille la plus proche de sa responsabilité, plutôt que de recréer une feuille globale.

Le fichier `vercel.json` :

- compile avec `npm run build` ;
- sert `dist` ;
- réécrit `/api/*` vers le service Render ;
- renvoie les routes frontend vers `index.html`.

Avant de déployer, vérifier que l’URL Render définie dans `vercel.json` correspond au service réel. Ne jamais exposer les secrets Cloudinary dans une variable `VITE_*`.
