# Postframe API

API Ruby on Rails responsable des comptes, sessions, projets, rendu PNG enregistré et stockage des médias. Le frontend React assure l’édition du canevas, tandis que cette application gère l’autorisation et la persistance.

## Stack

- Ruby 3.4 et Rails 8.1 en mode API
- PostgreSQL
- Active Storage, disque local en développement et Cloudinary en production
- Cookies de session Rails, `bcrypt` pour les mots de passe
- Rack CORS pour le frontend séparé
- Minitest, RuboCop, Brakeman et Bundler Audit

## Démarrer

Utiliser Docker Compose depuis la racine du dépôt :

```bash
cp ../.env.example ../.env
cd ..
docker compose up --build
```

Le backend écoute sur <http://localhost:3001>, avec un contrôle de santé disponible sur <http://localhost:3001/up>.

Pour exécuter une commande Rails dans Docker :

```bash
docker compose exec backend bin/rails db:prepare
docker compose run --rm -e RAILS_ENV=test backend bin/rails test
```

## Variables d’environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | URL PostgreSQL. En développement, son absence active la base Compose locale. |
| `TEST_DATABASE_URL` | Base PostgreSQL dédiée aux tests. Fournie par Compose. |
| `CORS_ORIGINS` | Origines frontend autorisées, séparées par des virgules. |
| `CLOUDINARY_CLOUD_NAME` | Nom du cloud Cloudinary. |
| `CLOUDINARY_API_KEY` | Clé API Cloudinary. |
| `CLOUDINARY_API_SECRET` | Secret Cloudinary, serveur uniquement. |
| `CLOUDINARY_FOLDER` | Dossier de rangement des médias. |
| `SECRET_KEY_BASE` | Secret Rails obligatoire en production. |
| `APP_HOST` | Hôte utilisé par Rails pour certains liens en production. |

Quand les trois variables Cloudinary sont absentes en développement, Active Storage utilise `storage/`. En production, Cloudinary est obligatoire.

## Architecture

```text
app/
├── controllers/api/v1/
│   ├── registrations_controller.rb  inscription
│   ├── sessions_controller.rb       connexion, session et déconnexion
│   └── projects_controller.rb       CRUD de projets et pièces jointes
├── controllers/concerns/
│   └── authentication.rb            lecture et création de la session courante
├── models/
│   ├── user.rb                      compte et mot de passe sécurisé
│   ├── session.rb                   session persistée
│   └── project.rb                   projet, validations et Active Storage
└── models/current.rb                contexte request-local de l’utilisateur
```

Le contrôleur `Api::V1::BaseController` centralise les erreurs JSON et désactive le cache des réponses authentifiées. Toute nouvelle route authentifiée doit s’appuyer sur `Current.user`, jamais sur un identifiant fourni par le client.

## Modèle de projet

Un projet appartient à un utilisateur et contient :

- `public_id`, identifiant aléatoire public de 12 caractères, utilisé dans les URLs ;
- nom, format et dimensions du canevas ;
- couleur de fond ;
- `content`, document JSON Fabric rééditable ;
- `image`, image source facultative ;
- `rendered_image`, PNG aplati final.

Les pièces jointes passent par Active Storage. Les validations acceptent les sources JPEG, PNG et WebP jusqu’à 10 Mo, et limitent le rendu final à un PNG de 10 Mo. Le PNG final doit être chargé par la bibliothèque en priorité car il représente le rendu sauvegardé.

## Contrat HTTP

Toutes les routes applicatives sont préfixées par `/api/v1`.

| Méthode | Route | Authentification | Description |
|---|---|---|---|
| `POST` | `/registration` | non | crée un utilisateur et sa session |
| `POST` | `/session` | non | ouvre une session |
| `GET` | `/session` | cookie | retourne l’utilisateur courant |
| `DELETE` | `/session` | cookie | détruit la session |
| `GET` | `/projects` | cookie | retourne les projets de l’utilisateur courant |
| `GET` | `/projects/:public_id` | cookie | retourne un projet de l’utilisateur courant |
| `POST` | `/projects` | cookie | crée un projet |
| `PATCH` | `/projects/:public_id` | cookie | met à jour projet, JSON et médias |
| `DELETE` | `/projects/:public_id` | cookie | supprime le projet |

Les créations et mises à jour de projets acceptent du `multipart/form-data` :

```text
project[name]
project[format][id|label|description|width|height]
project[background_color]
project[content_json]
project[image]
project[rendered_image]
```

`content_json` doit être un objet JSON. Les erreurs de validation renvoient `422` avec `error.fields`, une ressource d’un autre utilisateur renvoie `404` et une requête invalide renvoie `400`.

## Base de données et migrations

```bash
bin/rails db:prepare
bin/rails db:migrate
bin/rails db:rollback
bin/rails db:schema:dump
```

Créer une migration pour chaque changement de schéma :

```bash
bin/rails generate migration AddExampleToProjects example:string
```

Ne pas modifier manuellement une migration déjà déployée. Ajouter une nouvelle migration, puis tester une base existante avec `db:prepare`.

## Tests et qualité

```bash
bin/rails test
bin/rubocop
bin/brakeman --no-pager
bundle exec bundler-audit check --update
```

Les tests d’intégration couvrent l’authentification, le cloisonnement des projets par utilisateur, les validations, le JSON Fabric et le stockage du PNG final.

## CORS et médias locaux

Le frontend de développement tourne sur un autre port. `config/initializers/cors.rb` autorise les routes API et les routes Active Storage pour les origines définies par `CORS_ORIGINS`.

Une modification de cet initializer nécessite un redémarrage complet de Rails. Si Fabric ne peut pas charger une image locale, vérifier d’abord l’origine configurée et les en-têtes CORS sur `/rails/active_storage/*`.

## Déploiement Render

`render.yaml` décrit un service Docker et une base PostgreSQL. Le `Dockerfile` utilise `bin/docker-entrypoint`, qui exécute `bin/rails db:prepare` avant le lancement de Rails. Les migrations sont donc appliquées au déploiement.

Les secrets Cloudinary et `CORS_ORIGINS` sont volontairement déclarés avec `sync: false` dans Render : les renseigner dans le tableau de bord Render, sans les committer.
