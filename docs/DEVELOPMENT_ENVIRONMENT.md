# Environnement de développement partagé

Postframe peut utiliser une base PostgreSQL Render dédiée au développement. Les comptes, sessions et futurs projets sont alors les mêmes depuis chaque ordinateur, tout en restant séparés de la production.

## Créer la base Render

Dans le dashboard Render, créer une base PostgreSQL nommée `postframe-dev-db` dans la même région que les autres services, puis ouvrir **Connect** et copier l’**External Database URL**. Ne pas utiliser l’URL interne : elle ne fonctionne que depuis les services Render.

Ne jamais réutiliser `postframe-db`, qui est la base de production.

## Connecter un poste de développement

Dans le fichier local `.env`, ajouter l’URL externe complète :

```dotenv
DATABASE_URL=postgresql://utilisateur:mot-de-passe@hote:5432/postframe_development?sslmode=require
```

Puis démarrer normalement :

```bash
docker compose up --build
```

Le conteneur Rails exécute `bin/rails db:prepare` au démarrage. Les migrations nécessaires sont donc appliquées à la base partagée. Tous les postes qui utilisent la même valeur `DATABASE_URL` voient les mêmes données.

Si `DATABASE_URL` est vide ou absente, Docker Compose continue d’utiliser son PostgreSQL local. La base locale reste pratique pour des essais isolés et les tests automatisés continuent d’utiliser `TEST_DATABASE_URL`, jamais la base de développement partagée.

## Règles de sécurité

- Ne pas committer `.env` ni l’URL PostgreSQL.
- Réserver `postframe-dev-db` au développement. La production utilise uniquement `postframe-db`.
- Ne partager l’URL que dans un gestionnaire de secrets ou un canal privé de l’équipe.
- Changer le mot de passe de la base si son URL a été exposée.
