# Lab 11 — ETHNC React Store and NestJS API

Lab 11 rebuilds the Lab 3 ETHNC storefront as a responsive React application and includes a copy of the Lab 10 NestJS, TypeORM, and PostgreSQL backend. The storefront keeps Lab 3's editorial hero, category navigation, catalog, bag, sign-in/sign-up, testimonials, newsletter, and footer while using shared React state for products, authentication, and cart operations.

## Project layout

```text
Lab 11/
├── frontend/                 # React + TypeScript + Vite storefront
│   ├── public/
│   │   ├── favicon.svg
│   │   └── images/           # Lab 3 campaign photography
│   └── src/
│       ├── components/       # Header, footer, catalog cards, shared feedback
│       ├── pages/            # Home, product, bag, auth, checkout, account
│       └── StoreContext.tsx  # Shared product, user, and cart state
├── src/                      # Lab 10 NestJS API
│   ├── database/migrations/
│   └── products/
└── test/
```

## Start the backend

1. Install PostgreSQL and create the `ethnc_store` database.
2. From `Lab Tasks/Lab 11`, install dependencies if needed:

   ```sh
   npm install
   ```

3. Create `.env` from the template and update the database credentials:

   ```sh
   npm run setup:env
   ```

4. Apply migrations and seed the catalog, category images, test accounts, and coupons:

   ```sh
   npm run db:migrate
   npm run db:seed
   ```

5. Start and build the API:

   ```sh
   npm run start:dev
   npm run build
   ```

The API listens on `http://localhost:3000`. CORS is enabled for local frontend development. The frontend proxies `/api` requests to this API.

### Category image lookup

The `category_image_mappings` table stores a single image path for each product category. The product API adds `imagePath` to each product based on its category; the React catalog and bag render that API field rather than assigning product pictures in the UI. The follow-up migration creates and populates the lookup for an existing Lab 10 database. Re-running the seed upserts the current category paths, so existing products use the latest mapping even if their category image was previously missing or outdated.

Product photos are hosted from `frontend/public/images`. Keep their public paths (for example, `/images/product-1.jpg`) aligned with the lookup values if the storefront assets are moved.

## Start the frontend

From `Lab Tasks/Lab 11/frontend`:

```sh
npm install
npm run dev
npm run build
```

Vite prints the local URL (normally `http://localhost:5173`). The production build is written to `frontend/dist`.

## Store functionality

- Browse products and open product details; filter by category and search name, description, or category.
- Add products and variants to a guest bag saved in local storage, or to the authenticated user's API cart. Guest items are synced after sign-in.
- Update quantities, remove bag items, apply the backend coupons (`ETHNC10`, `WELCOME10`, and `SALE20`), and see calculated shipping and totals.
- Register, sign in, sign out, view account details and order history, and complete checkout through the order API.
- Use the responsive category navigation and custom ETHNC favicon on desktop and mobile.

Seeded login accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@ethnc.com` | `Admin123!` |
| Customer | `nawal@example.com` | `Password123!` |
| Customer | `hamza@example.com` | `Customer123!` |
