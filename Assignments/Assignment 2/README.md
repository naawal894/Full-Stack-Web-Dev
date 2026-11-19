# FixFlow - Campus Maintenance and Service Dispatch System

**Student Information:**
- **Student Name:** Nawal Fateh
- **Roll Number:** 242211
- **Course:** Full Stack Web Development (CS-301) — Fall 2026
- **Tested Environment:** Node.js v18+ and NestJS v10

---

## 1. Project Overview

**FixFlow** is an enterprise-grade campus maintenance and service dispatch REST API built with NestJS and TypeScript. It coordinates the end-to-end lifecycle of campus facility service requests across three core organizational roles:

- **Requesters (Students / Faculty):** Report maintenance issues, monitor ticket progress, cancel unassigned tickets, verify and close resolved requests, reopen recurring issues, and submit satisfaction ratings with feedback.
- **Dispatchers (Campus Facilities Administrators):** Manage service categories, monitor campus-wide workload and service metrics, and dispatch work orders to qualified, available technicians.
- **Technicians (Specialized Facility Staff):** View assigned jobs within their trade specialties (e.g., Electrical, Plumbing, IT Support, Furniture), transition work into active progress, and document resolutions.

FixFlow enforces strict role-based access control (RBAC), fine-grained request lifecycles, workload limits, custom dependency injection abstractions, and structured request/response pipelines.

---

## 2. Quick Start & Setup Guide

### 2.1 Prerequisites
- **Node.js:** v18.0.0 or higher
- **npm:** v9.0.0 or higher

### 2.2 Installation
Clone or navigate to the repository folder and install dependencies:

```bash
cd "Assignments/Assignment 2"
npm install
```

### 2.3 Environment Configuration
Copy the sample environment file to create your local `.env`:

```bash
cp .env.example .env
```

Ensure your `.env` contains the required configuration keys:

```env
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRY=1h
PORT=3000
```

| Variable | Description | Default |
|---|---|---|
| `JWT_SECRET` | Secret key used to sign and verify JSON Web Tokens | `your-secret-key-change-in-production` |
| `JWT_EXPIRY` | Token lifespan (e.g. `1h`, `7d`, `3600s`) | `1h` |
| `PORT` | HTTP server port | `3000` |

### 2.4 Database Seeding
FixFlow ships with an automated seeding script that resets storage and injects predefined users across all roles, standard facility categories, and demo tickets in various workflow stages:

```bash
npm run seed
```

### 2.5 Running the Application
Start the NestJS application in development watch mode:

```bash
npm run start:dev
```

For production builds:

```bash
npm run build
npm run start
```

### 2.6 Base API URL
The application listens on the configured port and routes all endpoints under the `/api` prefix:

```
http://localhost:3000/api
```

### 2.7 Running Verification & Tests
FixFlow includes automated end-to-end verification and DI token swap test suites:

- **Run All Acceptance Scenarios (End-to-End API Test Suite):**
  ```bash
  npm run test:e2e
  ```
  *Executes 68 automated assertions verifying all 11 required scenarios: authentication, role guards, record scoping, full lifecycle transitions, capacity limits, validation pipes, and competing requests.*

- **Run Storage Token Swap Demonstration:**
  ```bash
  npm run test:swap
  ```
  *Demonstrates runtime injection provider replacement (`InMemoryStorage` overridden with `FakeStorage`) without touching business services.*

---

## 3. Demo Accounts & Pre-Seeded Data

All pre-seeded demo accounts share the uniform password: `Password1`.

