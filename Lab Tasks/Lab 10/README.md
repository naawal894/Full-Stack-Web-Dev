# Lab 9 — NestJS Authentication & Authorization (ETHNC E-Commerce Store)

**Course:** Full Stack Web Development (CS-301L)  
**Student:** Nawal Fateh  
**Roll Number:** 242211  
**University:** Air University, Islamabad  
**Semester:** 5th (Fall 2026)  
**Section:** BSCS-V-B (Shift-I)  
**Instructor:** Obaid Ullah Khan  

---

## 1. Overview & Evolution from Lab 8

In **Lab 8**, the backend REST API for the **ETHNC E-Commerce Store** was constructed under strict initial constraints (*NO Guards, NO Middleware, NO Auth*).

In **Lab 9**, we upgrade the architecture to the **full NestJS Request Lifecycle Pipeline** with production-grade **Middleware, Guards (Authentication & Authorization), Interceptors, Validation Pipes (DTOs), and Exception Filters**:
1. **Middleware (`RequestContextMiddleware`)**:
   - Executes first on every incoming request (`forRoutes('*')`).
   - Attaches/preserves `X-Request-Id`, records request start timestamps, normalizes Authorization headers, and initializes the request pipeline trace.
2. **Authentication & Authorization Guards (`JwtAuthGuard`, `RolesGuard`, `OwnershipGuard`)**:
   - **JWT Bearer Token Authentication** via `@nestjs/jwt`, `@nestjs/passport`, and `JwtAuthGuard` (with `@Public()` opt-out for open endpoints).
   - **Bcrypt password hashing** with 10 salt rounds (no plain-text passwords ever stored or returned).
   - **Role-Based Access Control (`RolesGuard`)**: Strict segregation between `admin` and `customer` roles via `@Roles()`.
   - **Resource Ownership Isolation (`OwnershipGuard` + `@CheckOwnership()`)**: Customers can only view, mutate, or checkout their own profiles, shopping carts, and order receipts (`403 Forbidden` on cross-tenant access).
3. **Interceptors (`LoggingInterceptor`, `ResponseTransformInterceptor`)**:
   - Pre-controller & post-controller execution hooks.
   - Measures latency (`X-Response-Time`), attaches `X-Pipeline-Trace` and `X-Auth-Status` headers, logs requests, and strips any `password` properties defensively from responses.
4. **Pipes & DTO Validation (`PipelineValidationPipe`, `ParseIntPipe`, `class-validator`)**:
   - Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`) validating class-based DTOs across `auth`, `products`, `cart`, `orders`, and `users`.
   - `ParseIntPipe` on all numeric route parameters (`:id`, `:userId`, `:productId`).
5. **Exception Filter (`AllExceptionsFilter`)**:
   - Unified error response envelope (`statusCode`, `error`, `message`, `path`, `method`, `requestId`, `timestamp`) across all pipeline stages.

```
Incoming Request
  └─▶ 1. Middleware (RequestContextMiddleware)
        └─▶ 2. Guards (JwtAuthGuard -> RolesGuard -> OwnershipGuard)
              └─▶ 3. Interceptors [Pre] (LoggingInterceptor -> ResponseTransformInterceptor)
                    └─▶ 4. Pipes (PipelineValidationPipe + ParseIntPipe)
                          └─▶ 5. Controller Route Handler -> Service
                    └─▶ 6. Interceptors [Post] (Headers, Sanitization, Timing)
              └─▶ 7. Exception Filter (AllExceptionsFilter on thrown errors)
        └─▶ Outgoing Response
