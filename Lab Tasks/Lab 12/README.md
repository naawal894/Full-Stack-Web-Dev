# Lab 12 — ETHNC Storefront and API Integration

Lab 12 combines the React storefront from Lab 11 with the NestJS, TypeORM, and
PostgreSQL API from Lab 10. The frontend calls the backend with `fetch` through
the `/api` path. Vite proxies these requests to `http://localhost:3000` and
removes the `/api` prefix before forwarding them.

## Project layout

```text
Lab 12/
├── backend/   # NestJS API copied from Lab 10
└── frontend/  # React storefront copied from Lab 11
```

## Start the backend

1. Make sure PostgreSQL is running and create the `ethnc_store` database.
2. In a terminal, change to `Lab Tasks/Lab 12/backend` and install dependencies:

   ```sh
   npm install
   ```

3. Create the local environment file from the example and update its database
   settings if needed:

   ```sh
   npm run setup:env
   ```

4. Apply the database migration and seed the database:

   ```sh
   npm run db:migrate
   npm run db:seed
   ```

5. Start the API:

   ```sh
   npm run start:dev
   ```

The backend listens on `http://localhost:3000`.

## Start the frontend

In a second terminal, change to `Lab Tasks/Lab 12/frontend` and run:

```sh
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).
Keep the backend running so product, authentication, cart, and order requests
from the storefront can reach the API.

To create a production frontend build, run `npm run build` from the `frontend`
directory. To build the backend, run `npm run build` from the `backend`
directory.
