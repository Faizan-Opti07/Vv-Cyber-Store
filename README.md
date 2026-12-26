# Vv Cyber Store

E-commerce store: React (Vite) front end, NestJS API, PostgreSQL. Shipped as Docker images with a GitHub Actions CI/CD pipeline to Vercel.

## Architecture

```mermaid
flowchart LR
  B[Browser] --> W[frontend image<br/>Nginx + React]
  B -->|/api/*| A[backend image<br/>NestJS]
  A --> D[(PostgreSQL)]
```

| | Local (Docker Compose) | Production (Vercel) |
|---|---|---|
| `/api/*` routing | Nginx in the frontend container | rewrites in `vercel.json` |
| Database | `postgres:17-alpine` container | Neon Postgres |
| Images | built on your machine | built by Vercel, stored in Vercel Container Registry |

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
  R -->|if enabled| V[Deploy to Vercel<br/>smoke test live site]
```

Defined in `.github/workflows/ci-cd.yml`. A failing stage stops the ones after it. Pull requests are tested but never publish or deploy. Vercel rebuilds the images from the same commit and Dockerfiles.

**Rollback:** in the Vercel dashboard, open Deployments and promote an earlier one.

## Deploy setup (once)

1. `npx vercel@69 login`, then `npx vercel@69 link` in this folder (project name `vv-cyber-store`).
2. In the Vercel project, open Storage and add a Neon Postgres database. This sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
3. `npx vercel@69 env add ADMIN_API_KEY production` with a long random value.
4. `npx vercel@69 deploy --prod`.
5. Create a token at https://vercel.com/account/tokens, then:

```bash
gh secret set VERCEL_TOKEN        # paste at the prompt
gh secret set VERCEL_ORG_ID       # "orgId" in .vercel/project.json
gh secret set VERCEL_PROJECT_ID   # "projectId" in .vercel/project.json
gh variable set PRODUCTION_URL --body https://<your-production-domain>
gh variable set DEPLOY_ENABLED --body true
```

## Known limits

- Vercel's container support is in beta.
- The API's rate limit sees shoppers as the proxy in front of it, so visitors share one budget.
