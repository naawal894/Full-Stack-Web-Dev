# Lab 13 — Containerized ETHNC E-Commerce App, CI/CD & Render Deployment

Lab 13 containerizes the Lab 12 NestJS + TypeORM + PostgreSQL backend and React + Vite storefront with Docker, Nginx, Docker Compose, GitHub Actions CI/CD, and a root Render Blueprint (`render.yaml`).

## Project layout

```text
Lab 13/
├── backend/
│   ├── Dockerfile
│   ├── docker-entrypoint.sh
│   └── src/
├── frontend/
│   ├── Dockerfile
│   ├── nginx/
│   │   ├── default.conf.template
│   │   └── 15-set-backend-url.envsh
│   └── src/
└── docker-compose.yml
```

## Run locally with Docker Compose

From `Lab Tasks/Lab 13`:

```sh
docker compose up --build
```

- **Frontend (Nginx):** `http://localhost:8080`
- **Backend API:** `http://localhost:3000`
- **Health Check:** `http://localhost:3000/api/health` (also proxied at `http://localhost:8080/api/health`)

On container startup, the backend runs compiled TypeORM migrations (`dist/database/data-source.js`) and idempotent seeding (`dist/database/seed.js`) before starting NestJS on `0.0.0.0:3000`.

## Deployment (Render Blueprint)

The repository root includes `render.yaml`, which provisions:
1. `ethnc-lab13-db` — Free PostgreSQL database
2. `ethnc-lab13-backend` — Docker web service with `/api/health` health check and auto-enabled Postgres SSL for external Render URLs
3. `ethnc-lab13-frontend` — Nginx Docker web service resolving `BACKEND_HOST` to `https://<BACKEND_HOST>.onrender.com` when `RENDER=true`

## CI/CD (GitHub Actions)

`.github/workflows/lab13-ci-cd.yml` runs on pushes/PRs affecting Lab 13:
1. **Backend CI:** Spins up Postgres, builds, runs compiled migrations + seed, and executes `npm run test:auth`.
2. **Frontend CI:** Builds the Vite React bundle.
3. **GHCR Publish (`main`):** Builds and pushes both Docker images to GitHub Container Registry.
4. **Render Deploy (`main`):** Triggers `RENDER_BACKEND_DEPLOY_HOOK` and `RENDER_FRONTEND_DEPLOY_HOOK` repository secrets when configured.