| Role | Email | Name | Specialties / Details |
|---|---|---|---|
| **Requester** | `ahmad@university.edu` | Ahmad Khan | Student / Campus Requester (Owner of Request #1 and #3) |
| **Requester** | `sara@university.edu` | Sara Ahmed | Faculty / Campus Requester (Owner of Request #2) |
| **Technician** | `ali@university.edu` | Ali Hassan | Trade Technician: **Electrical** (Cat 1), **Plumbing** (Cat 2) |
| **Technician** | `usman@university.edu` | Usman Malik | Trade Technician: **IT Support** (Cat 3), **Furniture** (Cat 4) |
| **Technician** | `bilal@university.edu` | Bilal Siddiqui | Trade Technician: **Electrical** (Cat 1), **IT Support** (Cat 3) |
| **Dispatcher** | `dispatcher@university.edu` | Admin Dispatcher | Campus Dispatcher / System Administrator |

### Pre-Seeded Categories
1. **ID 1 — Electrical:** Electrical maintenance including wiring, power outlets, and lighting.
2. **ID 2 — Plumbing:** Plumbing services including pipes, faucets, and water systems.
3. **ID 3 — IT Support:** IT and network support including computers, projectors, and internet.
4. **ID 4 — Furniture:** Furniture repair and replacement including desks, chairs, and fixtures.

### Pre-Seeded Requests
- **Request #1:** `Broken projector in Lab 3` | Category: IT Support (3) | Status: `OPEN` | Requester: Ahmad (1) | Tech: `null`
- **Request #2:** `Leaking faucet in washroom` | Category: Plumbing (2) | Status: `ASSIGNED` | Requester: Sara (2) | Tech: Ali (3)
- **Request #3:** `Flickering lights in hallway` | Category: Electrical (1) | Status: `IN_PROGRESS` | Requester: Ahmad (1) | Tech: Ali (3)

---

## 4. Architecture & Module Design

FixFlow follows a modular Clean Architecture pattern within the NestJS framework.

```
Assignments/Assignment 2/src/
├── app.module.ts                   # Root application module orchestrating submodules & middleware
├── main.ts                         # Application bootstrap, global pipes, global interceptors
├── seed.ts                         # Standalone idempotent seeding script
├── common/
│   ├── constants.ts                # Injection tokens, Role, Priority, and RequestStatus enums
│   ├── decorators/                 # @Roles() metadata decorator
│   ├── guards/                     # JwtAuthGuard, RolesGuard
│   ├── interceptors/               # ResponseInterceptor (standard envelope & requestId propagation)
│   ├── interfaces/                 # Domain entities (User, Category, Request, Feedback, History)
│   ├── middleware/                 # RequestIdMiddleware, LoggerMiddleware
│   └── pipes/                      # CustomParseIntPipe (strict positive integer ID validation)
├── storage/
│   ├── storage.module.ts           # Global module providing FIXFLOW_STORE injection token
│   ├── in-memory-storage.ts        # Primary production/development in-memory data store
│   └── fake-storage.ts             # Deterministic mock store for integration tests & verification
├── auth/                           # JWT authentication, Bcrypt password hashing, registration & login
├── users/                          # User lookup and role querying services
├── categories/                     # Facility maintenance categories CRUD
├── requests/                       # Service request state machine, transitions, assignments & feedback
└── dashboard/                      # Role-specific analytics, system counts, and technician workloads
```

### Module Responsibilities:
1. **`AppModule`:** The root module importing `StorageModule`, `AuthModule`, `UsersModule`, `CategoriesModule`, `RequestsModule`, and `DashboardModule`. It attaches `RequestIdMiddleware` and `LoggerMiddleware` across all routes.
2. **`StorageModule`:** A `@Global()` module that binds the custom symbol token `FIXFLOW_STORE` to `InMemoryStorage`. This decouples the persistence layer from domain services.
3. **`AuthModule`:** Handles user registration, credential validation via `bcryptjs`, and stateless JWT generation via `@nestjs/jwt` and `passport-jwt`.
4. **`UsersModule`:** Provides user queries, credential sanitization (omitting `passwordHash`), and technician lookups.
5. **`CategoriesModule`:** Allows dispatchers to maintain service categories and authenticated users to list active categories.
6. **`RequestsModule`:** Manages ticket creation, pagination, filtering, state transitions, technician qualification checks, workload enforcement, resolution logging, and post-closure feedback.
7. **`DashboardModule`:** Calculates tailored dashboard metrics based on the caller's JWT role:
   - *Requester:* Status breakdown of their personal tickets.
   - *Technician:* Active workload count and breakdown of assigned work orders.
   - *Dispatcher:* Campus-wide system ticket counts, breakdown per category, and live technician workload meters with average ratings.

---

## 5. Request Lifecycle & Pipeline Execution

Every incoming HTTP request traverses a deterministic pipeline before reaching business logic and returning to the client:

```mermaid
flowchart TD
    ClientReq["Incoming HTTP Request"] --> MW1["RequestIdMiddleware<br/>(Extracts / generates UUID X-Request-Id)"]
    MW1 --> MW2["LoggerMiddleware<br/>(Captures start time, path, method)"]
    MW2 --> G1{"JwtAuthGuard<br/>(Validates Bearer JWT)"}
    
    G1 -- Invalid / Missing Token --> E401["401 Unauthorized<br/>(Execution aborted)"]
    G1 -- Valid Token --> G2{"RolesGuard<br/>(Checks @Roles() against JWT role)"}
    
    G2 -- Role Mismatch --> E403["403 Forbidden<br/>(Execution aborted)"]
    G2 -- Authorized --> ICE["ResponseInterceptor (Entry)<br/>(Attaches requestId to context)"]
    
    ICE --> P1{"ValidationPipe<br/>(Whitelist & forbidNonWhitelisted)"}
    P1 -- DTO Validation Error --> E400["400 Bad Request<br/>(Execution aborted)"]
    P1 -- Valid Body --> P2{"CustomParseIntPipe<br/>(Validates positive integer :id)"}
    
    P2 -- Invalid ID (e.g. 'abc', -1) --> E400_2["400 Bad Request<br/>(Execution aborted)"]
    P2 -- Valid ID --> Ctrl["Controller Route Handler"]
    
    Ctrl --> Svc["Service Business Logic"]
    Svc --> Store["Storage Layer (FIXFLOW_STORE)"]
    Store --> Svc
    Svc --> Ctrl
    Ctrl --> ICX["ResponseInterceptor (Exit)<br/>(Wraps in { success: true, data, requestId })"]
    
    ICX --> MW2_Log["LoggerMiddleware (Finish event)<br/>(Logs Method, URL, Status, Duration)"]
    E401 --> MW2_Log
    E403 --> MW2_Log
    E400 --> MW2_Log
    E400_2 --> MW2_Log
    MW2_Log --> ClientRes["Client HTTP Response"]
```

### Detailed Lifecycle Stages:
1. **Middleware (`RequestIdMiddleware`):** Checks for incoming `X-Request-Id` header or generates a new `v4` UUID. Attaches `req.requestId` and mirrors it onto the HTTP response header `X-Request-Id`.
2. **Middleware (`LoggerMiddleware`):** Records the start time and hooks into the response `'finish'` event to emit structured logs: `[<reqId>] METHOD /url STATUS - <duration>ms`.
3. **Guards (`JwtAuthGuard` & `RolesGuard`):** `JwtAuthGuard` verifies the JWT signature and expiration. `RolesGuard` reads handler/controller metadata via `Reflector` and verifies the authenticated user's role.
4. **Interceptors (`ResponseInterceptor` - Pre-controller):** Initializes the reactive RxJS pipeline.
5. **Pipes (`ValidationPipe` & `CustomParseIntPipe`):**
   - `ValidationPipe`: Enforces DTO schemas using `class-validator` and `class-transformer`. Configured with `whitelist: true` and `forbidNonWhitelisted: true`.
   - `CustomParseIntPipe`: Strictly parses route parameter IDs, rejecting non-digits, decimals, negatives, or zeroes.
6. **Controller Handler:** Extracts DTOs and user context from the request, delegating to the appropriate service.
7. **Service:** Executes domain invariants (workload limits, category compatibility, state machine validations) and interacts with `FIXFLOW_STORE`.
8. **Interceptors (`ResponseInterceptor` - Post-controller):** Intercepts successful return values and wraps them in the uniform envelope:
   ```json
   {
     "success": true,
     "data": <service_result>,
     "requestId": "4c04285d-85f8-4e89-9a25-e51cce677f4e"
   }
   ```

### Specific Error Flow Breakdowns:

#### Authentication Failure (401 Unauthorized):
- `RequestIdMiddleware` runs (assigns `requestId`).
- `LoggerMiddleware` initializes.
- `JwtAuthGuard` runs. The `Authorization` header is missing, malformed, or the JWT is invalid/expired.
- `JwtAuthGuard` immediately throws an `UnauthorizedException`.
- **`ResponseInterceptor`, `Pipes`, `Controller`, and `Service` are completely bypassed.**
- Express serializes the 401 error response.
- `LoggerMiddleware` logs the 401 status and elapsed duration.

#### Validation Failure (400 Bad Request):
- `RequestIdMiddleware` and `LoggerMiddleware` execute.
- `JwtAuthGuard` and `RolesGuard` validate successfully.
- `ResponseInterceptor` initializes the handler pipeline.
- `ValidationPipe` (or `CustomParseIntPipe`) runs. If the client supplies an unrecognized field (e.g., `role` in registration), invalid enum values, a description shorter than 20 characters, or an invalid ID like `/api/requests/abc`, the pipe throws a `BadRequestException`.
- **`Controller` and `Service` execution is aborted.**
- Express serializes the 400 error response.
- `LoggerMiddleware` logs the 400 status.

---

## 6. Custom Injection Token (`FIXFLOW_STORE`) & Dependency Inversion

FixFlow strictly adheres to the **Dependency Inversion Principle (DIP)**: High-level business modules (`AuthService`, `RequestsService`, `CategoriesService`, etc.) do not depend on low-level data storage details (`InMemoryStorage`). Both depend on the abstraction interface `IFixFlowStore`.

### 6.1 The Injection Token
In TypeScript, interfaces are erased at runtime. To inject interface-based contracts in NestJS, a unique Symbol token is defined in `common/constants.ts`:

```typescript
export const FIXFLOW_STORE = Symbol('FIXFLOW_STORE');
```

### 6.2 The Storage Contract (`IFixFlowStore`)
Defined in `common/interfaces/storage.interface.ts`, this interface defines all required entity operations:

```typescript
export interface IFixFlowStore {
  // Users
  findUserById(id: number): User | undefined;
  findUserByEmail(email: string): User | undefined;
  createUser(data: Omit<User, 'id' | 'createdAt'>): User;
  getUsers(): User[];

  // Categories
  findCategoryById(id: number): Category | undefined;
  findCategoryByName(name: string): Category | undefined;
  createCategory(data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Category;
  updateCategory(id: number, updates: Partial<Pick<Category, 'name' | 'description' | 'active'>>): Category | undefined;
  getCategories(): Category[];

  // Requests
  findRequestById(id: number): ServiceRequest | undefined;
  createRequest(data: Omit<ServiceRequest, 'id' | 'createdAt' | 'updatedAt'>): ServiceRequest;
  updateRequest(id: number, updates: Partial<ServiceRequest>): ServiceRequest | undefined;
  getRequests(): ServiceRequest[];

  // Status History & Feedback
  createStatusHistory(entry: Omit<StatusHistory, 'id'>): StatusHistory;
  getStatusHistoryByRequestId(requestId: number): StatusHistory[];
  createFeedback(data: Omit<Feedback, 'id' | 'createdAt'>): Feedback;
  findFeedbackByRequestId(requestId: number): Feedback | undefined;
  getFeedbacks(): Feedback[];

  // Reset
  reset(): void;
}
```

### 6.3 Module Configuration
`StorageModule` exports the provider configured with the default `InMemoryStorage` implementation:

```typescript
@Global()
@Module({
  providers: [
    {
      provide: FIXFLOW_STORE,
      useClass: InMemoryStorage,
    },
  ],
  exports: [FIXFLOW_STORE],
})
export class StorageModule {}
```

### 6.4 Service Consumption
Services inject the store via `@Inject(FIXFLOW_STORE)`:

```typescript
@Injectable()
export class RequestsService {
  constructor(
    @Inject(FIXFLOW_STORE)
    private readonly store: IFixFlowStore,
  ) {}
}
```

### 6.5 Swappability & Testing Demonstration
This design allows replacing `InMemoryStorage` with `FakeStorage`, a PostgreSQL implementation, or a MongoDB adapter without altering a single line of business logic.

The test suite in `test/storage-swap.spec.ts` verifies this by overriding the provider at runtime:

```typescript
const testingModule = await Test.createTestingModule({
  imports: [StorageModule],
  providers: [ConsumerService],
})
  .overrideProvider(FIXFLOW_STORE)
  .useClass(FakeStorage)
  .compile();

const store = testingModule.get<IFixFlowStore>(FIXFLOW_STORE);
// Verified: store is an instance of FakeStorage, not InMemoryStorage!
```

---

## 7. Concurrency Strategy & State Integrity

FixFlow manages concurrency and operational integrity through Node.js architectural characteristics and synchronous domain invariants:

1. **Single-Threaded Event Loop:** Node.js executes JavaScript on a single thread utilizing an event loop. Synchronous code blocks run to completion without thread preemption or context switching.
2. **Synchronous Check-and-Update Invariants:** In `RequestsService` and `CategoriesService`, validation checks (such as verifying a technician's active job count or testing if an email/category already exists) and the subsequent storage updates execute synchronously within the same tick of the event loop.
3. **No Interleaving Race Conditions:** Because checking constraints and writing mutations are purely synchronous memory operations, race conditions where two concurrent requests see a technician with 2 jobs and both assign a 3rd job simultaneously cannot occur within a single Node.js process.
4. **Data Store Reset:** Because data resides in memory, running `npm run seed` or restarting the server cleanly purges all collections and restores the initial seed baseline.

---

## 8. Request Lifecycle State Machine & Business Rules

```
       ┌──────────────────────┐
       │         OPEN         │◄──────────────┐
       └──────────┬───────────┘               │
          │       │                           │ Reopen
   Cancel │       │ Assign                    │ (Requester only,
(Requester│       │ (Dispatcher only,         │  active requests < 5)
   only)  ▼       ▼  matching category)       │
 ┌───────────┐ ┌──────────────┐               │
 │ CANCELLED │ │   ASSIGNED   │               │
 └───────────┘ └──────┬───────┘               │
                      │                       │
                Start │ (Assigned tech only)  │
                      ▼                       │
               ┌──────────────┐               │
               │ IN_PROGRESS  │               │
               └──────┬───────┘               │
                      │                       │
              Resolve │ (Assigned tech only,  │
                      │  resolution note)     │
                      ▼                       │
               ┌──────────────┐               │
               │   RESOLVED   ├───────────────┘
               └──────┬───────┘
                      │
                Close │ (Requester only)
                      ▼
               ┌──────────────┐
               │    CLOSED    │────► Submit Feedback (Rating 1-5, once)
               └──────────────┘
```

### Core Business Rules:
- **Requester Active Request Limit:** A requester may have at most **5 active requests** (any requests not in `CLOSED` or `CANCELLED` status). Exceeding this returns `409 Conflict`.
- **Technician Category Qualification:** A dispatcher may only assign a request to a technician whose `supportedCategoryIds` includes the request's `categoryId`. Mismatches return `400 Bad Request`.
- **Technician Workload Limit:** A technician may have at most **3 active jobs** (`ASSIGNED` or `IN_PROGRESS`). Attempting to assign a 4th returns `409 Conflict`.
- **Ticket Editing Restrictions:** Requesters may only edit their own requests while in `OPEN` status. Attempting to edit an assigned or in-progress request returns `409 Conflict`.
- **Strict Role Isolation:**
  - Requesters can only view their own requests (`403 Forbidden` if attempting to view another user's request).
  - Technicians can only view requests assigned to them (`403 Forbidden` for other requests).
  - Dispatchers have global visibility.
- **Feedback Preconditions:** Feedback can only be submitted by the requester once the request has reached `CLOSED` status. Duplicate feedback returns `409 Conflict`.

---

## 9. Complete API Endpoint Documentation

All endpoints return JSON responses enclosed in the uniform envelope:
```json
{
  "success": true,
  "data": <payload>,
  "requestId": "uuid"
}
```

---

### 9.1 Authentication (`/api/auth`)

#### 1. Register User
- **Method / Route:** `POST /api/auth/register`
- **Access:** Public
- **Description:** Registers a new user account with the default role of `REQUESTER`. Passing `role` in the request body is rejected with `400 Bad Request`.
- **Request Body:**
  ```json
  {
    "fullName": "Zainab Bibi",
    "email": "zainab@university.edu",
    "password": "Password1"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "data": {
      "id": 7,
      "fullName": "Zainab Bibi",
      "email": "zainab@university.edu",
      "role": "REQUESTER",
      "createdAt": "2026-11-19T14:35:00.000Z"
    },
    "requestId": "2f6e52dc-f703-455b-bf48-356a5c13e527"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Validation failure (short password, invalid email format, missing fields, or unrecognized property like `role`).
  - `409 Conflict`: User with this email already exists.

---

#### 2. User Login
- **Method / Route:** `POST /api/auth/login`
- **Access:** Public
- **Description:** Validates credentials and returns a signed JWT access token along with sanitized user profile information.
- **Request Body:**
  ```json
  {
    "email": "ahmad@university.edu",
    "password": "Password1"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "fullName": "Ahmad Khan",
        "email": "ahmad@university.edu",
        "role": "REQUESTER",
        "createdAt": "2026-11-19T14:00:00.000Z"
      }
    },
    "requestId": "7e3b5e1b-3f2d-4d22-b9e7-4f6bb9921e1a"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Missing email or password.
  - `401 Unauthorized`: Invalid credentials (email not found or incorrect password).

---

### 9.2 Categories (`/api/categories`)

#### 3. List Active Categories
- **Method / Route:** `GET /api/categories`
- **Access:** Authenticated (`JwtAuthGuard`)
- **Headers:** `Authorization: Bearer <token>`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": 1,
        "name": "Electrical",
        "description": "Electrical maintenance including wiring, power outlets, and lighting",
        "active": true,
        "createdAt": "2026-11-19T14:00:00.000Z",
        "updatedAt": "2026-11-19T14:00:00.000Z"
      },
      {
        "id": 2,
        "name": "Plumbing",
        "description": "Plumbing services including pipes, faucets, and water systems",
        "active": true,
        "createdAt": "2026-11-19T14:00:00.000Z",
        "updatedAt": "2026-11-19T14:00:00.000Z"
      }
    ],
    "requestId": "1e8bfb77-cf62-4211-9a73-ea08139e6a32"
  }
  ```

---

#### 4. Create Category
- **Method / Route:** `POST /api/categories`
- **Access:** `DISPATCHER` only
- **Headers:** `Authorization: Bearer <dispatcher_token>`
- **Request Body:**
  ```json
  {
    "name": "HVAC",
    "description": "Heating, ventilation, and air conditioning equipment and duct maintenance"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "data": {
      "id": 5,
      "name": "HVAC",
      "description": "Heating, ventilation, and air conditioning equipment and duct maintenance",
      "active": true,
      "createdAt": "2026-11-19T14:40:00.000Z",
      "updatedAt": "2026-11-19T14:40:00.000Z"
    },
    "requestId": "4c9e472a-1123-4212-bf9e-87a2d82910fa"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Validation failure (name < 3 chars, description < 10 chars).
  - `403 Forbidden`: Caller is not a DISPATCHER.
  - `409 Conflict`: Category with this name already exists.

---

#### 5. Update / Deactivate Category
- **Method / Route:** `PATCH /api/categories/:id`
- **Access:** `DISPATCHER` only
- **Headers:** `Authorization: Bearer <dispatcher_token>`
- **Request Body (Deactivation):**
  ```json
  {
    "active": false
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 4,
      "name": "Furniture",
      "description": "Furniture repair and replacement including desks, chairs, and fixtures",
      "active": false,
      "createdAt": "2026-11-19T14:00:00.000Z",
      "updatedAt": "2026-11-19T14:42:00.000Z"
    },
    "requestId": "3a07b198-2512-4eb2-a9b3-199f57d6ea22"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Invalid parameter ID or empty payload.
  - `403 Forbidden`: Caller is not a DISPATCHER.
  - `404 Not Found`: Category ID does not exist.
  - `409 Conflict`: Attempting to rename to an existing category name.

---

### 9.3 Service Requests (`/api/requests`)

#### 6. Create Service Request
- **Method / Route:** `POST /api/requests`
- **Access:** `REQUESTER` only
- **Headers:** `Authorization: Bearer <requester_token>`
- **Request Body:**
  ```json
  {
    "title": "Air conditioning leaking in Room 302",
    "description": "Water is dripping continuously from the split AC unit onto student desks.",
    "categoryId": 1,
    "building": "CS Building",
    "room": "Room 302",
    "priority": "HIGH"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "data": {
      "id": 4,
      "title": "Air conditioning leaking in Room 302",
      "description": "Water is dripping continuously from the split AC unit onto student desks.",
      "categoryId": 1,
      "building": "CS Building",
      "room": "Room 302",
      "priority": "HIGH",
      "status": "OPEN",
      "requesterId": 1,
      "assignedTechnicianId": null,
      "resolutionNote": null,
      "createdAt": "2026-11-19T14:45:00.000Z",
      "updatedAt": "2026-11-19T14:45:00.000Z"
    },
    "requestId": "94eef714-3d02-4fc9-b681-30dbfa88ff91"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Invalid category ID, category inactive, or validation failure (title < 5 chars, description < 20 chars, invalid priority).
  - `403 Forbidden`: Caller is not a REQUESTER.
  - `409 Conflict`: Requester already has 5 active requests.

---

#### 7. List Requests with Filters and Pagination
- **Method / Route:** `GET /api/requests`
- **Access:** Authenticated (Role-scoped: Requester views own, Tech views assigned, Dispatcher views all)
- **Headers:** `Authorization: Bearer <token>`
- **Query Parameters:**
  - `search` *(optional)*: Substring match on `title`
  - `categoryId` *(optional)*: Filter by Category ID
  - `status` *(optional)*: Filter by `RequestStatus` enum
  - `priority` *(optional)*: Filter by `Priority` enum
  - `page` *(optional)*: Page number (min: 1, default: 1)
  - `limit` *(optional)*: Items per page (min: 1, max: 50, default: 10)
- **Example Request:** `GET /api/requests?status=OPEN&priority=HIGH&page=1&limit=10`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "items": [
        {
          "id": 1,
          "title": "Broken projector in Lab 3",
          "description": "The projector in Computer Lab 3 is not displaying any image. It was working fine yesterday.",
          "categoryId": 3,
          "building": "CS Building",
          "room": "Lab 3",
          "priority": "HIGH",
          "status": "OPEN",
          "requesterId": 1,
          "assignedTechnicianId": null,
          "resolutionNote": null,
          "createdAt": "2026-11-19T11:00:00.000Z",
          "updatedAt": "2026-11-19T11:00:00.000Z"
        }
      ],
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1
    },
    "requestId": "5e1329bf-df48-4cb2-8321-bf99c670a4a9"
  }
  ```

---

#### 8. Get Request Details
- **Method / Route:** `GET /api/requests/:id`
- **Access:** Authenticated (Owner, Assigned Technician, or Dispatcher)
- **Headers:** `Authorization: Bearer <token>`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 2,
      "title": "Leaking faucet in washroom",
      "description": "There is a constant drip from the faucet in the second floor washroom.",
      "categoryId": 2,
      "building": "Admin Block",
      "room": "Washroom 2F",
      "priority": "MEDIUM",
      "status": "ASSIGNED",
      "requesterId": 2,
      "assignedTechnicianId": 3,
      "resolutionNote": null,
      "createdAt": "2026-11-19T12:00:00.000Z",
      "updatedAt": "2026-11-19T13:00:00.000Z",
      "assignedTechnician": {
        "id": 3,
        "fullName": "Ali Hassan",
        "email": "ali@university.edu"
      },
      "history": [
        {
          "id": 2,
          "requestId": 2,
          "oldStatus": null,
          "newStatus": "OPEN",
          "actorId": 2,
          "note": "Request created",
          "timestamp": "2026-11-19T12:00:00.000Z"
        },
        {
          "id": 3,
          "requestId": 2,
          "oldStatus": "OPEN",
          "newStatus": "ASSIGNED",
          "actorId": 6,
          "note": "Assigned to technician 3",
          "timestamp": "2026-11-19T13:00:00.000Z"
        }
      ],
      "statusHistory": [ ... ]
    },
    "requestId": "81f7baec-89b1-4f11-829e-bb91ae4e3f33"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Invalid parameter ID format.
  - `403 Forbidden`: Requester trying to view another's request, or technician trying to view an unassigned request.
  - `404 Not Found`: Request ID not found.

---

#### 9. Edit OPEN Request
- **Method / Route:** `PATCH /api/requests/:id`
- **Access:** `REQUESTER` (Owner only)
- **Headers:** `Authorization: Bearer <requester_token>`
- **Request Body:**
  ```json
  {
    "title": "Broken projector and loose HDMI socket in Lab 3",
    "description": "The projector in Lab 3 is completely unresponsive and the wall socket is physically loose."
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "title": "Broken projector and loose HDMI socket in Lab 3",
      "description": "The projector in Lab 3 is completely unresponsive and the wall socket is physically loose.",
      "categoryId": 3,
      "building": "CS Building",
      "room": "Lab 3",
      "priority": "HIGH",
      "status": "OPEN",
      "requesterId": 1,
      "assignedTechnicianId": null,
      "resolutionNote": null,
      "createdAt": "2026-11-19T11:00:00.000Z",
      "updatedAt": "2026-11-19T14:50:00.000Z"
    },
    "requestId": "70cb65f5-b380-4592-b4c4-72a3eef9384c"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Empty update payload or invalid fields.
  - `403 Forbidden`: Caller is not the request creator.
  - `404 Not Found`: Request not found.
  - `409 Conflict`: Request status is not `OPEN`.

