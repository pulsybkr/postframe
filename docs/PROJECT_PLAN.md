# Postframe — Cahier des charges et feuille de route

Ce document définit le périmètre fonctionnel, les choix techniques et l’ordre d’implémentation de Postframe. Il sert de référence commune pendant le développement.

## 1. Vision du produit

Postframe est une application web de création de visuels pour les réseaux sociaux. L’utilisateur importe une image, choisit un format, ajoute du texte et des filtres, puis enregistre le rendu final dans une bibliothèque.

Parcours principal :

1. Importer une image JPEG, PNG ou WebP.
2. Choisir un format social : carré, portrait ou story.
3. Positionner et ajuster l’image dans le cadre.
4. Ajouter et personnaliser du texte.
5. Appliquer un filtre visuel.
6. Générer une image finale aplatie.
7. Enregistrer le visuel via l’API Rails.
8. Retrouver, télécharger ou supprimer le visuel depuis la bibliothèque.

## 2. Périmètre et priorités

- **P0 — indispensable** : parcours complet de l’import jusqu’à l’enregistrement et l’affichage dans la bibliothèque.
- **P1 — différenciant** : fonctions qui améliorent réellement l’expérience d’édition.
- **P2 — amélioration** : fonctions à ajouter uniquement après stabilisation du socle.

L’objectif est de livrer chaque étape sous une forme testable et déployable, sans attendre que toutes les fonctionnalités soient terminées.

## 3. Architecture retenue

```text
Navigateur
  React + TypeScript + Vite
        |
        | JSON et multipart/form-data
        v
API Ruby on Rails
  métadonnées ----------> PostgreSQL
  pièces jointes --------> Active Storage ----------> Cloudinary

Déploiement :
  Frontend  -> Vercel
  API + DB  -> Render
  Images    -> Cloudinary
```

Le navigateur utilise Fabric.js pour construire un projet rééditable et fabriquer le rendu final dans un canvas. L’état Fabric est enregistré en JSON versionné. Le rendu final est transformé en `Blob`, envoyé à Rails avec `FormData`, puis attaché au projet avec Active Storage. Les secrets Cloudinary restent exclusivement côté backend.

## 4. Technologies retenues

### 4.1 Socle déjà installé

| Domaine | Technologie | Rôle |
|---|---|---|
| Frontend | React 19 | Interface utilisateur et composants |
| Frontend | TypeScript 6 | Typage et fiabilité du code |
| Frontend | Vite 8 | Serveur de développement et build de production |
| Backend | Ruby 3.4 / Rails 8.1 en mode API | API REST, validations et logique métier |
| Base de données | PostgreSQL 17 | Métadonnées des visuels |
| Stockage | Active Storage + Cloudinary | Stockage durable des images |
| Développement local | Docker Compose | Lancement reproductible du front, de l’API et de PostgreSQL |
| Production | Vercel | Hébergement du frontend |
| Production | Render | Hébergement de Rails et PostgreSQL |
| Qualité backend | Minitest, RuboCop, Brakeman, bundler-audit | Tests, style et sécurité |

### 4.2 Bibliothèques frontend prévues

Ces dépendances seront ajoutées au moment où leur fonctionnalité sera développée.

| Bibliothèque | Usage prévu |
|---|---|
| `fabric` | Canvas, objets éditables, texte, calques, filtres, sérialisation JSON et export |
| `zustand` | État de l’éditeur, sélection des calques et historique annuler/rétablir |
| `@tanstack/react-query` | Requêtes API, cache, états de chargement et erreurs |
| `react-router-dom` | Navigation entre accueil, éditeur, bibliothèque et projet |
| `react-dropzone` | Import par clic et glisser-déposer |
| `idb` | Brouillons locaux dans IndexedDB, avec JSON et fichiers temporaires |
| `@phosphor-icons/react` | Icônes cohérentes pour les actions et outils |
| `zod` | Validation des données reçues par le frontend |
| Vitest + React Testing Library | Tests unitaires et tests de composants |
| Playwright | Tests de bout en bout du parcours principal |

