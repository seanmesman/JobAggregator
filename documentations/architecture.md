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
6. [Service cron](#6-service-cron)
7. [Authentification et autorisation](#7-authentification-et-autorisation)
8. [Infrastructure et déploiement](#8-infrastructure-et-déploiement)

---

## 1. Vue d'ensemble des services

Cinq services Docker indépendants orchestrés via Docker Compose, communiquant sur un réseau interne. Seuls le frontend et le backend sont exposés à l'extérieur.

```
docker-compose.yml
├── frontend        (React + Vite,            port 3000  — exposé)
├── backend         (Node + Express,           port 4000  — exposé)
├── database        (PostgreSQL + pgvector,    port 5432  — interne uniquement)
├── embedding       (Python FastAPI,           port 8001  — interne uniquement)
└── cron            (Node scheduler,           aucun port exposé)
```

Convention : chaque service a son propre `Dockerfile` à `<service>/Dockerfile`. Le `docker-compose.yml` ne contient pas de `command` inline.

---

## 2. Frontend

**Stack :** React + Vite, `react-router-dom` v6, Axios

### AuthContext et hook useAuth

L'état de connexion est centralisé dans un `AuthContext` global (`src/context/AuthContext.jsx`). Il stocke l'utilisateur courant, expose `login` et `logout`, et vérifie au démarrage si un cookie valide existe via `GET /api/auth/me`.

Le hook `useAuth` (`src/hooks/useAuth.js`) encapsule `useContext(AuthContext)` pour éviter de l'importer manuellement dans chaque composant.

```javascript
// src/context/AuthContext.jsx
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    api.get('/auth/me')
      .then(res => setUser(res.data.user))
      .catch(() => setUser(null));
  }, []);

  const login  = (userData) => setUser(userData);
  const logout = () => { api.post('/auth/logout'); setUser(null); };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// src/hooks/useAuth.js
export function useAuth() {
  return useContext(AuthContext);
}

// Dans n'importe quel composant
const { user, logout } = useAuth();
```

`AuthProvider` enveloppe l'application entière dans `src/main.jsx`.

### Organisation

```
frontend/src/
├── components/     # Composants réutilisables (boutons, cartes, formulaires)
├── pages/          # Un fichier par route (RegisterPage, SearchPage, OfferPage, DashboardPage, AdminPage)
├── hooks/          # useAuth, useOffers, useCompatibility
├── services/       # api.js — instance axios configurée avec withCredentials: true
├── context/        # AuthContext.jsx
└── utils/          # Formatage de dates, affichage du score
```

### Accessibilité

WCAG 2.1 Niveau AA requis sur trois parcours : inscription, recherche d'offres, détail d'une offre. Audit Lighthouse ou axe à commiter dans `docs/accessibility/`. Ratio de contraste minimum 4.5:1 pour le texte courant.

---

## 3. Backend

**Stack :** Node.js + Express, architecture en quatre couches

### Flux d'une requête

```
Requête HTTP → Route → Controller → Service → Repository → Base de données
                                                                   ↓
Réponse HTTP ← Route ← Controller ← Service  ← Repository ← Résultat SQL
```

- **Route** : associe URL + méthode HTTP à un controller, applique les middlewares dans l'ordre (verifyToken, validate, etc.). Aucune logique.
- **Controller** : reçoit la requête validée, délègue au service, formate la réponse.
- **Service** : contient la logique métier. N'écrit jamais de SQL.
- **Repository** : seule couche qui écrit du SQL. Retourne des objets JavaScript.

```javascript
// routes/authRoutes.js
router.post('/login', validate(loginSchema), authController.login);

// controllers/authController.js
async function login(req, res) {
  const { email, password } = req.body;
  const result = await authService.login(email, password);
  res.cookie('token', result.token, { httpOnly: true, sameSite: 'strict' });
  res.json({ user: result.user });
}

// services/authService.js
async function login(email, password) {
  const user = await userRepository.findByEmail(email);
  if (!user) throw new Error('Utilisateur introuvable');
  const match = await bcrypt.compare(password, user.password);
  if (!match) throw new Error('Mot de passe incorrect');
  const token = jwt.sign({ userId: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '24h' });
  return { token, user };
}

// repositories/userRepository.js
async function findByEmail(email) {
  const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  return result.rows[0];
}
```

### Organisation

```
backend/src/
├── routes/         # Routers Express, un fichier par ressource
├── controllers/    # Réception des requêtes et mise en forme des réponses
├── services/       # Logique métier
├── repositories/   # Requêtes SQL exclusivement
├── middlewares/    # verifyToken, requireRole, validate(schema)
├── schemas/        # Schémas Zod de validation
└── utils/          # Helpers d'erreurs HTTP, logger
```

### Dépendances et leurs rôles

| Package | Rôle |
|---|---|
| `express` | Routing, middlewares, helpers HTTP |
| `pg` | Driver PostgreSQL — ouvre la connexion, exécute les requêtes SQL |
| `bcrypt` | Hachage des mots de passe (work factor 12) |
| `jsonwebtoken` | Signature et vérification des JWT |
| `zod` | Validation des données entrantes via schémas |
| `helmet` | Headers HTTP de sécurité automatiques |
| `express-rate-limit` | Limitation de débit par IP |
| `cors` | Contrôle des origines autorisées |
| `cookie-parser` | Lecture des cookies dans `req.cookies` |

---

## 4. Base de données

**Stack :** PostgreSQL 16 + extension pgvector

### Schéma

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE users (
  id                SERIAL PRIMARY KEY,
  email             VARCHAR(255) UNIQUE NOT NULL,
  password          VARCHAR(255) NOT NULL,        -- hash bcrypt
  name              VARCHAR(255),
  skills            TEXT[],
  bio               TEXT,
  role              VARCHAR(50) NOT NULL DEFAULT 'user'
                    CHECK (role IN ('user', 'admin')),
  profile_embedding vector(384),
  created_at        TIMESTAMP DEFAULT NOW()
);

CREATE TABLE offers (
  id              SERIAL PRIMARY KEY,
  external_id     VARCHAR(255) UNIQUE NOT NULL,
  title           VARCHAR(255) NOT NULL,
  company         VARCHAR(255),
  location        VARCHAR(255),
  contract_type   VARCHAR(50),
  description     TEXT,
  salary_min      INTEGER,
  salary_max      INTEGER,
  published_at    TIMESTAMP,
  source          VARCHAR(50) NOT NULL DEFAULT 'welovedevs',
  offer_embedding vector(384),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT NOW()
);

CREATE TABLE saved_offers (
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  offer_id  INTEGER NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  saved_at  TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (user_id, offer_id)
);

-- Index HNSW pour la recherche vectorielle par similarité cosinus
CREATE INDEX ON offers USING hnsw (offer_embedding vector_cosine_ops);
```

### Migrations

```
database/
└── migrations/
    ├── 001_init.sql          ← création initiale
    └── 002_add_skills.sql    ← modifications ultérieures
```

### Requête de compatibilité

```sql
SELECT
  o.id,
  o.title,
  o.company,
  ROUND((1 - (o.offer_embedding <=> $1))::numeric, 2) AS compatibility_score
FROM offers o
WHERE o.is_active = TRUE
  AND o.offer_embedding IS NOT NULL
ORDER BY o.offer_embedding <=> $1
LIMIT 10;
```

`$1` est le `profile_embedding` de l'utilisateur connecté, lu une seule fois en début de requête. Aucune inférence Python n'a lieu à ce moment.

---

## 5. Service d'embedding

**Stack :** Python + FastAPI + sentence-transformers

### Rôle

Transformer du texte en vecteur de 384 dimensions via le modèle `all-MiniLM-L6-v2`. Le service a une responsabilité unique et ne connaît ni la base de données, ni l'authentification, ni la logique métier.

### Communication avec le backend Node

```
Backend Express (Node)                  Service Embedding (Python FastAPI)
       │                                            │
       │  POST http://embedding:8001/embed          │
       │  { "text": "React developer Paris" }       │
       │ ─────────────────────────────────────────→ │
       │                                            │  calcule le vecteur (15-40ms sur CPU)
       │  { "embedding": [0.21, -0.43, 0.87, ...] } │
       │ ←───────────────────────────────────────── │
       │
  stocke dans users.profile_embedding
  ou offers.offer_embedding selon le contexte
```

Le backend appelle ce service dans deux situations :
- Sauvegarde du profil utilisateur → `backend/src/services/userService.js` → `updateProfileEmbedding`
- Ingestion d'une nouvelle offre par le cron → `cron/src/ingest.js` → `embedAndStoreOffer`

### Code du service

```python
# embedding/main.py
from fastapi import FastAPI
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
import os

app = FastAPI()
model = SentenceTransformer(os.getenv("MODEL_NAME", "all-MiniLM-L6-v2"))

class TextInput(BaseModel):
    text: str

@app.post("/embed")
def embed(input: TextInput):
    embedding = model.encode(input.text).tolist()
    return {"embedding": embedding}
```

Le nom du modèle est configuré via `MODEL_NAME` dans le `Dockerfile` du service. Changer de modèle ne nécessite qu'une modification de cette variable et un rebuild.

---

## 6. Service cron

**Stack :** Node.js + node-cron

### Rôle

Ingérer automatiquement les offres depuis l'API WeLoveDevs selon un planning configurable. Aucun port exposé — le service ne répond à aucune requête HTTP.

### Ce qu'il fait à chaque exécution

```
1. Appelle l'API WeLoveDevs pour récupérer les offres récentes
2. Pour chaque offre absente en base (contrôle via external_id) :
   a. POST http://embedding:8001/embed  →  titre + description
   b. Récupère le vecteur retourné
   c. INSERT dans offers avec offer_embedding
3. Marque is_active = FALSE pour les offres absentes du dernier fetch
```

### Organisation

```
cron/
├── Dockerfile
├── package.json
└── src/
    ├── index.js          # Point d'entrée — déclare le planning via node-cron
    ├── ingest.js         # Logique : fetch WeLoveDevs → embed → insert
    └── wldClient.js      # Client HTTP vers l'API WeLoveDevs
```

La fréquence est déclarée via `CRON_SCHEDULE` dans les variables d'environnement (ex : `0 * * * *` pour toutes les heures).

---

## 7. Authentification et autorisation

### Flux d'authentification

Implémenté dans `backend/src/controllers/authController.js` :

```
POST /api/auth/register
  → validation Zod (backend/src/schemas/authSchema.js)
      email    : string, format email, obligatoire
      password : string, 8-100 caractères, obligatoire
      name     : string, 1-100 caractères, obligatoire
  → bcrypt.hash(password, 12)
  → INSERT INTO users
  → jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: '24h' })
  → Set-Cookie: token=<jwt>; HttpOnly; SameSite=Strict; Secure; Path=/

POST /api/auth/login
  → validation Zod
      email    : string, format email, obligatoire
      password : string, non vide, obligatoire
  → SELECT * FROM users WHERE email = $1
  → bcrypt.compare(password, user.password)
  → jwt.sign(…) → Set-Cookie avec les mêmes attributs

POST /api/auth/logout
  → Set-Cookie: token=; Max-Age=0

GET /api/auth/me
  → verifyToken (lit et vérifie le cookie httpOnly)
  → SELECT id, email, name, role FROM users WHERE id = $1
  → retourne l'utilisateur sans son hash de mot de passe
  → appelé par AuthContext au démarrage pour restaurer la session
```

### Middlewares d'autorisation

Définis dans `backend/src/middlewares/auth.js` :

```javascript
function verifyToken(req, res, next) {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Non authentifié' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token invalide ou expiré' });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role)
      return res.status(403).json({ error: 'Accès interdit' });
    next();
  };
}

