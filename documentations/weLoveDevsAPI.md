# Documentation API WeLoveDevs

> Base URL : `https://epi-api.welovedevs.com`
> Pour les mesures de sécurité liées à la clé API, voir [`security.md`](./security.md).

---

## Sommaire

1. [Authentification](#1-authentification)
2. [Endpoints](#2-endpoints)
3. [Paramètres de requête](#3-paramètres-de-requête)
4. [Structure de la réponse](#4-structure-de-la-réponse)
5. [Objet `offer`](#5-objet-offer)
6. [Sous-objets détaillés](#6-sous-objets-détaillés)
7. [Valeurs énumérées](#7-valeurs-énumérées)
8. [Exemple d'utilisation dans le cron](#8-exemple-dutilisation-dans-le-cron)

---

## 1. Authentification

L'API nécessite une clé d'authentification transmise via un header HTTP.

```http
Authorization: Bearer <WELD_API_KEY>
```

La clé est stockée dans la variable d'environnement `WELD_API_KEY` (jamais committée — voir `security.md`).

---

## 2. Endpoints

### `GET /v1`

Récupère la liste paginée des offres d'emploi publiées.

```http
GET https://epi-api.welovedevs.com/v1?size=50
```

**Réponse :** `200 OK` — `application/json`

---

## 3. Paramètres de requête

| Paramètre | Type    | Obligatoire | Description                                                                 |
|-----------|---------|-------------|-----------------------------------------------------------------------------|
| `q`       | string  | non         | Recherche textuelle — filtre sur le titre, les compétences et la description. Ex : `?q=Js`, `?q=React`, `?q=fullstack` |
| `size`    | integer | non         | Nombre d'offres retournées par page (défaut : ?)                            |
| `page`    | integer | non         | Numéro de page pour la pagination (commence à `0`)                          |

**Effet de `q` sur `totalCount` :** le champ `totalCount` reflète le nombre d'offres correspondant à la recherche, pas le total global. Sans `q` : `1937` offres. Avec `?q=Js` : `184` offres.

> ⚠️ La valeur exacte du défaut et les limites max de `size` ne sont pas documentées. À valider lors de l'intégration.

**Exemples d'URL :**

```http
GET /v1?size=50                     # Toutes les offres, page 1
GET /v1?q=React&size=50             # Offres React
GET /v1?q=fullstack&size=50&page=1  # Page 2 des offres fullstack
```

---

## 4. Structure de la réponse

```json
{
  "totalCount": 1937,
  "values": [ /* tableau d'objets offer */ ]
}
```

| Champ        | Type    | Description                                 |
|--------------|---------|---------------------------------------------|
| `totalCount` | integer | Nombre total d'offres disponibles (toutes pages confondues) |
| `values`     | array   | Tableau des offres pour la page courante    |

---

## 5. Objet `offer`

| Champ               | Type             | Description                                                       |
|---------------------|------------------|-------------------------------------------------------------------|
| `id`                | string           | Identifiant unique de l'offre — à stocker comme `external_id`    |
| `objectID`          | string           | Identique à `id` (alias Algolia)                                  |
| `title`             | string           | Intitulé du poste                                                 |
| `seoAlias`          | string           | Slug SEO de l'offre                                               |
| `reference`         | string           | Référence interne de l'entreprise (optionnel)                     |
| `status`            | string           | État de l'offre — voir [valeurs énumérées](#7-valeurs-énumérées) |
| `type`              | string           | Type de l'annonce (`"company_job"`)                               |
| `premium`           | boolean / string / integer | `true`, date ISO string, timestamp ms, ou absent si non premium |
| `companyId`         | string           | Identifiant de l'entreprise                                       |
| `creatorId`         | string           | Identifiant du créateur de l'annonce                              |
| `contractTypes`     | string[]         | Types de contrat — voir [valeurs énumérées](#7-valeurs-énumérées)|
| `descriptionPreview`| string           | Extrait du corps de l'offre (≈ 400 caractères)                   |
| `skillsList`        | object[]         | Compétences requises — voir [sous-objets](#6-sous-objets-détaillés) |
| `profession`        | object           | Métier associé — voir [sous-objets](#6-sous-objets-détaillés)    |
| `details`           | object           | Paramètres détaillés — voir [sous-objets](#6-sous-objets-détaillés) |
| `smallCompany`      | object           | Informations résumées de l'entreprise                             |
| `_geoloc`           | object[]         | Coordonnées GPS `{ lat, lng }`                                    |
| `formattedPlaces`   | string[]         | Localisation lisible ex. `"Paris, France"` (optionnel)            |
| `ranking`           | integer          | Score de classement Algolia (10 = premium, 30 = standard)         |
| `application30Days` | boolean          | `true` si candidature possible dans les 30 derniers jours (optionnel) |
| `analytics`         | object           | Métriques de l'offre — voir [sous-objets](#6-sous-objets-détaillés) |
| `helmetHandle`      | string           | Handle interne (usage UI WeLoveDevs)                              |
| `createdAt`         | integer (µs)     | Timestamp de création en **microsecondes** Unix                   |
| `lastUpdate`        | integer (µs)     | Timestamp de dernière mise à jour en **microsecondes** Unix       |
| `publishDate`       | integer (µs)     | Timestamp de publication en **microsecondes** Unix                |

> ⚠️ Les timestamps sont en **microsecondes** (pas millisecondes). Diviser par 1000 pour obtenir un timestamp JS standard : `new Date(publishDate / 1000)`.

---

## 6. Sous-objets détaillés

### `skillsList[]`

```json
{ "name": "NodeJS", "value": 50.0 }
```

| Champ   | Type   | Description                                        |
|---------|--------|----------------------------------------------------|
| `name`  | string | Nom de la compétence                               |
| `value` | float  | Importance relative (0–100) — 100 = requis, 50 = souhaité |

---

### `profession`

```json
{
  "algoliaKeyword": "backend",
  "langContent": {
    "fr": { "displayName": "Développeur·euse Back-end", "name": "Développeur Back-end" },
    "en": { "displayName": "Back-end developer",        "name": "Back-end developer" }
  }
}
```

| Champ            | Type   | Description                            |
|------------------|--------|----------------------------------------|
| `algoliaKeyword` | string | Catégorie Algolia du métier            |
| `langContent.fr` | object | Libellé localisé français              |
| `langContent.en` | object | Libellé localisé anglais               |

---

### `details`

```json
{
  "contracts": { "permanent": true },
  "locale": "fr",
  "places": { "<place_id>": { "position": 0, "precise": true, "updatedAt": 1717498298472 } },
  "professionId": "-Mx44QoDU81SRDJrb13z",
  "remotePolicy": { "daysPerWeek": 3, "frequency": "hybrid" },
  "requiredExperience": 3,
  "salary": { "currency": "€", "min": 45, "max": 60, "recurrence": "year", "maxPerYear": 60 }
}
```

| Champ                      | Type    | Description                                                 |
|----------------------------|---------|-------------------------------------------------------------|
| `contracts`                | object  | Clés = types de contrat, valeur = `true`                   |
| `locale`                   | string  | Langue de l'offre (`"fr"`, `"en"`) — optionnel             |
| `places`                   | object  | Map `place_id → { position, precise?, updatedAt? }`        |
| `professionId`             | string  | Identifiant interne du métier                               |
| `remotePolicy.frequency`   | string  | Politique de télétravail — voir [valeurs énumérées](#7-valeurs-énumérées) |
| `remotePolicy.daysPerWeek` | integer | Jours de télétravail par semaine (absent si `frequency = "no"`) |
| `requiredExperience`       | integer | Années d'expérience requises (global)                       |
| `requiredExperiencePro`    | integer | Années d'expérience pro uniquement (optionnel)              |
| `acceptRemote`             | string  | Ancienne clé de remote (`"NEVER"`, `"REGULARLY"`) — remplacée par `remotePolicy`, peut coexister |
| `start`                    | string  | Date de début souhaitée (`"asap"` ou date `"YYYY/MM/DD"`) — optionnel |
| `salary.min`               | integer | Salaire minimum (en `recurrence`)                           |
| `salary.max`               | integer | Salaire maximum (en `recurrence`)                           |
| `salary.maxPerYear`        | integer | Salaire max annuel (peut différer si `recurrence ≠ year`)  |
| `salary.currency`          | string  | Devise (`"€"`) — optionnel, parfois absent                  |
| `salary.recurrence`        | string  | Périodicité (`"year"`, `"month"`, `"day"`) — optionnel     |

> ⚠️ `salary.currency` et `salary.recurrence` peuvent être absents sur certaines offres. Prévoir des valeurs par défaut dans la normalisation.

---

### `smallCompany`

```json
{
  "companyName": "Sensefuel",
  "handle": "vs1r7aaTbKJhUp31PU8b",
  "id": "5Qz4LAMygzbmPiFYBS0eUoUgHIB3",
  "seoAlias": "sensefuel",
  "companyType": 4,
  "companyTypeExplicit": "software_publisher",
  "sectors": ["SAAS", "B_B", "E_Commerce_Marketplaces"]
}
```

| Champ                 | Type     | Description                         |
|-----------------------|----------|-------------------------------------|
| `id`                  | string   | Identifiant unique de l'entreprise  |
| `companyName`         | string   | Nom de l'entreprise                 |
| `handle`              | string   | Handle interne                      |
| `seoAlias`            | string   | Slug SEO de la page entreprise      |
| `companyType`         | integer  | Type numérique de la structure      |
| `companyTypeExplicit` | string   | Type lisible (`"software_publisher"`, ...) |
| `sectors`             | string[] | Secteurs d'activité                 |
| `gallery.handle`      | string   | Handle de la galerie photos (optionnel) |

---

### `analytics`

```json
{
  "applications": 11,
  "applyBtnClicks": 16,
  "atsApplications": 0,
  "cta": 3.86,
  "ctr": 5.61,
  "remoteApplications": 0,
  "totalApplications": 11,
  "updatedAt": 1776979873911000,
  "visitsCount": 285
}
```

| Champ               | Type    | Description                                              |
|---------------------|---------|----------------------------------------------------------|
| `visitsCount`       | integer | Nombre de vues de l'offre                                |
| `applyBtnClicks`    | integer | Clics sur le bouton "Postuler"                           |
| `applications`      | integer | Candidatures reçues via WeLoveDevs                       |
| `atsApplications`   | integer | Candidatures via ATS externe                             |
| `remoteApplications`| integer | Candidatures à distance                                  |
| `totalApplications` | integer | Total toutes sources                                     |
| `ctr`               | float   | Click-through rate (clics / vues × 100)                  |
| `cta`               | float   | Conversion candidature (applications / clics × 100)      |
| `updatedAt`         | integer (µs) | Timestamp de mise à jour des métriques              |

> Ces données sont disponibles dans la réponse mais **ne doivent pas être stockées** dans la base locale — elles sont propres à la plateforme WeLoveDevs et non pertinentes pour le matching.

---

## 7. Valeurs énumérées

### `status`

| Valeur           | Description            |
|------------------|------------------------|
| `JOB_PUBLISHED`  | Offre active publiée   |
| `JOB_CLOSED`     | Offre clôturée         |

### `contractTypes[]`

| Valeur        | Description          |
|---------------|----------------------|
| `permanent`   | CDI                  |
| `fixed-term`  | CDD                  |
| `freelance`   | Freelance / mission  |
| `internship`  | Stage                |
| `apprenticeship` | Alternance        |

### `remotePolicy.frequency`

| Valeur       | Description                      |
|--------------|----------------------------------|
| `full`       | Full remote                      |
| `hybrid`     | Hybride                          |
| `fullTime`   | Présentiel uniquement (variante) |
| `no`         | Présentiel uniquement (ancienne valeur via `acceptRemote`) |

> ⚠️ `"fullTime"` et `"no"` ont été observés pour désigner le présentiel — normaliser les deux vers la même valeur côté BDD.

### `companyTypeExplicit`

| Valeur                | Description             |
|-----------------------|-------------------------|
| `product_company`     | Éditeur produit         |
| `software_publisher`  | Éditeur logiciel        |
| `service_company`     | ESN / SSII              |
| `startup`             | Startup                 |
| `web_agency`          | Agence web              |
| `consultiung_company` | Cabinet de conseil (sic — faute de frappe dans l'API) |


### Champs retenus pour le stockage (`offers` et tables liées)

| Champ API WeLoveDevs          | Colonne / Table BDD | Traitement / Normalisation |
|-------------------------------|---------------------|----------------------------|
| `id`                          | `external_id`       | `String(raw.id)` |
| `title`                       | `title`             | `truncate(255)` |
| `smallCompany.companyName`    | `company`           | `truncate(255)` |
| `formattedPlaces[0]`          | `location`          | `truncate(255)` |
| `contractTypes[0]`            | `contract_type`     | Mappé en `CDI`, `CDD`, `Freelance`, etc. |
| `descriptionPreview`          | `description`       | Stocké tel quel |
| `details.salary.min`          | `salary_min`        | `Int` |
| `details.salary.max`          | `salary_max`        | `Int` |
| `skillsList`                  | Table `skills`      | Extraction des `name`, upsert dans `skills` |
| `publishDate`                 | `published_at`      | `/ 1000` (Microsecondes vers Date JS) |
| `"welovedevs"` (fixe)         | `source`            | Source de l'offre |
| calculé via `/embed`          | `offer_embedding`   | Basé sur `title` + `description` + `skills` |

---

*Ce document doit être mis à jour si l'API WeLoveDevs modifie sa structure de réponse ou ses endpoints.*