Les dépendances doivent rester limitées à un besoin concret. Elles ne seront pas toutes installées dès le début.

## 5. Fonctionnalités à développer

### 5.1 Authentification et propriété des projets — P0

- [x] Inscription avec prénom, email et mot de passe.
- [x] Connexion avec email et mot de passe.
- [x] Déconnexion depuis le menu utilisateur.
- [x] Session persistée dans un cookie `HttpOnly`, `Secure` en production et `SameSite=Lax`.
- [x] Récupération de l’utilisateur courant au chargement de l’application.
- [ ] Protection de la bibliothèque, de l’éditeur et des projets.
- [x] Validation du prénom, normalisation de l’email et mot de passe d’au moins 8 caractères.
- [x] Messages distincts pour les erreurs de saisie et les erreurs réseau.
- [ ] Chaque requête de projet est limitée à l’utilisateur connecté.
- [ ] Aucune information ne permet d’ouvrir le projet d’un autre utilisateur.

L’authentification s’appuie sur le générateur natif de Rails 8, `bcrypt`, un modèle `Session` en base et un cookie de session chiffré. En production, les appels `/api/*` passent par une réécriture Vercel vers Render afin de conserver un échange même origine et de ne pas stocker de jeton dans `localStorage`.

Critères de validation : un visiteur peut créer un compte, rester connecté après actualisation, se déconnecter et ne peut pas accéder à la bibliothèque sans session valide.

### 5.2 Accueil et parcours principal — P0

- [ ] Route `/` : accueil inspiré des outils comme Figma.
- [x] Pour un visiteur : présentation courte, actions `Créer un compte` et `Se connecter`.
- [x] Inscription et connexion dans une modale simple afin d’éviter des pages intermédiaires inutiles.
- [x] Pour un utilisateur connecté : action principale `Créer un projet`.
- [ ] Affichage des projets récents pour continuer un travail existant.
- [x] État vide pédagogique lorsque la bibliothèque ne contient aucun projet.
- [x] Menu utilisateur avec prénom, email et déconnexion.
- [ ] Route `/projects/new` : nouvel éditeur.
- [ ] Route `/projects/:id` : ouverture et édition d’un projet existant.
- [ ] Page 404 simple pour les routes inconnues.

Le nombre de pages doit rester faible. Les confirmations, formulaires courts et réglages contextuels utilisent des modales ou panneaux seulement lorsque cela évite une rupture réelle dans le parcours.

### 5.3 Navigation et structure de l’éditeur — P0

- [ ] Barre supérieure avec retour à l’accueil, nom du projet et action d’enregistrement.
- [ ] Barre d’outils compacte avec icônes et libellés accessibles.
- [ ] Canvas central qui conserve un maximum d’espace disponible.
- [ ] Inspecteur contextuel qui change selon l’objet sélectionné.
- [ ] Liste des calques intégrée au même espace de travail.

Critères de validation : les routes fonctionnent après un rechargement direct sur Vercel et l’utilisateur comprend immédiatement comment revenir à ses projets.

### 5.4 Import d’image — P0

- [ ] Sélection d’un fichier depuis l’appareil.
- [ ] Import par glisser-déposer.
- [ ] Formats acceptés : JPEG, PNG et WebP.
- [ ] Taille maximale initiale : 10 Mo.
- [ ] Vérification du type, de la taille et du décodage réel de l’image.
- [ ] Aperçu immédiat sans envoi préalable au serveur.
- [ ] Messages explicites pour un type refusé, un fichier trop lourd ou une image illisible.
- [ ] Possibilité de remplacer l’image importée.

Critères de validation : un fichier valide apparaît dans l’éditeur, un fichier invalide n’est jamais ajouté, et chaque erreur indique une action possible.

### 5.5 Formats de publication — P0