// Exemple sur une route admin
router.delete('/offers/:id', verifyToken, requireRole('admin'), offersController.delete);
```

### Modèle de rôles

| Rôle | Droits |
|---|---|
| `user` | Lire les offres, dashboard, sauvegarder des offres, modifier son profil |
| `admin` | Tout ce que `user` peut faire + modération des offres et gestion des utilisateurs |

---

## 8. Infrastructure et déploiement

### docker-compose.yml (simplifié)

```yaml
services:
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
    depends_on: [backend]

  backend:
    build: ./backend
    ports: ["4000:4000"]
    env_file: .env
    depends_on: [database, embedding]

  embedding:
    build: ./embedding
    expose: ["8001"]

  database:
    image: pgvector/pgvector:pg16
    volumes:
      - pgdata:/var/lib/postgresql/data
    env_file: .env
    expose: ["5432"]

  cron:
    build: ./cron
    env_file: .env
    depends_on: [backend, database]

volumes:
  pgdata:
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

### Gestion des secrets

Le fichier `.env` ne doit jamais apparaître dans le dépôt. Un `.env.example` avec les noms de variables et valeurs vides est commité. Les secrets GitHub Actions sont déclarés dans Settings > Secrets et référencés via `${{ secrets.NOM_VARIABLE }}`.

---

*Ce document décrit l'architecture telle que définie avant l'implémentation. Les chemins de fichiers indiquent les conventions que le projet s'engage à respecter. Mettre à jour ce document si une décision change en cours de développement.*