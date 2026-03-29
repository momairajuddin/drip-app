#!/bin/bash
set -e
pnpm install --frozen-lockfile
pnpm --filter db push
cd lib/db && pnpm exec tsc -p tsconfig.json 2>/dev/null || true
cd "$OLDPWD"
cd lib/api-client-react && pnpm exec tsc -p tsconfig.json 2>/dev/null || true
