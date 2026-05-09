# Décisions d'architecture — Job Aggregator

> Ce document explique **pourquoi** ces choix ont été faits plutôt que d'autres.
> Pour comprendre **comment le système est construit**, voir [`architecture.md`](./architecture.md).
> Pour les mesures de sécurité, voir [`security.md`](./security.md).

---

## Sommaire

1. [Architecture globale — Docker Compose, cinq services](#1-architecture-globale--docker-compose-cinq-services)
2. [Frontend — React + Vite](#2-frontend--react--vite)
3. [Backend — Node.js + Express, quatre couches](#3-backend--nodejs--express-quatre-couches)
4. [Base de données — PostgreSQL + pgvector](#4-base-de-données--postgresql--pgvector)
5. [IA — sentence-transformers, microservice Python local](#5-ia--sentence-transformers-microservice-python-local)
6. [Authentification — JWT cookie httpOnly, bcrypt](#6-authentification--jwt-cookie-httponly-bcrypt)
7. [Infrastructure — Docker Compose + GitHub Actions](#7-infrastructure--docker-compose--github-actions)
8. [Récapitulatif](#8-récapitulatif)

---

## 1. Architecture globale — Docker Compose, cinq services

**Pourquoi**

Le projet couvre cinq responsabilités bien distinctes : afficher l'interface utilisateur, traiter les requêtes API, stocker les données de manière relationnelle avec support vectoriel, calculer des embeddings localement, et ingérer des offres depuis l'API WeLoveDevs sur un planning automatique. Regrouper tout ça dans un seul processus rendrait le code difficile à faire évoluer et empêcherait de redémarrer ou de modifier un composant sans impacter les autres.

Chaque responsabilité correspond à un service Docker déclaré dans `docker-compose.yml`. Les services communiquent entre eux via un réseau Docker interne. Seuls le frontend (port 3000) et l'API backend (port 4000) sont exposés vers l'extérieur.

**Pourquoi un service cron séparé et non une route Express ?**

L'ingestion ne doit pas dépendre d'une requête utilisateur. Déclencher l'ingestion via une route `/api/ingest` exposerait une surface d'attaque et créerait un couplage entre la disponibilité de l'API et l'ingestion. Un service autonome s'exécute indépendamment du trafic utilisateur, peut être redémarré séparément, et n'impacte pas les performances de l'API en cas d'ingestion longue.

**Compromis**

Docker Compose ne gère pas le redémarrage automatique d'un conteneur planté au-delà de la directive `restart: unless-stopped`, et ne permet pas de déploiements progressifs. C'est suffisant pour ce projet mais devrait être remplacé par un orchestrateur comme Kubernetes dans un contexte de production à forte charge.

**Alternative rejetée : application Node monolithique**

Un seul serveur Express servant à la fois l'API et les fichiers statiques du frontend, avec la logique d'embedding intégrée directement dans le processus Node, aurait simplifié la configuration initiale. Cette approche a été écartée pour trois raisons : il n'existe pas d'équivalent Node à `sentence-transformers` Python à qualité comparable ; un crash du processus unique met hors service l'intégralité du produit simultanément ; mélanger assets frontend et logique API dans le même processus complique la portée des middlewares d'authentification.

---

## 2. Frontend — React + Vite

**Pourquoi**

React est le framework frontend le plus documenté et le plus utilisé : les ressources disponibles en cas de blocage sont sans comparaison avec Vue ou Angular. Vite remplace Create React App avec un rechargement quasi instantané en développement, ce qui réduit la friction au quotidien.

**Pourquoi pas Next.js (SSR) ?**

SSR (Server Side Rendering) consiste à faire générer le HTML complet par le serveur avant de l'envoyer au browser, contrairement à React + Vite où le browser reçoit un HTML vide et construit la page après exécution du JavaScript. L'intérêt principal du SSR est le référencement (SEO) : Google indexe mieux une page HTML complète qu'une page vide en attente d'exécution. Pour ce projet, le SEO n'est pas un critère. React + Vite suffit, et Next.js apporterait une complexité supplémentaire — notamment la distinction entre Server Components et Client Components — sans bénéfice réel.

**Compromis**

React seul ne fournit pas de router, de système de data-fetching ni de code splitting. Chaque besoin s'ajoute manuellement sous forme de dépendance. Next.js fournirait tout ça nativement mais son modèle de rendu hybride est une source de confusion inutile pour un projet dont l'architecture est entièrement orientée API REST.

---

## 3. Backend — Node.js + Express, quatre couches

**Pourquoi**

Utiliser le même langage côté frontend et backend — JavaScript — permet à n'importe quel membre du projet de lire et déboguer du code des deux côtés sans changer de contexte. Express est minimaliste par conception : il n'ajoute aucun comportement caché, ce qui rend le chemin d'une requête du point d'entrée jusqu'à la base de données entièrement lisible.

**Pourquoi une architecture en quatre couches ?**

Sans convention d'équipe explicite, Express n'impose aucune structure et le code peut vite devenir incohérent. La séparation Route → Controller → Service → Repository donne à chaque couche une seule raison d'être modifiée :

- Si on change de base de données → on modifie uniquement les repositories.
- Si on change la logique métier → on modifie uniquement les services.
- Si on change le format de réponse → on modifie uniquement les controllers.

L'utilisation de **Prisma** comme ORM facilite cette séparation en fournissant un client type-safe et en gérant les migrations de manière déclarative.

**Compromis**

NestJS impose cette structure par son système de modules et d'injection de dépendances, mais son modèle TypeScript avec décorateurs est une courbe d'apprentissage disproportionnée au regard du gain. L'architecture en quatre couches remplace l'enforcement du framework par une convention documentée.

---

## 4. Base de données — PostgreSQL + pgvector

**Pourquoi**

Le projet impose un modèle de données avec des utilisateurs, des offres, des rôles, et des contraintes d'intégrité explicites — c'est un problème relationnel. La feature de compatibilité IA nécessite par ailleurs de stocker et d'interroger des vecteurs de haute dimension. PostgreSQL avec l'extension `pgvector` répond aux deux besoins dans un seul moteur, sans service externe supplémentaire.

`pgvector` est une extension PostgreSQL qui ajoute un type de colonne `vector(384)`, l'opérateur `<=>` pour la distance cosinus, et un index HNSW pour la recherche des plus proches voisins sans parcourir toutes les lignes. L'installation se résume à utiliser l'image Docker `pgvector/pgvector:pg16`.

**Pourquoi des fichiers de migration ?**

Une migration est un fichier SQL versionné décrivant l'état de la base à un moment donné. Plutôt que de créer les tables à la main, on écrit `001_init.sql`. Chaque modification ultérieure du schéma ajoute un nouveau fichier numéroté, traçant l'évolution chronologique. Sur une nouvelle machine, tous les fichiers s'exécutent dans l'ordre et la base est exactement dans l'état attendu.

**Compromis**

PostgreSQL nécessite d'écrire et de versionner les migrations manuellement. Les bases de données document comme MongoDB gèrent les changements de schéma de façon implicite. Cependant les contraintes d'intégrité et le besoin de similarité cosinus native rendent MongoDB inadapté : MongoDB Atlas Vector Search est cloud-only et incompatible avec un déploiement entièrement local.

**Alternative rejetée : MySQL 8**

MySQL est une base relationnelle valide mais elle n'a pas d'équivalent natif à `pgvector`. Stocker des embeddings dans MySQL obligerait à ajouter un service de base de données vectorielle séparé (Qdrant, Weaviate, Pinecone) : un conteneur Docker supplémentaire, une connexion réseau supplémentaire, et une surface de code supplémentaire à maintenir. PostgreSQL avec pgvector regroupe le modèle relationnel et la recherche vectorielle dans un seul moteur avec une seule chaîne de connexion.

---

## 5. IA — sentence-transformers, microservice Python local

**Pourquoi ce modèle ?**

Le score de compatibilité doit refléter la proximité sémantique des textes, pas le nombre de mots identiques. Un profil mentionnant "JS senior" doit matcher une offre demandant "JavaScript confirmé" même si aucun mot n'est commun. Cela exclut les méthodes basées sur la fréquence des mots. Le modèle doit tourner localement car le projet interdit les appels à des API IA externes. `all-MiniLM-L6-v2` est un modèle de 22 Mo qui tourne sur CPU sans GPU, produit des vecteurs de 384 dimensions, et est conçu pour les tâches de similarité sémantique.

**Pourquoi un microservice Python séparé ?**

Le modèle `sentence-transformers` est une bibliothèque Python. Il n'existe pas d'équivalent Node capable de faire la même inférence avec la même qualité. La seule alternative Node serait de lancer des sous-processus Python depuis Node via `child_process` — une approche fragile où un crash Python impacte directement le processus Node, et qui mélange deux environnements dans un seul conteneur.

La solution retenue sépare proprement les deux runtimes via HTTP. Le service Python a une responsabilité unique : recevoir du texte, retourner un vecteur. Le backend Node décide quand appeler ce service, stocke le résultat, et gère toute la logique applicative. Si le modèle change, seul le service Python est modifié et rebuildé — le backend Node ne change pas.

**Compromis**

L'inférence sur CPU prend environ 15 à 40 ms par texte. Ce délai est visible uniquement au moment de la sauvegarde du profil et de l'ingestion des offres. La requête du dashboard ne déclenche aucune inférence : c'est une opération SQL pure sur des vecteurs précalculés.

**Alternative rejetée : TF-IDF**

TF-IDF représente un texte comme un vecteur creux où chaque dimension correspond à un mot du vocabulaire, pondéré par sa fréquence. Il a été écarté parce qu'il ne gère pas les synonymes, les abréviations ni les concepts liés. Un profil listant "JS senior" et une offre demandant "JavaScript confirmé" produisent une similarité cosinus de 0.0 malgré le fait qu'ils décrivent le même poste. Dans un contexte de matching emploi, ce cas de figure représente la majorité des situations réelles, ce qui rendrait la feature de compatibilité trompeuse plutôt qu'utile.

---

## 6. Authentification — JWT cookie httpOnly, bcrypt

**Pourquoi JWT et non des sessions serveur ?**

L'API REST est stateless par nature : le serveur ne garde pas de mémoire entre deux requêtes. Les sessions côté serveur nécessitent un stockage partagé (Redis ou table de sessions en base) accessible entre les redémarrages de conteneurs. Le JWT est auto-suffisant : le serveur a seulement besoin de la clé de signature pour vérifier un token, sans aller en base de données à chaque requête.

**Pourquoi un cookie httpOnly et non localStorage ?**

Stocker le JWT dans un cookie `httpOnly` plutôt que dans `localStorage` le rend inaccessible au JavaScript, ce qui bloque le vecteur d'attaque principal du vol de token par XSS. Un script malveillant injecté dans la page ne peut pas lire ni exfiltrer le cookie.

**Compromis**

Les cookies httpOnly imposent `withCredentials: true` sur chaque appel Axios côté frontend, et la configuration CORS du backend doit explicitement autoriser l'origine du frontend avec `credentials: true`. La valeur de `origin` doit être une URL précise, jamais `"*"`, sous peine que le browser refuse d'envoyer les cookies. Ce point doit être documenté et vérifié en revue de code.

---

## 7. Infrastructure — Docker Compose + GitHub Actions

**Pourquoi Docker Compose ?**

Le cahier des charges impose explicitement que les données survivent à un redémarrage de conteneur. Les volumes Docker nommés répondent à cette exigence avec une seule ligne dans le fichier Compose. Docker Compose est l'outil d'orchestration adapté à cette échelle : il gère cinq services avec une commande unique (`docker-compose up -d`) et produit une configuration déclarative lisible sans expérience DevOps préalable.

**Pourquoi GitHub Actions ?**

GitHub Actions est gratuit pour les dépôts publics, tourne sur l'infrastructure GitHub, et s'intègre directement dans les pull requests sans infrastructure supplémentaire à gérer.

**Compromis**

Docker Compose ne gère pas la reprise automatique d'un conteneur planté au-delà de `restart: unless-stopped`, ni les déploiements progressifs, ni les quotas de ressources par service. Kubernetes adresserait tout cela mais nécessite d'écrire des Deployments, Services, PersistentVolumeClaims, règles d'Ingress et politiques RBAC pour cinq services — un investissement en configuration disproportionné sans bénéfice réel à cette échelle.

---

## 8. Récapitulatif

| Couche | Décision | Justification principale |
|---|---|---|
| Architecture globale | Docker Compose, quatre services | Isolation des responsabilités, persistance via volume nommé |
| Frontend | React + Vite | Écosystème le plus large, SSR non nécessaire |
| Backend | Node.js + Express + Prisma, architecture quatre couches | Cohérence JS full-stack, structure explicite, client type-safe |
| Base de données | PostgreSQL 15 + pgvector | Intégrité relationnelle et similarité vectorielle dans un seul moteur |
| IA | sentence-transformers (all-MiniLM-L6-v2), microservice Python local | Matching sémantique sans API externe, compatible CPU |
| Auth | JWT dans cookie httpOnly, bcrypt work factor 12 | Stateless, résistant au XSS, compatible avec le déploiement Docker |
| CI/CD | GitHub Actions | Gratuit, sans infrastructure à gérer, intégré aux pull requests |
| Validation des entrées | Schémas Zod via middleware | Validation centralisée, prévention des injections à la frontière |
| Sécurité HTTP | helmet.js + express-rate-limit + CORS strict | Défense en profondeur au niveau de la couche HTTP |

---

*Ce document décrit les décisions prises avant le début de l'implémentation. Il doit être mis à jour si une décision change en cours de développement.*