- [ ] Carré `1:1` — 1080 × 1080 px.
- [ ] Portrait `4:5` — 1080 × 1350 px.
- [ ] Story `9:16` — 1080 × 1920 px.
- [ ] Changement de format sans déformer l’image.
- [ ] Affichage du format et des dimensions sélectionnés.
- [ ] Mise à l’échelle visuelle du canvas pour qu’il tienne dans l’écran.

Le canvas conserve toujours ses dimensions logiques d’export. Seul son affichage CSS est réduit dans l’interface.

### 5.6 Placement de l’image — P0

- [ ] Remplissage automatique du cadre en mode `cover`.
- [ ] Déplacement horizontal et vertical à la souris ou au toucher.
- [ ] Zoom avant et arrière avec limites raisonnables.
- [ ] Bouton de recentrage.
- [ ] Conservation de la position lors d’une modification de texte ou de filtre.

### 5.7 Calques de texte — P0

- [ ] Ajout d’un ou plusieurs textes.
- [ ] Modification du contenu.
- [ ] Déplacement au pointeur et au toucher.
- [ ] Redimensionnement visuel du bloc sélectionné.
- [ ] Choix de la taille, de la couleur et de l’alignement.
- [ ] Choix parmi une petite liste de polices web fiables.
- [ ] Gras et italique lorsque la police le permet.
- [ ] Suppression du calque sélectionné.
- [ ] Désélection en cliquant en dehors d’un élément.
- [ ] Contour de sélection visible dans l’éditeur mais absent de l’export.

### 5.8 Filtres d’image — P0

- [ ] Aucun filtre.
- [ ] Noir et blanc.
- [ ] Sépia.
- [ ] Luminosité réglable.
- [ ] Contraste réglable.
- [ ] Réinitialisation de tous les réglages.
- [ ] Aperçu identique au rendu exporté.

Les filtres sont non destructifs : ils modifient l’état de l’éditeur, jamais le fichier source.

### 5.9 Export du rendu — P0

- [ ] Génération du visuel aux dimensions exactes du format choisi.
- [ ] Masquage des poignées, guides et éléments d’interface avant export.
- [ ] Création d’un `Blob` PNG par défaut.
- [ ] Option JPEG avec niveau de qualité contrôlé si nécessaire.
- [ ] Bouton de téléchargement local.
- [ ] Vérification que l’aperçu et le fichier téléchargé sont identiques.

Le rendu doit être aplati : l’image, les textes et les filtres sont fusionnés dans un seul fichier prêt à publier.

### 5.10 Enregistrement via l’API — P0

- [ ] Création d’un projet par requête `multipart/form-data`.
- [ ] Envoi du rendu final sans conversion en Base64.
- [ ] Envoi des métadonnées et de l’état Fabric.js en JSON versionné.
- [ ] Indicateur de progression ou d’attente pendant l’enregistrement.
- [ ] Confirmation après succès.
- [ ] Message et bouton de nouvelle tentative en cas d’échec.
- [ ] Prévention des doubles enregistrements pendant une requête active.

### 5.11 Bibliothèque — P0

- [ ] Bibliothèque privée appartenant à l’utilisateur connecté.
- [ ] Liste paginée des projets enregistrés.
- [ ] Grille responsive avec miniature et date de création.
- [ ] État vide invitant à créer le premier projet.
- [ ] Squelette de chargement.
- [ ] Affichage clair des erreurs API.
- [ ] Ouverture directe d’un projet pour continuer son édition.
- [ ] Téléchargement de l’image finale.
- [ ] Suppression avec confirmation.

### 5.12 Détail d’un projet — P0

- [ ] Rendu en grand format.
- [ ] Titre, légende, format, dimensions et date.
- [ ] Téléchargement.
- [ ] Suppression.
- [ ] Retour vers la bibliothèque.

### 5.13 Responsive et accessibilité — P0

- [ ] Interface utilisable sur ordinateur, tablette et mobile.
- [ ] Sur ordinateur : canvas central, outils et propriétés en panneaux latéraux.
- [ ] Sur mobile : canvas visible et outils regroupés dans un panneau inférieur.
- [ ] Boutons tactiles d’au moins 44 × 44 px.
- [ ] Navigation clavier pour les contrôles hors canvas.
- [ ] Libellés accessibles pour les icônes et champs.
- [ ] Contrastes lisibles et focus clavier visible.
- [ ] Respect de `prefers-reduced-motion` pour les animations décoratives.

