#!/bin/sh
set -eu

echo "Running database migrations..."
./node_modules/.bin/typeorm migration:run -d dist/database/data-source.js

echo "Running idempotent database seed..."
node dist/database/seed.js

echo "Starting NestJS backend..."
exec node dist/main.js
