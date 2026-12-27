# Vv Cyber Store

E-commerce store: React (Vite) front end, NestJS API, PostgreSQL. Shipped as Docker images with a GitHub Actions CI/CD pipeline to Railway.

**Live store:** https://web-production-366bcab1.up.railway.app

## Architecture

```mermaid
flowchart LR
  B[Browser] --> W[web image<br/>Nginx + React]
  W -->|/api/*| A[api image<br/>NestJS]
  A --> D[(PostgreSQL)]
```

| | Local (Docker Compose) | Production (Railway) |
|---|---|---|
| Images | built on your machine | pulled from ghcr.io |
| API address (`API_URL`) | `http://api:80` | the API service's public URL |
| Database | `postgres:17-alpine` container | Railway PostgreSQL |

## Run locally

```bash
cp .env.example .env    # set both passwords
docker compose up -d --build --wait
bash scripts/smoke.sh
```

Store: http://localhost:8080. Stop with `docker compose down` (add `-v` to erase the data).

## Pipeline

```mermaid
flowchart LR
  P[push / pull request] --> T[Test<br/>API tests, builds]
  T --> I[Build images<br/>start stack, smoke test]
  I -->|main only| R[Push to ghcr.io]
  R -->|if enabled| V[Railway pulls the new images<br/>smoke test live site]
```

Defined in `.github/workflows/ci-cd.yml`. A failing stage stops the ones after it. Pull requests are tested but never publish or deploy. Production runs the images the pipeline tested.

**Rollback:** in Railway, set the service's image tag to an older commit SHA.

## Deploy setup (once)

1. Create a Railway project with PostgreSQL and two Docker Image services, `api` and `web`, from `ghcr.io/faizan-opti07/vv-cyber-store/<name>:latest` (both packages public).
2. `api` variables: `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `ADMIN_API_KEY`, `PORT=80`. `web` variables: `API_URL` (the API's https address), `PORT=80`. Generate a domain for each.
3. In Railway, Project Settings, Tokens: create a project token, then:

```bash
gh secret set RAILWAY_TOKEN      # paste at the prompt
gh variable set PRODUCTION_URL --body https://<web-domain>
gh variable set DEPLOY_ENABLED --body true
```

## Known limits

- Railway's trial lasts 30 days or until its $5 credit is used.
- The API's rate limit sees shoppers as the proxy in front of it, so visitors share one budget.