## 6. Fonctionnalités différenciantes — P1

- [ ] Liste ordonnée des calques avec sélection, renommage et réorganisation.
- [ ] Verrouillage et masquage temporaire d’un calque.
- [ ] Annuler et rétablir les actions de l’éditeur.
- [ ] Raccourcis : suppression, duplication, annuler/rétablir et déplacement fin.
- [ ] Duplication d’un calque de texte.
- [ ] Guides d’alignement et zone de sécurité propre à chaque format.
- [ ] Sauvegarde automatique d’un brouillon dans le navigateur.
- [ ] Réouverture d’un visuel existant avec son état éditable.
- [ ] Duplication d’un visuel existant.
- [ ] Renommage depuis la bibliothèque.
- [ ] Recadrage plus précis de l’image source.
- [ ] Champ de légende associé au visuel.

## 7. Améliorations possibles — P2

- [ ] Modèles graphiques prédéfinis.
- [ ] Palettes de couleurs et styles de texte enregistrés.
- [ ] Recherche, tri et filtres dans la bibliothèque.
- [ ] Pagination infinie si la volumétrie le justifie.
- [ ] Polices personnalisées ou charte de marque.
- [ ] Choix avancé de la qualité d’export JPEG.
- [ ] Historique des versions d’un visuel.
- [ ] Partage par lien public.

## 8. Modèle de données prévu

### Table `users`

| Champ | Type | Règle |
|---|---|---|
| `id` | bigint | Clé primaire |
| `first_name` | string | Obligatoire |
| `email_address` | string | Obligatoire, normalisé et unique |
| `password_digest` | string | Mot de passe chiffré par `bcrypt` |
| `created_at` | datetime | Géré par Rails |
| `updated_at` | datetime | Géré par Rails |

### Table `sessions`

| Champ | Type | Règle |
|---|---|---|
| `id` | bigint | Identifiant conservé dans le cookie chiffré |
| `user_id` | bigint | Utilisateur propriétaire de la session |
| `ip_address` | string | Information de sécurité |
| `user_agent` | string | Information de sécurité |
| `created_at` | datetime | Début de la session |
| `updated_at` | datetime | Géré par Rails |

### Table `projects`

| Champ | Type | Règle |
|---|---|---|
| `id` | bigint | Clé primaire |
| `user_id` | bigint | Propriétaire du projet, obligatoire |
| `title` | string | Obligatoire, longueur limitée |
| `caption` | text | Facultatif |
| `format` | string | `square`, `portrait` ou `story` |
| `width` | integer | Largeur logique de l’export |
| `height` | integer | Hauteur logique de l’export |
| `editor_state` | jsonb | État versionné nécessaire pour rééditer |
| `created_at` | datetime | Géré par Rails |
| `updated_at` | datetime | Géré par Rails |

Pièces jointes Active Storage :

- `rendered_image` : fichier final aplati, obligatoire.
- `source_image` : image originale, facultative au premier jalon mais nécessaire pour une réédition de qualité.

Exemple d’état éditable :

```json
{
  "version": 1,
  "format": "portrait",
  "background": {
    "x": 0,
    "y": -120,
    "scale": 1.25,
    "brightness": 0.1,
    "contrast": 0,
    "filter": "none"
  },
  "textLayers": [
    {
      "id": "text-1",
      "text": "Nouveau visuel",
      "x": 120,
      "y": 180,
      "width": 840,
      "fontSize": 72,
      "fontFamily": "Inter",
      "fontStyle": "bold",
      "fill": "#ffffff",
      "align": "center",
      "rotation": 0
    }
  ]
}
```

Le champ `version` permettra de faire évoluer la structure sans rendre les anciennes créations illisibles.

## 9. Contrat de l’API

