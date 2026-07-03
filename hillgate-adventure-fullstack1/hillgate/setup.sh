#!/usr/bin/env bash
# =============================================================
#  Hill Gate Adventure — One-command setup script
#  Usage:  bash setup.sh
# =============================================================
set -euo pipefail

BOLD='\033[1m'; GREEN='\033[0;32m'; AMBER='\033[0;33m'; RED='\033[0;31m'; RESET='\033[0m'

header() { echo -e "\n${BOLD}${AMBER}▶ $1${RESET}"; }
ok()     { echo -e "  ${GREEN}✓${RESET} $1"; }
err()    { echo -e "  ${RED}✗${RESET} $1"; exit 1; }

echo -e "${BOLD}"
echo "  ╔══════════════════════════════════════╗"
echo "  ║   HILL GATE ADVENTURE — SETUP        ║"
echo "  ║   Adventure Energy + Memories        ║"
echo "  ╚══════════════════════════════════════╝"
echo -e "${RESET}"

# ── 1. Check prerequisites ────────────────────────────────
header "Checking prerequisites"
command -v node   >/dev/null 2>&1 && ok "Node.js $(node -v)" || err "Node.js not found. Install from https://nodejs.org"
command -v npm    >/dev/null 2>&1 && ok "npm $(npm -v)"      || err "npm not found"
command -v docker >/dev/null 2>&1 && ok "Docker found"       || echo -e "  ${AMBER}⚠${RESET}  Docker not found (optional for local dev)"
command -v psql   >/dev/null 2>&1 && ok "psql found"         || echo -e "  ${AMBER}⚠${RESET}  psql not found (needed for direct DB access)"

# ── 2. Environment file ───────────────────────────────────
header "Setting up environment"
if [ ! -f .env ]; then
  cp .env.example .env
  ok "Created .env from .env.example"
  echo -e "  ${AMBER}⚠${RESET}  Edit .env with your credentials before continuing"
  echo -e "  ${AMBER}⚠${RESET}  At minimum set: DB_PASSWORD, JWT_SECRET, JWT_REFRESH_SECRET"
  read -p "  Press Enter once .env is configured…" -r
else
  ok ".env already exists"
fi

# ── 3. Install backend deps ───────────────────────────────
header "Installing backend dependencies"
cd backend && npm install && cd ..
ok "Backend dependencies installed"

# ── 4. Install frontend deps ──────────────────────────────
header "Installing frontend dependencies"
cd frontend && npm install && cd ..
ok "Frontend dependencies installed"

# ── 5. Database setup ─────────────────────────────────────
header "Database setup"
if command -v docker >/dev/null 2>&1; then
  echo "  Starting PostgreSQL + Redis via Docker Compose…"
  docker compose up -d postgres redis
  echo "  Waiting for PostgreSQL to be ready…"
  sleep 5
  ok "Services started"
else
  echo -e "  ${AMBER}⚠${RESET}  Skipping Docker — ensure PostgreSQL is running manually"
fi

# Load DATABASE_URL from .env
export $(grep -v '^#' .env | grep 'DATABASE_URL' | xargs) 2>/dev/null || true

if [ -z "${DATABASE_URL:-}" ]; then
  echo -e "  ${AMBER}⚠${RESET}  DATABASE_URL not set in .env — skipping migration"
else
  echo "  Running database migrations…"
  psql "$DATABASE_URL" -f database/migrations/001_schema.sql \
    && ok "Schema migrated" \
    || echo -e "  ${AMBER}⚠${RESET}  Migration may have already run (OK if schema exists)"

  echo "  Running seed data…"
  cd backend && npm run db:seed && cd ..
  ok "Database seeded"
fi

# ── 6. Done ───────────────────────────────────────────────
echo ""
echo -e "${BOLD}${GREEN}╔══════════════════════════════════════════════╗${RESET}"
echo -e "${BOLD}${GREEN}║  Setup complete! Start the project:           ║${RESET}"
echo -e "${BOLD}${GREEN}╚══════════════════════════════════════════════╝${RESET}"
echo ""
echo "  Full stack (Docker):   docker compose up -d"
echo "  Backend only:          cd backend && npm run dev"
echo "  Frontend only:         cd frontend && npm run dev"
echo ""
echo "  Frontend:    http://localhost:3000"
echo "  API:         http://localhost:4000"
echo "  Health:      http://localhost:4000/health"
echo ""
echo -e "  Demo accounts:"
echo -e "    ${AMBER}Admin:${RESET}    admin@hga.co.za   / admin123"
echo -e "    ${AMBER}Customer:${RESET} user@hga.co.za    / user123"
echo ""
