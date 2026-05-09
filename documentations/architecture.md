# Architecture — Job Aggregator

> Ce document décrit **comment le système est construit** : les services, leur organisation, leurs responsabilités et leurs interactions.
> Pour comprendre **pourquoi ces choix ont été faits** plutôt que d'autres, voir [`decisions.md`](./decisions.md).
> Pour les mesures de sécurité appliquées, voir [`security.md`](./security.md).

---

## Sommaire

1. [Vue d'ensemble des services](#1-vue-densemble-des-services)
2. [Frontend](#2-frontend)
3. [Backend](#3-backend)
4. [Base de données](#4-base-de-données)
5. [Service d'embedding](#5-service-dembedding)
6. [Ingestion automatique (Scheduler)](#6-ingestion-automatique-scheduler)
7. [Authentification et autorisation](#7-authentification-et-autorisation)
8. [Infrastructure et déploiement](#8-infrastructure-et-déploiement)

---

## 1. Vue d'ensemble des services

Quatre services Docker indépendants orchestrés via Docker Compose, communiquant sur un réseau interne. Seuls le frontend et le backend sont exposés à l'extérieur.

```
docker-compose.yml
├── frontend        (React + Vite,            port 5173  — exposé)
├── backend         (Node + Express,           port 3000  — exposé)
├── postgres        (PostgreSQL + pgvector,    port 5432  — interne uniquement)
└── backend-py      (Python FastAPI,           port 8000  — interne uniquement)
```

L'ingestion des offres (cron) est intégrée au service `backend`.

Convention : chaque service a son propre `Dockerfile` à `<service>/Dockerfile`. Le `docker-compose.yml` utilise des volumes pour le développement.

---

## 2. Frontend

**Stack :** React + Vite, `react-router-dom` v6, Axios

### AuthContext et hook useAuth

L'état de connexion est centralisé dans un `AuthContext` global (`src/context/AuthContext.tsx`). Il stocke l'utilisateur courant, expose `login` et `logout`, et vérifie au démarrage si un cookie valide existe via `GET /api/auth/me`.

Le hook `useAuth` encapsule `useContext(AuthContext)` pour éviter de l'importer manuellement dans chaque composant.

### Organisation

```
frontend/src/
├── components/     # Composants réutilisables (boutons, cartes, formulaires)
├── pages/          # Un fichier par route (RegisterPage, SearchPage, OfferPage, DashboardPage, AdminPage)
├── hooks/          # useAuth, useOffers, useCompatibility
├── services/       # api.ts — instance axios configurée avec withCredentials: true
├── context/        # AuthContext.tsx
└── types/          # Définitions TypeScript
```

### Accessibilité

WCAG 2.1 Niveau AA requis sur trois parcours : inscription, recherche d'offres, détail d'une offre. Ratio de contraste minimum 4.5:1 pour le texte courant.

---

## 3. Backend

**Stack :** Node.js + Express, architecture en quatre couches + Prisma ORM

### Flux d'une requête

```
Requête HTTP → Route → Controller → Service → Repository → Prisma Client → Base de données
                                                                             ↓
Réponse HTTP ← Route ← Controller ← Service  ← Repository ← Prisma Client ← Résultat SQL
```

- **Route** : associe URL + méthode HTTP à un controller, applique les middlewares dans l'ordre (verifyToken, validate, etc.). Aucune logique.
- **Controller** : reçoit la requête validée, délègue au service, formate la réponse.
- **Service** : contient la logique métier. N'écrit jamais de SQL ni d'appels directs à Prisma.
- **Repository** : seule couche qui interagit avec le `PrismaClient`. Retourne des objets JavaScript/TypeScript.

### Organisation

```
backend/src/
├── routes/         # Routers Express, un fichier par ressource
├── controllers/    # Réception des requêtes et mise en forme des réponses
├── services/       # Logique métier (appels aux repositories et services externes)
├── repositories/   # Appels au client Prisma exclusivement
├── db/             # Instance centralisée du client Prisma
├── middlewares/    # verifyToken, requireRole, validate(schema)
├── schemas/        # Schémas Zod de validation
└── utils/          # Helpers
```

### Dépendances et leurs rôles

| Package | Rôle |
|---|---|
| `express` | Routing, middlewares, helpers HTTP |
| `@prisma/client` | ORM — exécute les requêtes via le client généré |
| `bcrypt` | Hachage des mots de passe (work factor 12) |
| `jsonwebtoken` | Signature et vérification des JWT |
| `zod` | Validation des données entrantes via schémas |
| `helmet` | Headers HTTP de sécurité automatiques |
| `express-rate-limit` | Limitation de débit par IP |
| `cors` | Contrôle des origines autorisées |
| `cookie-parser` | Lecture des cookies dans `req.cookies` |
| `node-cron` | Planification de l'ingestion des offres |
| `multer` | Gestion de l'upload de fichiers (import CSV) |
| `csv-parse` | Analyse des fichiers CSV pour l'import admin |

---

## 4. Base de données

**Stack :** PostgreSQL 15 + extension pgvector + Prisma ORM

### Schéma (Prisma)

Le schéma est géré via `backend/prisma/schema.prisma`. Les compétences et les langues sont normalisées dans des tables séparées.

```prisma
model User {
  id                Int                    @id @default(autoincrement())
  email             String                 @unique @db.VarChar(255)
  password          String                 @db.VarChar(255)
  bio               String?
  role              String                 @default("user") @db.VarChar(50)
  profile_embedding Unsupported("vector")?
  created_at        DateTime               @default(now())
  last_seen_at      DateTime?
  firstName         String?                @map("first_name") @db.VarChar(255)
  lastName          String?                @map("last_name") @db.VarChar(255)
  city              String?                @db.VarChar(255)
  saved_offers      SavedOffer[]
  skills            UserSkill[]
  languages         UserLanguage[]

  @@map("users")
}

model Skill {
  id     Int          @id @default(autoincrement())
  name   String       @unique @db.VarChar(255)
  users  UserSkill[]
  offers OfferSkill[]

  @@map("skills")
}

model Offer {
  id              Int                    @id @default(autoincrement())
  external_id     String                 @unique @db.VarChar(255)
  title           String                 @db.VarChar(255)
  company         String?                @db.VarChar(255)
  location        String?                @db.VarChar(255)
  contract_type   String?                @db.VarChar(50)
  description     String?
  salary_min      Int?
  salary_max      Int?
  published_at    DateTime?
  source          String?                @db.VarChar(50)
  offer_embedding Unsupported("vector")?
  is_active       Boolean                @default(true)
  created_at      DateTime               @default(now())
  saved_offers    SavedOffer[]
  skills          OfferSkill[]

  @@map("offers")
}
```

### Migrations

Le versionnement du schéma est assuré par Prisma Migrate. Les fichiers de migration se trouvent dans `backend/prisma/migrations/`.

### Requête de compatibilité

Utilise une requête SQL brute via Prisma pour exploiter l'opérateur `<=>` de `pgvector` :

```javascript
const offers = await prisma.$queryRaw`
  SELECT
    id, title, company, location, contract_type, salary_min, salary_max, published_at,
    1 - (offer_embedding <=> ${embedding}::vector) as score
  FROM offers
  WHERE is_active = true
  ORDER BY offer_embedding <=> ${embedding}::vector
  LIMIT 10
`;
```

---

## 5. Service d'embedding

**Stack :** Python + FastAPI + sentence-transformers

### Rôle

Transformer du texte en vecteur de 384 dimensions via le modèle `all-MiniLM-L6-v2`.

### Communication avec le backend Node

```
Backend Express (Node)                  Service Embedding (Python FastAPI)
       │                                            │
       │  POST http://backend-py:8000/embed         │
       │  { "text": "React developer Paris" }       │
       │ ─────────────────────────────────────────→ │
       │                                            │  calcule le vecteur (15-40ms sur CPU)
       │  { "embedding": [0.21, -0.43, 0.87, ...] } │
       │ ←───────────────────────────────────────── │
       │
  stocke dans users.profile_embedding
  ou offers.offer_embedding selon le contexte
```

---

## 6. Ingestion automatique (Scheduler)

**Stack :** Node.js + node-cron (intégré au backend)

### Rôle

Ingérer automatiquement les offres depuis l'API WeLoveDevs selon un planning configurable. Le scheduler est démarré au lancement du serveur backend.

### Ce qu'il fait à chaque exécution

1. Appelle l'API WeLoveDevs pour récupérer les offres récentes (via `WeLoveDevsClient.js`).
2. Pour chaque offre :
   a. Normalisation (via `normalize.js`).
   b. Si nouvelle offre : POST `http://backend-py:8000/embed` → titre + description.
   c. Upsert dans la base de données via les repositories (`offerRepository.js`, `skillRepository.js`).

---

## 7. Authentification et autorisation

### Flux d'authentification

```
POST /api/auth/register
  → validation Zod (backend/src/schemas/auth.schemas.js)
  → bcrypt.hash(password, 12)
  → INSERT INTO users (via Prisma)
  → jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: '24h' })
  → Set-Cookie: token=<jwt>; HttpOnly; SameSite=Strict; Secure; Path=/

POST /api/auth/login
  → validation Zod
  → SELECT * FROM users WHERE email = $1 (via Prisma)
  → bcrypt.compare(password, user.password)
  → jwt.sign(…) → Set-Cookie avec les mêmes attributs

GET /api/auth/me
  → verifyToken (lit et vérifie le cookie httpOnly)
  → SELECT id, email, firstName, lastName, role FROM users WHERE id = $1 (via Prisma)
```

---

## 8. Infrastructure et déploiement

### docker-compose.yml (simplifié)

```yaml
services:
  backend:
    build: ./backend
    ports: ["3000:3000"]
    depends_on: [postgres]

  frontend:
    build: ./frontend
    ports: ["5173:5173"]
    depends_on: [backend]

  backend-py:
    build: ./backend-py
    ports: ["8000:8000"]

  postgres:
    image: pgvector/pgvector:pg15
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports: ["5432:5432"]

volumes:
  postgres_data:
```

### Pipeline CI — GitHub Actions

```yaml
# .github/workflows/ci.yml
on: [push, pull_request]
jobs:
  lint-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
        working-directory: backend
      - run: npm run lint
        working-directory: backend
      - run: npm test
        working-directory: backend
```

---

*Ce document décrit l'architecture actuelle du projet. Mettre à jour ce document si une décision change en cours de développement.*