Préfixe recommandé : `/api/v1`.

| Méthode | Route | Fonction |
|---|---|---|
| `POST` | `/api/v1/registrations` | Créer un utilisateur et ouvrir sa session |
| `POST` | `/api/v1/session` | Se connecter |
| `GET` | `/api/v1/session` | Récupérer l’utilisateur courant |
| `DELETE` | `/api/v1/session` | Se déconnecter |
| `GET` | `/api/v1/projects` | Lister les projets de l’utilisateur |
| `GET` | `/api/v1/projects/:id` | Consulter son projet |
| `POST` | `/api/v1/projects` | Créer un projet et envoyer ses images |
| `PATCH` | `/api/v1/projects/:id` | Modifier ses métadonnées ou son rendu |
| `DELETE` | `/api/v1/projects/:id` | Supprimer le projet et ses pièces jointes |

Une réponse de projet devra notamment fournir :

- son identifiant et ses métadonnées ;
- son `editor_state` lorsque nécessaire ;
- une URL d’image finale ;
- une URL de miniature optimisée par Cloudinary ;
- les dates de création et de modification.

Les erreurs utilisent un format JSON homogène avec un code, un message utilisateur et, si utile, les erreurs par champ.

## 10. Pipeline d’édition et d’enregistrement

1. Le frontend crée une URL locale temporaire pour afficher le fichier choisi.
2. L’image est décodée et chargée comme arrière-plan du canvas.
3. Le canvas travaille avec les dimensions logiques du format sélectionné.
4. Les textes et réglages sont conservés comme état structuré.
5. Au moment de l’export, les contrôles de sélection sont masqués.
6. Le canvas génère un `Blob` à sa résolution native.
7. Le frontend construit un `FormData` avec le rendu et les métadonnées.
8. Rails valide les données, crée le visuel et attache le fichier.
9. Active Storage envoie le fichier vers Cloudinary.
10. L’API retourne le visuel sérialisé pour mettre à jour la bibliothèque.

Les URL locales doivent être libérées après usage. Le Base64 est évité pour ne pas augmenter inutilement la taille des requêtes et la mémoire utilisée.

## 11. Validation, sécurité et configuration

- Les clés `CLOUDINARY_API_KEY` et `CLOUDINARY_API_SECRET` ne doivent jamais être exposées dans le frontend ni dans Git.
- Les variables Cloudinary sont configurées uniquement dans Rails et Render.
- L’origine CORS de production doit être limitée au domaine Vercel réellement utilisé.
- L’API valide à nouveau le type MIME, la taille, le nom et la présence de l’image.
- Les paramètres Rails utilisent une liste blanche explicite.
- Les réponses ne doivent jamais révéler de secret ou de trace interne en production.
- Brakeman et bundler-audit sont exécutés régulièrement sur le backend.
- Les dépendances frontend et backend sont maintenues à jour par petits lots testés.

Variables Cloudinary du backend :

```dotenv
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=postframe
```

`NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` n’est pas nécessaire dans l’architecture retenue : le frontend envoie les fichiers à Rails, et Rails communique avec Cloudinary via Active Storage.

## 12. Stratégie de tests

### Backend

- Tests du modèle `Project` et de ses validations.
- Tests de requêtes pour chaque route de l’API.
- Test d’envoi multipart avec une image valide.
- Tests des fichiers refusés et des erreurs de validation.
- Test de suppression des pièces jointes.
- Test du format des réponses JSON.

### Frontend

- Tests de la validation des fichiers importés.
- Tests du store et des transformations de l’état de l’éditeur.
- Tests des changements de format et des filtres.
- Tests des états vide, chargement, succès et erreur.
- Tests de composants pour les formulaires et panneaux d’outils.

### Parcours de bout en bout

- Importer une image, ajouter un texte, appliquer un filtre et enregistrer.
- Vérifier que le visuel apparaît dans la bibliothèque.
- Ouvrir, télécharger puis supprimer le visuel.
- Exécuter au minimum le parcours critique sur desktop et mobile.

