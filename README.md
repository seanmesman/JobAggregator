# JobAggregator

[![CI](https://github.com/seanmesman/JobAggregator/actions/workflows/ci.yml/badge.svg)](https://github.com/seanmesman/JobAggregator/actions/workflows/ci.yml)

A tech job board for developers: it collects offers automatically and ranks them by how well each one matches the user's profile, using sentence embeddings.

![Login page](docs/screenshot-login.png)

## Features

- Sign-up and login with a JWT stored in an httpOnly cookie, user profile and bio
- Offer feed sorted by match score: profile and offers are embedded (384-dimension vectors) and compared with cosine similarity in PostgreSQL (pgvector), with a minimum-score filter
- Offer details and saved offers
- Automatic ingestion from the WeLoveDevs API on a cron schedule: normalisation, upsert by external ID and embedding of each new offer
- Admin area: CSV import, user and role management, activate or delete offers, manual ingestion, statistics

## Tech stack

| Service | Technologies |
|---|---|
| Front end | React 19, TypeScript, Vite, React Router, Axios |
| API | Node.js, Express, Prisma, Zod, node-cron, Pino, Helmet |
| Embedding service | Python, FastAPI, sentence-transformers (`all-MiniLM-L6-v2`) |
| Database | PostgreSQL 15 + pgvector |
| Infrastructure | Docker Compose, GitHub Actions |

## Run locally

Requirements: Docker with Docker Compose.

```bash
git clone https://github.com/seanmesman/JobAggregator.git
cd JobAggregator
cp .env.exemple .env      # set the Postgres credentials, JWT_SECRET and WELD_API_KEY
docker compose up --build
```

- Front end: http://localhost:4173
- API: http://localhost:3000 (health check on `/health`)

The first build takes a few minutes: the `backend-py` image downloads PyTorch and the embedding model. Ingestion from WeLoveDevs needs a valid `WELD_API_KEY`; without it, offers can still be imported from `offres.csv` in the admin area.

## Tests and CI

```bash
cd backend && npm ci && npm test     # Jest unit and smoke tests
```

[`ci.yml`](.github/workflows/ci.yml) runs on every push and pull request to `main`: front-end lint and build, back-end lint and tests, Python lint, and a Docker Compose integration test that waits for every healthcheck.

## Team and my part

Epitech team project by Lilian Davezac, Valentin Fontaine, Félix Pouteau, Malek Darouazi and Sean Mesman. This repository is a copy of the team repository with its full Git history.

My part:

- **Embedding service**: the Python FastAPI service (`backend-py`) that turns text into vectors (`/embed`) and compares two texts (`/similarity`)
- **WeLoveDevs ingestion**: API client, offer normalisation (with unit tests), ingestion service and the Node client for the embedding service
- **Admin area**: routes, controller, service and validation schema on the API, and the admin page in the front end
- User action logs in the controllers, and the team organisation document

## Documentation

French design documents in [`documentations/`](documentations/): [architecture](documentations/architecture.md), [decisions](documentations/decisions.md), [security](documentations/security.md), [database](documentations/db.md), [WeLoveDevs API](documentations/weLoveDevsAPI.md), [personas](documentations/persona.md), [team organisation](documentations/organisation.md).