```

---

## 2. Architecture & File Structure

```
Lab Tasks/Lab 9/
├── package.json                  # Scripts & dependencies (NestJS, JWT, Passport, Bcrypt)
├── tsconfig.json                 # TypeScript compilation settings
├── nest-cli.json
├── README.md                     # Comprehensive documentation
├── ethnc-lab9.postman_collection.json # Ready-to-import Postman test collection
├── test/
│   └── auth.e2e-spec.ts          # Automated 37-point E2E verification test suite
└── src/
    ├── main.ts                   # Bootstraps server on port 3009 (CORS enabled)
    ├── app.controller.ts         # Root discovery & /health check
    ├── app.module.ts             # Orchestrates Auth, Users, Products, Cart, Orders
    │
    ├── common/                   # Shared guards, decorators, and constants
    │   ├── constants.ts          # Role enum (ADMIN, CUSTOMER), JWT secret & expiration
    │   ├── decorators/
    │   │   ├── roles.decorator.ts        # @Roles(Role.ADMIN, Role.CUSTOMER)
    │   │   └── current-user.decorator.ts # @CurrentUser() user: AuthUser
    │   └── guards/
    │       ├── jwt-auth.guard.ts         # JwtAuthGuard extending Passport AuthGuard
    │       └── roles.guard.ts            # RolesGuard enforcing Reflector role metadata
    │
    ├── auth/                     # Authentication Domain
    │   ├── auth.module.ts
    │   ├── auth.controller.ts    # /auth/register, /auth/login, /auth/profile
    │   ├── auth.service.ts       # Bcrypt verification, JWT signing, profile hydration
    │   ├── strategies/
    │   │   └── jwt.strategy.ts   # Passport JWT Bearer extraction & validation
    │   └── dto/
    │       ├── register.dto.ts
    │       └── login.dto.ts
    │
    ├── users/                    # User Profiles & RBAC
    │   ├── users.module.ts
    │   ├── users.controller.ts   # Admin user list, profile access, backward-compatible signup/login
    │   └── users.service.ts      # In-memory user repository with pre-seeded accounts
    │
    ├── products/                 # Public Catalog & Admin Management
    │   ├── products.module.ts
    │   ├── products.controller.ts# Public GET, Admin POST/PATCH/DELETE, Auth review
    │   ├── products.service.ts
    │   └── data/
    │       └── products.seed.ts  # 8 seeded Pakistani couture items from Lab 3
    │
    ├── cart/                     # Shopping Cart with Ownership Isolation
    │   ├── cart.module.ts
    │   ├── cart.controller.ts    # Cart access gated to owner or Admin
    │   └── cart.service.ts       # Cart calculation, shipping rules (PKR 5,000 threshold), coupons
    │
    └── orders/                   # Orders & Checkout Domain
        ├── orders.module.ts
        ├── orders.controller.ts  # Customer checkout/view/cancel, Admin status management
        └── orders.service.ts     # Order state machine & automatic inventory restoration
```

---

## 3. Pre-Seeded Test Accounts

The service comes initialized with pre-hashed credentials ready for testing:

| Role | Name | Email | Password | Permissions |
|---|---|---|---|---|
| **Admin** | Store Administrator | `admin@ethnc.com` | `Admin123!` | Full catalog CRUD, update order status, view all orders/users |
| **Customer** | Nawal Fateh | `nawal@example.com` | `Password123!` | Browse, review, manage own cart (ID: 2), place/cancel own orders |
| **Customer** | Hamza Khan | `hamza@example.com` | `Customer123!` | Browse, review, manage own cart (ID: 3), place/cancel own orders |

---

## 4. REST API Specification

### 4.1 Authentication Endpoints (`/auth`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Register customer account; returns JWT + sanitized user |
| `POST` | `/auth/login` | Public | Validates email/password; returns JWT `access_token` |
| `GET` | `/auth/profile` | Authenticated | Returns current authenticated user and profile |
| `GET` | `/auth/me` | Authenticated | Alias for `/auth/profile` |

---

### 4.2 Products & Catalog (`/products`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/products` | **Public** | List all catalog products (optional `?category=`) |
| `GET` | `/products/:id` | **Public** | Get single product specs, inventory, and reviews |
| `POST` | `/products` | **Admin Only** | Add new couture product to catalog |
| `PATCH` | `/products/:id` | **Admin Only** | Update product pricing, description, or stock |
| `DELETE` | `/products/:id` | **Admin Only** | Remove product from store catalog |
| `POST` | `/products/:id/reviews` | **Authenticated** | Submit product review (reviewer identity auto-bound) |

---

### 4.3 Shopping Cart (`/cart`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/cart` | **Authenticated** | View currently authenticated user's cart |
| `POST` | `/cart` | **Authenticated** | Add item to current user's cart |
| `PATCH` | `/cart` | **Authenticated** | Update item quantity in current user's cart |
| `DELETE` | `/cart/clear` | **Authenticated** | Clear all items from current user's cart |
| `GET` | `/cart/:userId` | **Owner / Admin** | View specified user's cart (403 if unauthorized) |
| `POST` | `/cart/:userId` | **Owner / Admin** | Add product variant to specified cart |
| `PATCH` | `/cart/:userId` | **Owner / Admin** | Adjust item quantity |
| `DELETE` | `/cart/:userId/item/:productId` | **Owner / Admin** | Remove product from cart |
| `POST` | `/cart/:userId/coupon` | **Owner / Admin** | Apply discount coupon (`ETHNC10`, `SALE20`) |
| `DELETE` | `/cart/:userId/clear` | **Owner / Admin** | Clear cart |

> **Shipping Rule (from Lab 3 Banner):**  
> Orders with subtotal **>= PKR 5,000** qualify for **Free Shipping** (`shippingFee = 0`).  
> Subtotals below PKR 5,000 incur a flat **PKR 250** delivery fee.

---

