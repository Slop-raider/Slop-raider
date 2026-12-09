#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

export HOST="${HOST:-127.0.0.1}"
export PORT="${PORT:-8092}"
export SLOP_PLATFORM_URL="${SLOP_PLATFORM_URL:-http://127.0.0.1:8091}"
export SLOP_INTERNAL_TOKEN_FILE="${SLOP_INTERNAL_TOKEN_FILE:-/etc/slop-game/internal.token}"

exec node server/index.js
