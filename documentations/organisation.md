# Organisation du Projet — Job Aggregator

> Ce document est le point d'entrée pour toute personne rejoignant le projet.  
> Il centralise tout ce qu'il faut savoir sur notre façon de travailler : réunions, gestion des tâches, conventions de code, structure technique et documentation disponible.

---

## Sommaire

1. [Vue d'ensemble du projet](#1-vue-densemble-du-projet)
2. [L'équipe et les rôles](#2-léquipe-et-les-rôles)
3. [Rituels d'équipe — Les réunions hebdomadaires](#3-rituels-déquipe--les-réunions-hebdomadaires)
4. [Gestion des tâches](#4-gestion-des-tâches)
5. [Conventions Git](#5-conventions-git)
6. [Architecture technique en un coup d'œil](#6-architecture-technique-en-un-coup-dœil)
7. [Comment lancer le projet](#7-comment-lancer-le-projet)
8. [Documentation disponible](#8-documentation-disponible)
9. [Jalons et défenses](#9-jalons-et-défenses)

---

## 1. Vue d'ensemble du projet

**Job Aggregator** est un projet de fin d'année réalisé dans le cadre d'Epitech en partenariat avec **WeLoveDevs**.

L'objectif est de construire une plateforme complète d'agrégation d'offres d'emploi tech, enrichie d'un **score de compatibilité sémantique** entre le profil d'un utilisateur et les offres disponibles. Ce n'est pas un projet fictif : nous consommons une vraie API avec de vraies données de marché.

La stack est full-stack JS + Python pour l'IA :

- **Frontend** : React + Vite
- **Backend** : Node.js + Express (architecture 4 couches : Route → Controller → Service → Repository)
- **Base de données** : PostgreSQL 15 + pgvector + Prisma ORM
- **IA** : Microservice Python (`backend-py`) avec `sentence-transformers` (modèle `all-MiniLM-L6-v2`)
- **Infra** : Docker Compose (4 services), CI via GitHub Actions

Tout tourne en local avec une seule commande. Les données persistent après redémarrage des conteneurs.

---

## 2. L'équipe et les rôles

Le projet est réalisé en groupe chaque membre est polyvalent : il n'y a pas de "spécialiste frontend" ou "spécialiste backend" isolé — chacun peut intervenir sur toutes les couches.

Les tickets sont assignés individuellement (voir section [Gestion des tâches](#4-gestion-des-tâches)), mais la revue de code et les décisions d'architecture sont collectives.

---

## 3. Rituels d'équipe — Les réunions hebdomadaires

Nous organisons **une réunion hebdomadaire fixe** avec l'ensemble de l'équipe. C'est le moment central de coordination du projet.

### Ce qu'on y fait

- **Revue des tickets en cours** : chacun présente ce qu'il a fait depuis la dernière réunion et signale les blocages éventuels.
- **Priorisation de la semaine** : on définit ensemble quels tickets traiter en priorité pour la semaine à venir, en tenant compte des deadlines et des dépendances entre tâches.
- **Revue des Pull Requests ouvertes** : les PRs en attente de review sont discutées et validées (ou renvoyées avec des commentaires) collectivement.
- **Point sur les risques** : on identifie les zones de flou technique ou organisationnel avant qu'elles deviennent des problèmes.
- **Ajustement des assignations** : si quelqu'un est bloqué ou a terminé en avance, les tickets sont réassignés à ce moment-là.

### Format

- **Fréquence** : 1 fois par semaine (adaptable selon l'approche d'une défense)
- **Durée** : ~45 minutes à 1 heure
- **Compte-rendu** : un bref résumé des décisions prises est partagé avec toute l'équipe à l'issue de chaque réunion

---

## 4. Gestion des tâches

Nous utilisons un outil de ticketing visible par toute l'équipe (Trello, GitHub Projects ou Jira — au choix de l'équipe).

### Règles de base

- **Un ticket = un sujet**. Un ticket intitulé "Faire le backend" est interdit. Un ticket intitulé "Backend : créer la route POST /api/auth/register avec validation Zod" est correct.
- **Chaque ticket a une deadline** et **une personne assignée**.
- **Les tickets sont créés en amont** pour que tout le monde sache ce qu'il doit faire et pour quand.

### Cycle de vie d'un ticket

1. Le ticket est créé avec une description claire et une deadline.
2. Il est assigné lors de la réunion hebdomadaire ou à la création s'il est urgent.
3. Le développeur crée une branche dédiée (voir conventions Git).
4. Une Pull Request est ouverte dès que le travail est prêt à être relu.
5. La PR est revue par au moins un autre membre de l'équipe.
6. Une fois approuvée, elle est mergée sur `main`.

---

## 5. Conventions Git

Nous suivons les spécifications [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).

### Format des commits

```
<type>(<périmètre>): <description courte>

[corps optionnel]
```

### Types disponibles

| Type | Usage |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `docs` | Documentation uniquement |
| `style` | Formatage sans impact logique |
| `refactor` | Restructuration sans bug ni feature |
| `perf` | Amélioration de performance |
| `test` | Ajout ou correction de tests |
| `chore` | Maintenance, dépendances, config |

### Exemples de commits valides

```bash
feat(auth): ajoute la route POST /api/auth/register
fix(api): corrige le status 500 sur la route login
docs(readme): met à jour les instructions de lancement
refactor(offers): déplace la logique de normalisation dans le service
```

### Format des branches

```
type/périmètre-description-courte
```

**Exemples :**
```bash
feat/auth-register
feat/offers-scoring-semantique
fix/api-erreur-500-login
refactor/offers-normalisation
docs/api-endpoints
chore/maj-dependances
```

### Règles absolues

- **Minuscules uniquement**, tirets comme séparateurs, pas d'accents.
- **Un commit = un sujet**. Pas de commits fourre-tout.
- **Messages en français**.
- **Pas de push direct sur `main`** — tout passe par une Pull Request.
- **Toute PR doit être approuvée par au moins un autre membre** avant le merge.

### Formatage du code — Prettier

Nous utilisons **Prettier** pour garantir un style de code uniforme sur tout le projet. La configuration est définie à la racine du dépôt dans un fichier `.prettierrc` :

```json
{
  "tabWidth": 4,
  "useTabs": false,
  "singleQuote": true,
  "semi": true,
  "printWidth": 200
}
```

| Règle | Valeur | Ce que ça signifie |
|---|---|---|
| `tabWidth` | 4 | Indentation de 4 espaces |
| `useTabs` | false | Espaces uniquement, pas de tabulations |
| `singleQuote` | true | Guillemets simples `'` plutôt que doubles `"` |
| `semi` | true | Point-virgule obligatoire en fin d'instruction |
| `printWidth` | 200 | Retour à la ligne au-delà de 200 caractères |

**Règles d'utilisation :**

- Prettier doit être installé dans votre éditeur et configuré pour formater **à la sauvegarde**.
- Ne jamais committer du code non formaté 
- En cas de conflit de style entre deux membres, Prettier a le dernier mot. On ne discute pas du style, on laisse l'outil décider.

---

## 6. Architecture technique en un coup d'œil

### Les 4 services Docker

| Service | Rôle | Port exposé |
|---|---|---|
| `frontend` | Interface React/Vite | 5173 |
| `backend` | API REST Express + Scheduler intégré | 3000 |
| `postgres` | Base PostgreSQL 15 + pgvector | interne |
| `backend-py` | Microservice Python (sentence-transformers) | interne |

### Flux de données principal

```
WeLoveDevs API
      ↓
  Scheduler (intégré au backend) ← déclenché automatiquement ou via route admin
      ↓
  Normalisation + Embedding (appel à backend-py)
      ↓
  PostgreSQL (table `offers` avec colonne vector(384))
      ↓
  Backend API (calcul de score par distance cosinus avec pgvector)
      ↓
  Frontend (affichage du score de compatibilité par offre)
```

### Score de compatibilité

Le score affiché (ex : "87% de compatibilité") est calculé comme suit :

```
score = 1 - (distance cosinus entre profile_embedding et offer_embedding)
```

Les embeddings sont des vecteurs de 384 dimensions produits par `all-MiniLM-L6-v2`. Plus la distance est proche de 0, plus l'offre est sémantiquement proche du profil de l'utilisateur.

### Modèle de données (simplifié)

- **`users`** : id, email, password (bcrypt), firstName, lastName, bio, role (`user`/`admin`), profile_embedding (vector 384), created_at
- **`skills`** / **`user_skills`** / **`offer_skills`** : compétences normalisées en tables séparées
- **`offers`** : id, external_id (UK), title, company, location, contract_type, description, salary_min, salary_max, published_at, source, offer_embedding (vector 384), is_active, created_at
- **`saved_offers`** : user_id (FK), offer_id (FK), saved_at

### Authentification

JWT stocké dans un cookie `httpOnly` (non accessible par JavaScript). Protège contre le vol de token par XSS. Toute route protégée vérifie le token côté serveur via un middleware `auth`.

---

## 7. Comment lancer le projet

### Prérequis

- Docker et Docker Compose installés
- Un fichier `.env` rempli à partir de `.env.example`

```bash
# Copier les variables d'environnement
cp .env.example .env
# Remplir les valeurs dans .env (JWT_SECRET, POSTGRES_PASSWORD, WELD_API_KEY, FRONTEND_URL)
```

### Lancement

```bash
docker compose up -d
```

L'application est accessible sur `http://localhost:5173` (frontend) et `http://localhost:3000` (API).

### Commandes utiles

```bash
# Voir les logs du backend
docker logs -f backend

# Relancer uniquement le backend après une modification
docker compose up -d --build backend

# Accéder à la base via Prisma Studio
npx prisma studio --url "postgresql://USER:PASSWORD@localhost:5432/DB?schema=public"

# Appliquer une migration Prisma
cd backend && npx prisma migrate dev --name description_de_la_modif
```

---

## 8. Documentation disponible

Tous les documents de référence du projet sont dans le dossier `/docs` du dépôt.

| Fichier | Contenu |
|---|---|
| `decisions.md` | Pourquoi chaque choix technique a été fait (ADR) |
| `architecture.md` | Comment le système est construit (structure des dossiers, flux) |
| `backend.md` | Guide développeur backend : couches, librairies, exemples de routes |
| `db.md` | Guide base de données : migrations, Prisma Studio, Docker |
| `security.md` | Mesures de sécurité : bcrypt, JWT httpOnly, Zod, rate-limit, CORS |
| `weLoveDevsAPI.md` | Documentation de l'API WeLoveDevs : endpoints, structure des objets, valeurs énumérées |
| `gitConventions.md` | Conventions de commits et de branches (détail complet) |
| `marketResearch.md` | Étude de marché, analyse concurrentielle, enquête utilisateur |
| `persona.md` | Personas utilisateurs (Alex, Sophie, Karim, Élodie) |
| `userJourney.md` | User journeys par persona |


---

## 9. Jalons et défenses

### Défense #1 — 27 Avril

Livrables attendus :
- Benchmark technique et étude de marché
- Personas et user journeys
- Présentation de l'organisation complète de l'équipe
- Structure du projet et wireframes
- Réflexion sur la sécurité
- Maquettes Figma des vues principales

### Défense #2 — 11 Mai

Livrables attendus :
- Maquettes Figma finalisées
- CI/CD complète et intégrée (GitHub Actions)
- Implémentation d'au moins 2 sources de données
- Analyse des données de l'API WeLoveDevs
- POC des fonctionnalités majeures

---
