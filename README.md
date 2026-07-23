# Postframe

Le périmètre fonctionnel, les choix techniques et la feuille de route sont détaillés dans le [cahier des charges du projet](docs/PROJECT_PLAN.md).

Socle technique du mini-éditeur de visuels : React/Vite côté client, Rails API côté serveur, PostgreSQL pour les données et Cloudinary pour les images.

## Lancer le projet en local

Prérequis : Docker et Docker Compose.

```bash
cp .env.example .env
docker compose up --build
```

Puis ouvrir :

- front : <http://localhost:5173>
- API : <http://localhost:3001/api/v1/status>
- health check : <http://localhost:3001/up>

Par défaut, Docker utilise PostgreSQL dans son propre volume. Pour partager les mêmes données entre plusieurs ordinateurs, créer une base Render séparée `postframe-dev-db`, puis renseigner son **External Database URL** dans `DATABASE_URL` de `.env`. Le guide complet est disponible dans [l’environnement de développement partagé](docs/DEVELOPMENT_ENVIRONMENT.md). Ne jamais utiliser la base de production pour le développement.

L’application permet maintenant de créer un compte avec un prénom, un email et un mot de passe. La connexion est conservée par un cookie de session chiffré. Les requêtes du frontend utilisent donc systématiquement `credentials: include`.

Cloudinary est facultatif en local. Sans les trois identifiants Cloudinary, Active Storage utilise `backend/storage`. Pour le tester, renseigner dans `.env` les valeurs données par le dashboard Cloudinary :

```dotenv
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

Ne jamais committer `.env` ou les identifiants Cloudinary.

`NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` n'est pas utilisé : le projet est en React/Vite, pas Next.js, et les envois passeront par Rails/Active Storage. La clé secrète Cloudinary ne doit jamais être exposée dans une variable front `VITE_*` ou `NEXT_PUBLIC_*`.

## Déployer l'API sur Render

Le fichier `render.yaml` décrit un Web Service Docker et une base PostgreSQL dans la région de Francfort.

1. Pousser la branche `main` sur GitHub ou GitLab.
2. Dans Render, choisir **New > Blueprint** et connecter le dépôt.
3. Render détecte `render.yaml`.
4. Renseigner les variables demandées :
   - `CLOUDINARY_CLOUD_NAME` : nom du cloud ;
   - `CLOUDINARY_API_KEY` : clé API ;
   - `CLOUDINARY_API_SECRET` : secret API ;
   - `CORS_ORIGINS` : mettre temporairement `http://localhost:5173`, puis l'URL Vercel exacte après son premier déploiement.
5. Créer les services et attendre que `/up` soit vert.

L'URL de l'API sera de la forme `https://postframe-api.onrender.com` (le nom final peut varier).

## Déployer le front sur Vercel

1. Importer le même dépôt dans Vercel.
2. Définir **Root Directory** sur `frontend`.
3. Vercel détecte Vite grâce à `frontend/vercel.json`.
4. Vérifier dans `frontend/vercel.json` que la destination de la réécriture `/api/:path*` correspond bien à l’URL Render réelle. La valeur fournie est `https://postframe-api.onrender.com`.
5. Ne pas définir `VITE_API_URL` dans Vercel. En production, React appelle `/api` sur son propre domaine et Vercel transmet la requête à Render. Le cookie de session reste ainsi sur le domaine du frontend.
6. Déployer, puis reporter l'URL obtenue dans `CORS_ORIGINS` sur Render, sans slash final :

```dotenv
CORS_ORIGINS=https://postframe.vercel.app
```

Render doit redémarrer après cette modification. La page Vercel doit ensuite afficher l'API et PostgreSQL comme connectés.

## Commandes utiles

```bash
docker compose up --build
docker compose down
docker compose logs -f backend
docker compose run --rm -e RAILS_ENV=test backend bash -c "bin/rails db:prepare && bin/rails test"
docker compose exec backend bin/rails db:migrate
docker compose exec frontend npm run lint
docker compose exec frontend npm run build
```

Les données PostgreSQL restent dans un volume Docker après `docker compose down`. Utiliser `docker compose down -v` uniquement si leur suppression est volontaire.

## Variables d'environnement

| Variable | Local | Production | Usage |
|---|---|---|---|
| `DATABASE_URL` | vide : fournie par Compose ; renseignée : base de développement Render partagée | fournie par Render | connexion PostgreSQL |
| `VITE_API_URL` | `http://localhost:3001` | non définie | URL directe de l'API, développement uniquement |
| `CORS_ORIGINS` | `http://localhost:5173` | URL Vercel | origines autorisées par Rails |
| `CLOUDINARY_CLOUD_NAME` | facultative | obligatoire | nom du cloud Cloudinary |
| `CLOUDINARY_API_KEY` | facultative | obligatoire | clé API Cloudinary |
| `CLOUDINARY_API_SECRET` | facultative | obligatoire | secret Cloudinary, back-end uniquement |
| `CLOUDINARY_FOLDER` | `postframe-development` | `postframe-production` | séparation des médias |
| `SECRET_KEY_BASE` | gérée par Rails | générée par Render | signature Rails |

## API d’authentification

| Méthode | Route | Fonction |
|---|---|---|
| `POST` | `/api/v1/registration` | créer un compte et ouvrir une session |
| `POST` | `/api/v1/session` | se connecter |
| `GET` | `/api/v1/session` | récupérer l’utilisateur courant |
| `DELETE` | `/api/v1/session` | se déconnecter |

## État actuel

- accueil public, modale d’authentification et bibliothèque vide responsive ;
- API Rails avec endpoint de statut ;
- inscription, connexion et déconnexion avec cookie de session sécurisé ;
- modèles `User` et `Session` avec tests d’intégration ;
- vérification réelle de PostgreSQL depuis le front ;
- Active Storage configuré pour Cloudinary en production ;
- environnements Docker Compose, Vercel et Render préparés ;
- le modèle `Project`, Fabric.js et l’upload d’image restent à développer.