---

#### 10. Cancel OPEN Request
- **Method / Route:** `POST /api/requests/:id/cancel`
- **Access:** `REQUESTER` (Owner only)
- **Headers:** `Authorization: Bearer <requester_token>`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "title": "Broken projector in Lab 3",
      "status": "CANCELLED",
      ...
    },
    "requestId": "d821fb7a-97a2-4a0b-83ee-bf393be66512"
  }
  ```
- **Error Codes:**
  - `403 Forbidden`: Caller is not the owner.
  - `409 Conflict`: Request is not in `OPEN` status.

---

#### 11. Assign Request to Technician
- **Method / Route:** `POST /api/requests/:id/assign`
- **Access:** `DISPATCHER` only
- **Headers:** `Authorization: Bearer <dispatcher_token>`
- **Request Body:**
  ```json
  {
    "technicianId": 4
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "title": "Broken projector in Lab 3",
      "status": "ASSIGNED",
      "assignedTechnicianId": 4,
      ...
    },
    "requestId": "ea1bf3a5-b593-4e4b-9e23-7fa51296bf11"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Technician does not support this request's category, or target user is not a technician.
  - `403 Forbidden`: Caller is not a DISPATCHER.
  - `404 Not Found`: Request or technician does not exist.
  - `409 Conflict`: Request is not `OPEN`, or technician is already at maximum capacity (3 active jobs).