### 4.4 Checkout & Orders (`/orders`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/orders` | **Authenticated** | Check out active cart; creates order & deducts inventory |
| `GET` | `/orders` | **Authenticated** | Admin sees all orders; Customer sees only their own |
| `GET` | `/orders/my-orders` | **Authenticated** | Customer order history |
| `GET` | `/orders/user/:userId` | **Owner / Admin** | Orders for specified user |
| `GET` | `/orders/:id` | **Owner / Admin** | Detailed order receipt with tracking |
| `PATCH` | `/orders/:id/status` | **Admin Only** | Advance status (`Confirmed`, `Processing`, `Shipped`, `Delivered`) |
| `DELETE` | `/orders/:id` | **Owner / Admin** | Cancel order & automatically restore inventory |

---

### 4.5 Users Management (`/users`)

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/users` | **Admin Only** | List all registered customers and administrators |
| `GET` | `/users/:id` | **Owner / Admin** | View user profile details |
| `PUT` | `/users/:id` | **Owner / Admin** | Update profile details (role escalation blocked for customers) |
| `DELETE` | `/users/:id` | **Admin Only** | Remove user account |
| `POST` | `/users/signup` | **Public** | Backward-compatible registration |
| `POST` | `/users/login` | **Public** | Backward-compatible login |

---

## 5. How to Run the Project

### 1. Build the TypeScript Project
```bash
# From within "Lab Tasks/Lab 9"
npm run build
```

### 2. Start the Server
```bash
# Start in standard mode:
npm start

# Or start in watch mode for development:
npm run start:dev
```
The server will boot on **`http://localhost:3009`**.

### 3. Run the E2E Verification Test Suite
```bash
npm run test:auth
```
Executes all 37 assertions testing authentication boundaries, token validation, Admin catalog guarding, and cart/order ownership security.

---

## 6. Verification Test Results

```
=============================================================
 Starting Lab 9 Auth & RBAC E2E Verification Suite
=============================================================

--- 1. Service Health & Discovery ---
  [PASS] GET / returns 200 OK
  [PASS] Root metadata reflects Lab 9 API
  [PASS] GET /health returns status ok

--- 2. Public Catalog Browsing (No Auth Required) ---
  [PASS] GET /products allows public browsing
  [PASS] Catalog has at least 8 seeded couture products
  [PASS] GET /products/1 returns product details

--- 3. Protected Endpoints Reject Unauthenticated Access ---
  [PASS] POST /products without token returns 401 Unauthorized
  [PASS] GET /cart without token returns 401 Unauthorized
  [PASS] GET /orders without token returns 401 Unauthorized
  [PASS] GET /users without token returns 401 Unauthorized

--- 4. Authentication & Credentials Verification ---
  [PASS] Admin login succeeds with 200 OK
  [PASS] Admin login yields valid JWT access_token
  [PASS] Admin user payload contains role "admin"
  [PASS] Customer 1 (Nawal) login succeeds
  [PASS] Customer 1 payload contains role "customer"
  [PASS] Customer 2 (Hamza) login succeeds
  [PASS] Login with incorrect password returns 401 Unauthorized

--- 5. User Profile via Token ---
  [PASS] GET /auth/profile returns 200 with Bearer token
  [PASS] Profile matches authenticated identity

--- 6. Role-Based Authorization: Catalog Management ---
  [PASS] Customer attempting POST /products returns 403 Forbidden
  [PASS] Admin attempting POST /products succeeds with 201 Created
  [PASS] Admin can PATCH product price

--- 7. Product Reviews with Auto-Bound Identity ---
  [PASS] Authenticated customer can submit product review
  [PASS] Review auto-binds authenticated customer name

--- 8. Cart Authorization & Ownership Protection ---
  [PASS] Customer 1 adds item to their own cart
  [PASS] Customer 2 viewing Customer 1 cart returns 403 Forbidden
  [PASS] Customer 2 modifying Customer 1 cart returns 403 Forbidden
  [PASS] Admin can view Customer 1 cart
  [PASS] Customer applies valid coupon "ETHNC10"

--- 9. Orders Authorization & Fulfillment Workflow ---
  [PASS] Customer 1 successfully checks out and places order
  [PASS] Order initializes in "Confirmed" status
  [PASS] Customer 2 attempting to view Customer 1 order returns 403 Forbidden
  [PASS] Customer cannot update order fulfillment status (403 Forbidden)
  [PASS] Admin updates order status to "Shipped"
  [PASS] Customer cancels their own order, inventory restored

--- 10. User Management RBAC (Admin vs Customer) ---
  [PASS] Customer attempting GET /users returns 403 Forbidden
  [PASS] Admin successfully retrieves all registered users

=============================================================
 Summary: 37 PASSED, 0 FAILED
=============================================================
```
