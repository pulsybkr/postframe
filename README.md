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
4. Ajouter la variable d'environnement :

```dotenv
VITE_API_URL=https://URL-DE-L-API.onrender.com
```

5. Déployer, puis reporter l'URL obtenue dans `CORS_ORIGINS` sur Render, sans slash final :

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
| `DATABASE_URL` | fournie par Compose | fournie par Render | connexion PostgreSQL |
| `VITE_API_URL` | `http://localhost:3001` | URL Render | URL de l'API utilisée par React |
| `CORS_ORIGINS` | `http://localhost:5173` | URL Vercel | origines autorisées par Rails |
| `CLOUDINARY_CLOUD_NAME` | facultative | obligatoire | nom du cloud Cloudinary |
| `CLOUDINARY_API_KEY` | facultative | obligatoire | clé API Cloudinary |
| `CLOUDINARY_API_SECRET` | facultative | obligatoire | secret Cloudinary, back-end uniquement |
| `CLOUDINARY_FOLDER` | `postframe-development` | `postframe-production` | séparation des médias |
| `SECRET_KEY_BASE` | gérée par Rails | générée par Render | signature Rails |

## État actuel

- front responsive minimal ;
- API Rails avec endpoint de statut ;
- vérification réelle de PostgreSQL depuis le front ;
- Active Storage configuré pour Cloudinary en production ;
- environnements Docker Compose, Vercel et Render préparés ;
- aucun modèle métier ni upload d'image pour le moment.