---

#### 12. Start Work on Request
- **Method / Route:** `POST /api/requests/:id/start`
- **Access:** `TECHNICIAN` (Assigned technician only)
- **Headers:** `Authorization: Bearer <technician_token>`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 2,
      "status": "IN_PROGRESS",
      ...
    },
    "requestId": "4691e57c-293e-4b71-bd23-668d4a9ef1c2"
  }
  ```
- **Error Codes:**
  - `403 Forbidden`: Caller is not the assigned technician.
  - `409 Conflict`: Request status is not `ASSIGNED`.

---

#### 13. Resolve Request with Note
- **Method / Route:** `POST /api/requests/:id/resolve`
- **Access:** `TECHNICIAN` (Assigned technician only)
- **Headers:** `Authorization: Bearer <technician_token>`
- **Request Body:**
  ```json
  {
    "resolutionNote": "Replaced the damaged rubber washer and tightened the internal valve seat. Pressure tested with zero leaks."
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 2,
      "status": "RESOLVED",
      "resolutionNote": "Replaced the damaged rubber washer and tightened the internal valve seat. Pressure tested with zero leaks.",
      ...
    },
    "requestId": "50c00dbf-ebaa-4299-80ee-6bf82260efb7"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Note shorter than 20 characters.
  - `403 Forbidden`: Caller is not the assigned technician.
  - `409 Conflict`: Request status is not `IN_PROGRESS`.