## 13. Feuille de route d’implémentation

### Jalon 0 — Environnement — terminé

- [x] Monorepo React et Rails.
- [x] PostgreSQL et Docker Compose en local.
- [x] Frontend déployable sur Vercel.
- [x] API et base PostgreSQL déployables sur Render.
- [x] Active Storage configuré avec Cloudinary.
- [x] Variables d’environnement documentées et exclues de Git.

### Jalon 1 — Authentification

- [x] Modèles `User` et `Session`.
- [x] Inscription avec prénom, email et mot de passe.
- [x] Connexion et déconnexion par cookie de session.
- [x] Récupération de l’utilisateur courant.
- [x] Interface React et modale d’authentification.
- [x] Accueil connecté avec bibliothèque vide.
- [x] Tests des parcours valides et invalides.

Livrable : un utilisateur peut créer son compte, rester connecté après actualisation, voir son accueil privé et se déconnecter.

### Jalon 2 — Données et API des projets

- [ ] Modèle `Project`, relation avec `User` et migration.
- [ ] Pièces jointes Active Storage.
- [ ] Endpoints CRUD et sérialisation JSON.
- [ ] Validations et tests de requêtes.
- [ ] Vérification réelle du stockage Cloudinary en production.

Livrable : un projet peut être créé, listé, consulté et supprimé via l’API par son propriétaire.

### Jalon 3 — Squelette de l’éditeur

- [ ] Routes et mise en page responsive.
- [ ] Import d’image.
- [ ] Canvas Fabric.js et sérialisation JSON.
- [ ] Formats 1:1, 4:5 et 9:16.
- [ ] Placement et zoom de l’image.

Livrable : une image locale peut être cadrée dans chaque format.

### Jalon 4 — Outils créatifs

- [ ] Ajout et édition des calques de texte.
- [ ] Déplacement et redimensionnement.
- [ ] Filtres et réglages d’image.
- [ ] Réinitialisation des outils.

Livrable : l’aperçu final peut être entièrement composé dans le navigateur.

### Jalon 5 — Export et sauvegarde

- [ ] Export natif PNG.
- [ ] Téléchargement local.
- [ ] Envoi multipart vers Rails.
- [ ] Gestion des états d’attente et d’erreur.

Livrable : un visuel composé est sauvegardé dans Cloudinary et PostgreSQL.

### Jalon 6 — Bibliothèque

- [ ] Galerie responsive.
- [ ] Page de détail.
- [ ] Téléchargement et suppression.
- [ ] États vide, chargement et erreur.

Livrable : le parcours principal P0 est complet en local et en production.

### Jalon 7 — Qualité et fonctions P1

- [ ] Tests de bout en bout.
- [ ] Accessibilité et navigation mobile.
- [ ] Annuler/rétablir et raccourcis.
- [ ] Réédition et brouillon local.
- [ ] Guides d’alignement et liste des calques.
- [ ] Audit des performances et de la sécurité.

## 14. Définition de terminé

Une fonctionnalité est considérée comme terminée lorsque :

- son comportement correspond aux critères du présent document ;
- les états de chargement, vide, succès et erreur utiles sont traités ;
- elle fonctionne sur desktop et mobile lorsque cela s’applique ;
- les validations existent côté navigateur et côté API ;
- les tests proportionnés au risque sont ajoutés et passent ;
- aucune clé ni donnée sensible n’est ajoutée au dépôt ;
- la documentation est mise à jour si le contrat ou la configuration change ;
- la fonctionnalité est vérifiée sur l’environnement déployé avant clôture du jalon.

## 15. Hors périmètre initial

Les éléments suivants ne font pas partie de la première version :

- montage vidéo ou audio ;
- publication automatique sur les réseaux sociaux ;
- collaboration en temps réel ;
- gestion d’équipes et de permissions complexes ;
- paiement et abonnement ;
- application mobile native ;
- intelligence artificielle générative.

Ils pourront être réévalués seulement après livraison et validation du parcours P0.
