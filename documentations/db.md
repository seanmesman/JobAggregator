## Schéma de données

Le projet utilise PostgreSQL avec l'extension `pgvector` pour stocker les embeddings. Prisma est utilisé comme ORM pour gérer le schéma et les migrations.

### Tables principales

- **users** : Stocke les informations des utilisateurs (email, password hash, bio, rôle, etc.).
  - `profile_embedding` : Vecteur de 384 dimensions généré à partir de la bio et des compétences.
  - `firstName`, `lastName`, `city`, `last_seen_at` : Champs de profil additionnels.
- **offers** : Stocke les offres d'emploi ingérées.
  - `external_id` : Identifiant unique de la source (ex: WeLoveDevs).
  - `offer_embedding` : Vecteur de 384 dimensions généré à partir du titre et de la description.
- **skills** : Table de référence pour les compétences (ex: React, Node.js).
- **languages** : Table de référence pour les langues (ex: Français, Anglais).

### Relations

- **UserSkill** (Many-to-Many) : Relie `users` et `skills`.
- **OfferSkill** (Many-to-Many) : Relie `offers` et `skills`.
- **UserLanguage** (Many-to-Many) : Relie `users` et `languages`.
- **SavedOffer** (Many-to-Many) : Permet aux utilisateurs de sauvegarder des offres.

---

## Utilisation dans le code

Pour interagir avec la base de données, n'importez **jamais** `PrismaClient` directement depuis `@prisma/client`. Utilisez l'instance centralisée :

```javascript
import { prisma } from './db.js';

// Exemple de requête
const users = await prisma.user.findMany();
```

---

## Modifier le schéma (Tables)

1. Modifiez le fichier `backend/prisma/schema.prisma`.
2. Appliquez les modifications et créez une migration :
   ```bash
   cd backend
   npx prisma migrate dev --name description_de_ma_modif
   ```
   *Cette commande va générer le SQL, l'appliquer à la DB et mettre à jour le client Prisma.*

---

## Générer le Client Prisma

Si vous modifiez le schéma sans vouloir créer de migration immédiatement (ou après un `git pull`) :
```bash
cd backend
npx prisma generate
```

---

## Consulter les données (Prisma Studio)

Prisma Studio est une interface graphique pour explorer vos données. Comme la base tourne dans Docker, utilisez la commande suivante depuis votre terminal local :

```bash
npx prisma studio --url "postgresql://POSTGRES_USER:POSTGRES_PASSWORD@localhost:5432/POSTGRES_DB?schema=public"
```
*Note : Assurez-vous que le conteneur `postgres-db` est bien démarré.*

---

## 🐳 Commandes Docker utiles

Si vous avez des problèmes de synchronisation entre votre code local et le conteneur :

- **Relancer le backend proprement :**
  ```bash
  docker compose up -d --build --renew-anon-volumes backend
  ```
- **Voir les logs du backend :**
  ```bash
  docker logs -f backend
  ```