---

#### 14. Close Request
- **Method / Route:** `POST /api/requests/:id/close`
- **Access:** `REQUESTER` (Owner only)
- **Headers:** `Authorization: Bearer <requester_token>`
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 3,
      "status": "CLOSED",
      ...
    },
    "requestId": "bc433f81-5a21-4d3e-9081-30dbfa88ff91"
  }
  ```
- **Error Codes:**
  - `403 Forbidden`: Caller is not the owner.
  - `409 Conflict`: Request status is not `RESOLVED`.

---

#### 15. Reopen Request
- **Method / Route:** `POST /api/requests/:id/reopen`
- **Access:** `REQUESTER` (Owner only)
- **Headers:** `Authorization: Bearer <requester_token>`
- **Request Body:**
  ```json
  {
    "reason": "The corridor lights started flickering again after 3 hours of operation."
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": 3,
      "status": "OPEN",
      "assignedTechnicianId": null,
      "resolutionNote": null,
      ...
    },
    "requestId": "f83a54b3-d421-4f11-92be-9921e1a88b12"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Reason shorter than 10 characters.
  - `403 Forbidden`: Caller is not the owner.
  - `409 Conflict`: Request status is not `RESOLVED`, or requester already has 5 active requests.

---

#### 16. Submit Feedback
- **Method / Route:** `POST /api/requests/:id/feedback`
- **Access:** `REQUESTER` (Owner only)
- **Headers:** `Authorization: Bearer <requester_token>`
- **Request Body:**
  ```json
  {
    "rating": 5,
    "comment": "Prompt service, clean work area, and technician was very polite."
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "data": {
      "id": 1,
      "requestId": 3,
      "requesterId": 1,
      "technicianId": 3,
      "rating": 5,
      "comment": "Prompt service, clean work area, and technician was very polite.",
      "createdAt": "2026-11-19T15:00:00.000Z"
    },
    "requestId": "22ee78b1-3dfa-45c2-9011-89a19c70b8a1"
  }
  ```
