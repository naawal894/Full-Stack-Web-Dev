# FixFlow — Assignment 3 (PostgreSQL & TypeORM Backend)

**Student Information:**
- **Student Name:** Nawal Fateh
- **Roll Number:** 242211
- **Course:** Full Stack Web Development (CS-301) — Fall 2026

## Overview

Assignment 3 integrates **PostgreSQL** (running in Docker) with **TypeORM** into the FixFlow NestJS API from Assignment 2 while keeping business rules behind the `FIXFLOW_STORE` (`IFixFlowStore`) abstraction.

## Database & ORM Highlights

- **PostgreSQL in Docker:** Runs against the `HamiDB` PostgreSQL container (`fixflow_a3` database).
- **TypeORM Entities (`src/**/entities/*.entity.ts`):**
  - `categories` (`CategoryEntity`)
  - `users` (`UserEntity`) + `technician_categories` many-to-many join table
  - `service_requests` (`ServiceRequestEntity`)
  - `status_history` (`StatusHistoryEntity`)
  - `feedbacks` (`FeedbackEntity`)
- **Migrations (`src/database/migrations/`):**
  - `1733400000000-InitialSchema.ts`: Creates all tables, enums, foreign keys, and indexes using TypeORM's Schema Builder API.
  - `1733400100000-CreateResetProcedure.ts`: Creates the `reset_fixflow_data()` PostgreSQL stored procedure for clean table/sequence resets.
- **ORM-Only Persistence & Concurrency (`src/storage/typeorm-storage.ts`):**
  - All CRUD, filtering, pagination, and counting use TypeORM `Repository`, `EntityManager`, and `QueryBuilder` methods.
  - Multi-step state transitions and capacity checks run inside `dataSource.transaction(...)` with `pessimistic_write` row locks to prevent race conditions.
  - `reset()` invokes the `reset_fixflow_data()` stored procedure.

## Setup & Commands

```bash
cd "Assignments/Assignment 3"
npm install
cp .env.example .env
```

Ensure PostgreSQL is running in Docker (`HamiDB` on port `5432`) with database `fixflow_a3`, then run:

```bash
# 1. Run TypeORM migrations
npm run migration:run

# 2. Seed initial data (4 categories, 6 users, 3 requests + history)
npm run seed

# 3. Verify database connection & counts
npm run db:check

# 4. Build & start server
npm run build
npm run start:dev
```

## Verification Tests

```bash
# Storage DI token swap demonstration (TypeOrmStorage <-> FakeStorage)
npm run test:swap

# Full end-to-end acceptance scenarios (all 11 scenarios + concurrency test)
npm run test:e2e
```
