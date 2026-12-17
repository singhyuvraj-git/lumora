#!/bin/sh
set -e

echo "[Lumora] Running Prisma database migrations..."
./node_modules/.bin/prisma migrate deploy

echo "[Lumora] Starting Next.js standalone server on port ${PORT:-3000}..."
exec node server.js