- **Error Codes:**
  - `400 Bad Request`: Rating not between 1 and 5.
  - `403 Forbidden`: Caller is not the request owner.
  - `409 Conflict`: Request is not `CLOSED`, or feedback has already been submitted for this request.

---

### 9.4 Dashboard (`/api/dashboard`)

#### 17. Get Role-Specific Dashboard
- **Method / Route:** `GET /api/dashboard`
- **Access:** Authenticated (`JwtAuthGuard`)
- **Headers:** `Authorization: Bearer <token>`
- **Behavior:** The dashboard adapts automatically to the authenticated role.

**Requester Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "role": "REQUESTER",
    "requestCounts": {
      "OPEN": 1,
      "ASSIGNED": 0,
      "IN_PROGRESS": 1,
      "RESOLVED": 0,
      "CLOSED": 0,
      "CANCELLED": 0
    }
  },
  "requestId": "09cf712e-1311-47fa-891c-1a89bb12e7f3"
}
```

**Technician Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "role": "TECHNICIAN",
    "assignedJobCounts": {
      "ASSIGNED": 1,
      "IN_PROGRESS": 1,
      "RESOLVED": 0,
      "CLOSED": 0
    },
    "currentWorkload": 2
  },
  "requestId": "81f124c1-325b-4321-b0e1-45a8df991e2b"
}
```

