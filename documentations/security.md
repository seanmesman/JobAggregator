# Sécurité — Job Aggregator

> Ce document décrit les mesures de sécurité appliquées au projet.
> Pour l'architecture générale, voir [`architecture.md`](./architecture.md).
> Pour les justifications des choix techniques, voir [`decisions.md`](./decisions.md).

---

## Sommaire

1. [Stockage des mots de passe](#1-stockage-des-mots-de-passe)
2. [Protection du token contre le vol par XSS](#2-protection-du-token-contre-le-vol-par-xss)
3. [Validation des entrées et prévention des injections](#3-validation-des-entrées-et-prévention-des-injections)
4. [Protection contre le brute force](#4-protection-contre-le-brute-force)
5. [Headers HTTP de sécurité](#5-headers-http-de-sécurité)
6. [Politique CORS](#6-politique-cors)
7. [Gestion des secrets](#7-gestion-des-secrets)

---

Chaque mesure suit la même structure : **Pourquoi** (la menace), **Comment** (le mécanisme et l'emplacement dans le code), **Ce qui est protégé**.

---

## 1. Stockage des mots de passe

**Pourquoi :** Stocker des mots de passe en clair ou avec des algorithmes rapides (MD5, SHA-256) permet à un attaquant ayant accès à la base de données de les retrouver en quelques heures via des tables précalculées ou du brute force GPU.

**Comment :** Les mots de passe sont hachés avec `bcrypt` à un work factor de 12 dans `backend/src/controllers/authController.js`. À ce réglage, une opération de hachage prend environ 300 ms sur un CPU standard, rendant le brute force en masse non rentable. Le work factor de 12 signifie que l'algorithme effectue 2^12 = 4096 itérations internes. La comparaison au login utilise `bcrypt.compare`, qui est résistante aux attaques temporelles.

**Ce qui est protégé :** La colonne `users.password`. Même en cas de dump complet de la base de données, les mots de passe ne peuvent pas être retrouvés en temps raisonnable.

---

## 2. Protection du token contre le vol par XSS

**Pourquoi :** Un JWT stocké dans `localStorage` est lisible par n'importe quel JavaScript s'exécutant dans le browser, y compris un script injecté via une faille XSS. Un token volé donne accès à tout ce que l'utilisateur peut faire jusqu'à son expiration.

**Comment :** Le JWT est transmis exclusivement via le header `Set-Cookie` avec l'attribut `HttpOnly`, dans `backend/src/controllers/authController.js`. Cet attribut rend le cookie illisible par JavaScript. `SameSite=Strict` empêche le cookie d'être envoyé sur des requêtes cross-site. `Secure` garantit que le cookie n'est transmis que via HTTPS.

```javascript
res.cookie('token', result.token, {
  httpOnly: true,
  sameSite: 'strict',
  secure: true,
  path: '/'
});
```

**Ce qui est protégé :** Le token d'authentification. Un payload XSS dans le frontend ne peut ni le lire ni l'exfiltrer.

---

## 3. Validation des entrées et prévention des injections

**Pourquoi :** Des données non validées passées directement à une requête SQL créent des vulnérabilités d'injection SQL. Des données non validées stockées puis affichées dans le frontend créent des vulnérabilités XSS persistantes.

**Comment :** Chaque route qui accepte un body de requête le fait passer par un middleware `validate(schema)` défini dans `backend/src/middlewares/validate.js` avant d'atteindre le controller. Les schémas sont dans `backend/src/schemas/`. Prisma est utilisé pour les interactions avec la base de données, ce qui offre une protection native contre les injections SQL grâce à l'utilisation de requêtes paramétrées sous-jacentes. Pour les requêtes brutes (utilisées pour la recherche vectorielle), Prisma utilise des templates strings sécurisés (`prisma.$queryRaw`) qui gèrent automatiquement les paramètres positionnels.

```javascript
// Middleware de validation — backend/src/middlewares/validate.js
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ errors: result.error.issues });
    req.body = result.data;
    next();
  };
}

// Utilisation sur une route
router.post('/login', validate(loginSchema), authController.login);

// Requête Prisma sécurisée — jamais de concaténation
const user = await prisma.user.findUnique({ where: { email } });

// Requête SQL brute sécurisée via Prisma
const offers = await prisma.$queryRaw`SELECT * FROM offers WHERE id = ${id}`;
```

**Ce qui est protégé :** La base de données contre les injections SQL, et le frontend contre le XSS persistant issu de données malformées stockées.

---

## 4. Protection contre le brute force

**Pourquoi :** Un endpoint de login sans limitation de débit peut être ciblé par des attaques automatisées testant des milliers de combinaisons email/mot de passe par minute.

**Comment :** `express-rate-limit` est appliqué sur `POST /api/auth/login` avec une limite de 10 requêtes par fenêtre de 15 minutes par IP, configuré dans `backend/src/middlewares/rateLimiter.js`. Au-delà de cette limite, le serveur répond HTTP 429 avec un header `Retry-After`.

```javascript
// backend/src/middlewares/rateLimiter.js
import rateLimit from 'express-rate-limit';

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' }
});

// Appliqué sur la route login uniquement
router.post('/login', loginLimiter, validate(loginSchema), authController.login);
```

**Ce qui est protégé :** L'endpoint de login contre les attaques automatisées par force brute et credential stuffing.

---

## 5. Headers HTTP de sécurité

**Pourquoi :** Les browsers exposent les applications web à des attaques comme le clickjacking (intégrer le site dans une iframe sur un site malveillant) ou le MIME sniffing (deviner le type d'un fichier et l'exécuter comme script) qui se mitigent au niveau des headers HTTP de réponse.

**Comment :** `helmet.js` est appliqué comme premier middleware dans `backend/src/app.js`. Il positionne automatiquement `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, et un header `Content-Security-Policy` restreignant les sources de scripts à l'origine de l'application.

```javascript
// backend/src/app.js — premier middleware chargé
import helmet from 'helmet';
app.use(helmet());
```

**Ce qui est protégé :** Le frontend contre le clickjacking, les attaques par confusion de type MIME, et l'injection de scripts inline.

---

## 6. Politique CORS

**Pourquoi :** Une politique CORS non restreinte (`Access-Control-Allow-Origin: *`) combinée à des cookies de session permettrait à n'importe quel site de faire des requêtes authentifiées à l'API au nom d'un utilisateur connecté.

**Comment :** Le middleware `cors` dans `backend/src/app.js` est configuré avec `origin: process.env.FRONTEND_URL` et `credentials: true`. Toute requête depuis une origine non listée ne reçoit pas de header `Access-Control-Allow-Origin` et est rejetée par le browser avant d'atteindre le moindre handler de route.

```javascript
// backend/src/app.js
import cors from 'cors';

app.use(cors({
  origin: process.env.FRONTEND_URL,  // ex: http://localhost:3000
  credentials: true                  // obligatoire pour transmettre les cookies httpOnly
}));
```

> ⚠️ La valeur de `origin` doit être une URL précise, **jamais `"*"`**. Avec `credentials: true`, le browser refuse d'envoyer les cookies si l'origine est un wildcard. Ce point doit être vérifié en revue de code.

**Ce qui est protégé :** L'API contre les requêtes cross-origin provenant de pages contrôlées par un attaquant.

---

## 7. Gestion des secrets

**Pourquoi :** Committer des secrets (clé de signature JWT, mot de passe PostgreSQL, clé API WeLoveDevs) dans un dépôt Git les expose définitivement, même si le commit est supprimé ensuite, parce que l'historique Git est indexé par des outils de scan automatique de secrets.

**Comment :** Tous les secrets sont stockés dans un fichier `.env` listé dans `.gitignore`. Le dépôt contient uniquement un fichier `.env.example` avec les noms des variables et des valeurs vides. Les secrets utilisés dans GitHub Actions sont déclarés dans Settings > Secrets du dépôt et référencés via `${{ secrets.NOM_VARIABLE }}`, jamais écrits en dur dans les fichiers de workflow.

```bash
# .env.example — commité dans le dépôt
JWT_SECRET=
POSTGRES_PASSWORD=
WELD_API_KEY=
FRONTEND_URL=
```

```bash
# .gitignore
.env
```

**Ce qui est protégé :** La clé de signature JWT, les identifiants PostgreSQL, et la clé API WeLoveDevs.

---

*Ce document doit être mis à jour si une nouvelle surface d'attaque est identifiée ou si une mesure de sécurité change en cours de développement.*

