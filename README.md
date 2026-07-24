# Postframe

Postframe est un éditeur de visuels pour les réseaux sociaux. Il permet de partir d’une image ou d’un format vide, de composer un visuel avec du texte et des éléments graphiques, puis de conserver à la fois le projet rééditable et son rendu final en PNG.

## Démonstration et dépôt

- Interface déployée : à renseigner après le déploiement Vercel.
- API déployée : à renseigner après le déploiement Render.
- Dépôt : <https://github.com/pulsybkr/postframe>

## Lancer le projet en local

Prérequis : Docker et Docker Compose.

```bash
cp .env.example .env
docker compose up --build
```

Les services sont ensuite accessibles ici :

- Frontend : <http://localhost:5173>
- API Rails : <http://localhost:3001>
- Vérification de santé : <http://localhost:3001/up>

Les migrations sont exécutées au démarrage du backend. Pour les appliquer manuellement :

```bash
docker compose exec backend bin/rails db:prepare
```

### Commandes de vérification

```bash
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
docker compose run --rm -e RAILS_ENV=test backend bin/rails test
```

## Choix techniques

### Frontend

- **React + Vite + TypeScript** : une interface réactive, typée et rapide à démarrer, avec une séparation nette entre pages, composants et appels API.
- **Fabric.js** : gère le canevas, les objets déplaçables, les calques, le texte, les formes et l’export PNG. Le projet Fabric est sérialisé pour permettre une reprise fidèle de l’édition.
- **Phosphor Icons** : icônes cohérentes et légères pour les actions de l’éditeur.
- **react-hot-toast** : retours immédiats après une sauvegarde, une erreur d’import ou une action utilisateur.

### Backend

- **Ruby on Rails API** : gère l’authentification, l’autorisation, les projets et la bibliothèque.
- **PostgreSQL** : stocke les utilisateurs, sessions, métadonnées de projets et JSON de composition Fabric.
- **Active Storage + Cloudinary** : stocke les images importées et les PNG finaux. En local, Active Storage utilise le disque si Cloudinary n’est pas configuré.
- **Cookie de session chiffré** : une bibliothèque privée est associée à chaque utilisateur, sans exposer de jeton dans le navigateur.

## Fonctionnalités réalisées

### Socle demandé

- Import d’une image JPEG, PNG ou WebP depuis l’ordinateur.
- Création d’un projet vierge aux formats carré, portrait, vertical ou paysage.
- Ajout de plusieurs zones de texte, déplacement direct sur le canevas, couleur, taille, police, graisse, italique, soulignement, alignement et contour.
- Filtres noir et blanc, sépia, luminosité et contraste, ainsi que des réglages globaux complémentaires.
- Aperçu fidèle dans l’éditeur et export PNG.
- À chaque sauvegarde, le PNG aplati est envoyé au backend dans `rendered_image` et persiste via Active Storage.
- Sauvegarde de la structure Fabric dans PostgreSQL afin de rouvrir et modifier un projet ultérieurement.
- Galerie privée affichant le rendu final de chaque projet et permettant de le rouvrir.
- Interface responsive, utilisable sur desktop et mobile.

### Bonus réalisés

- Authentification par email et mot de passe, inscription avec prénom, session persistante.
- Système de calques, sélection, suppression, glisser-déposer pour changer l’ordre.
- Ajout de formes, import d’images supplémentaires, recadrage, zoom et déplacement du canevas.
- Formats réseaux sociaux, fond personnalisable et format transparent.
- Renommage, suppression avec confirmation et téléchargement depuis la bibliothèque.
- Identifiants publics de projets, plutôt que des identifiants de base de données séquentiels.

## Organisation de la persistance

Chaque projet Rails contient :

- les dimensions et le format du canevas ;
- la couleur de fond ;
- le JSON Fabric dans `content`, pour rééditer les calques ;
- l’image source éventuelle ;
- le PNG final aplati dans `rendered_image`.

La bibliothèque utilise en priorité `rendered_image`, ce qui garantit que son aperçu correspond au rendu enregistré. L’image source et le PNG final sont servis par Active Storage, avec Cloudinary en production.

## Variables d’environnement

Créer un fichier `.env` à partir de `.env.example`. Les valeurs importantes sont :

```dotenv
DATABASE_URL=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=postframe-development
CORS_ORIGINS=http://localhost:5173
```

`NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` n’est pas utilisé : les uploads transitent par Rails et la clé secrète Cloudinary ne doit jamais être exposée côté frontend.

Pour travailler depuis plusieurs ordinateurs, `DATABASE_URL` peut viser une base PostgreSQL de développement hébergée. Ne jamais utiliser la base de production à cette fin.

## Déploiement

### API sur Render

Le fichier `render.yaml` crée le service Rails et une base PostgreSQL. Le Dockerfile lance `bin/rails db:prepare` avant le serveur, donc les migrations en attente sont appliquées à chaque déploiement.

Renseigner manuellement dans Render :

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CORS_ORIGINS`, avec l’URL Vercel finale sans slash terminal

### Frontend sur Vercel

Déployer le dossier `frontend` comme répertoire racine. En production, le frontend appelle `/api` et Vercel relaie les requêtes vers Render grâce à `frontend/vercel.json`.

Après le déploiement, reporter l’URL publique de l’interface dans la section « Démonstration et dépôt », puis l’envoyer à `caroline.maze@cliking.co`.

## Limites et améliorations possibles

- Les images ajoutées comme calques supplémentaires sont actuellement intégrées au JSON Fabric. Une version de production les stockerait comme assets Cloudinary séparés.
- Le bundle Fabric est conséquent. Un chargement différé de l’éditeur réduirait le JavaScript initial de la bibliothèque.
- Il n’y a pas encore de légende de publication associée à un projet, ni de rendu vidéo animé.
- Les tests couvrent les routes Rails principales, l’authentification et la persistance. Des tests end-to-end navigateur renforceraient la validation du rendu visuel.