**Dispatcher Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "role": "DISPATCHER",
    "systemCounts": {
      "OPEN": 1,
      "ASSIGNED": 1,
      "IN_PROGRESS": 1,
      "RESOLVED": 0,
      "CLOSED": 0,
      "CANCELLED": 0
    },
    "categoryCounts": {
      "Electrical": 1,
      "Plumbing": 1,
      "IT Support": 1,
      "Furniture": 0
    },
    "technicianWorkloads": [
      {
        "technicianId": 3,
        "fullName": "Ali Hassan",
        "activeJobs": 2,
        "feedbackCount": 1,
        "averageRating": 5.0
      },
      {
        "technicianId": 4,
        "fullName": "Usman Malik",
        "activeJobs": 0,
        "feedbackCount": 0,
        "averageRating": null
      },
      {
        "technicianId": 5,
        "fullName": "Bilal Siddiqui",
        "activeJobs": 0,
        "feedbackCount": 0,
        "averageRating": null
      }
    ]
  },
  "requestId": "3b2e591c-89a1-4fc3-a12b-7fa98c0012e4"
}
```

---

## 10. Postman Test Suite

FixFlow includes an exhaustive Postman Collection file located at:
```
Assignments/Assignment 2/fixflow.postman_collection.json
```

### Collection Setup:
1. Import `fixflow.postman_collection.json` into Postman (v2.1 format).
2. The collection defines pre-configured collection variables:
   - `baseUrl`: Defaults to `http://localhost:3000`
   - `requesterToken`: Populated automatically via login tests
   - `technicianToken`: Populated automatically via login tests
   - `dispatcherToken`: Populated automatically via login tests
3. Run the **Auth** folder first to seed the active tokens into collection variables.
4. Execute individual folders or the entire collection using the Postman Collection Runner.

---

## 11. Known Limitations & Production Roadmap

1. **In-Memory Volatility:**
   - *Limitation:* FixFlow currently utilizes an in-memory storage provider (`InMemoryStorage`). All tickets, user registrations, and state transitions reset upon application restart.
   - *Production Solution:* Implement an `IFixFlowStore` provider using PostgreSQL or MySQL with TypeORM, Prisma, or Kysely.
2. **Horizontal Scaling & Clustered Nodes:**
   - *Limitation:* In-memory storage cannot synchronize state across multiple Node.js worker threads or load-balanced cluster instances.
   - *Production Solution:* Offload state to a centralized database and distribute background jobs using Redis and BullMQ.
3. **Stateless JWT Revocation:**
   - *Limitation:* JWT access tokens remain valid until their expiration timestamp (`JWT_EXPIRY`) even if a user role is revoked.
   - *Production Solution:* Introduce a Redis-backed token denylist or implement short-lived access tokens paired with rotating refresh tokens.
4. **Real-Time Client Updates:**
   - *Limitation:* Technicians and dispatchers must poll the REST API to discover newly assigned requests or status changes.
   - *Production Solution:* Implement NestJS WebSockets (`@nestjs/websockets` / Socket.IO) or Server-Sent Events (SSE) to broadcast live dispatch notifications.
5. **Media & Image Attachments:**
   - *Limitation:* Maintenance requests are limited to textual descriptions and metadata without support for photos of equipment damage.
   - *Production Solution:* Integrate AWS S3 or Google Cloud Storage with presigned upload URLs.
