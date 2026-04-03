#!/bin/bash
# ─────────────────────────────────────────────────────
# run-e2e.sh — One-command E2E test runner for local dev
# ─────────────────────────────────────────────────────
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}╔══════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║       CRM E2E Test Runner                ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════╝${NC}"

# Detect Docker Compose command
if docker compose version >/dev/null 2>&1; then
    DOCKER_COMPOSE="docker compose"
elif docker-compose version >/dev/null 2>&1; then
    DOCKER_COMPOSE="docker-compose"
else
    echo -e "${RED}Error: Neither 'docker compose' nor 'docker-compose' found.${NC}"
    exit 1
fi

# ── Step 1: Start test infrastructure ──
echo -e "\n${YELLOW}[1/4] Starting test database & Redis...${NC}"
$DOCKER_COMPOSE -f docker-compose.test.yml up -d
# Wait for DB to be ready manually since old docker-compose might not have --wait
echo -e "${YELLOW}Waiting for database health check...${NC}"
sleep 10

# ── Step 2: Run migrations on test DB ──
echo -e "\n${YELLOW}[2/4] Running database migrations...${NC}"
cd backend
export DATABASE_URL="postgresql://test:test@localhost:5434/crm_test?schema=public"
npx prisma migrate deploy 2>/dev/null || npx prisma db push --accept-data-loss
cd ..

# ── Step 3: Run backend E2E tests ──
echo -e "\n${YELLOW}[3/4] Running backend E2E tests...${NC}"
cd backend
yarn test:e2e --forceExit --detectOpenHandles --verbose
BACKEND_EXIT=$?
cd ..

# ── Step 4: Run frontend Playwright tests (optional) ──
FRONTEND_EXIT=0
PW_BACKEND_PID=""

cleanup_pw_backend() {
    if [ -n "${PW_BACKEND_PID:-}" ]; then
        kill "$PW_BACKEND_PID" 2>/dev/null || true
        wait "$PW_BACKEND_PID" 2>/dev/null || true
        PW_BACKEND_PID=""
    fi
}

# Yerel geliştirmede :8001 sık dolu olur; curl eski sürece takılıp yanlış “sağlıklı” sanılmasın diye ayrı port.
port_in_use() {
    local p=$1
    if command -v ss >/dev/null 2>&1; then
        ss -tln 2>/dev/null | grep -qE ":${p}[[:space:]]" && return 0
    fi
    if command -v lsof >/dev/null 2>&1; then
        lsof -i ":${p}" -sTCP:LISTEN >/dev/null 2>&1 && return 0
    fi
    return 1
}

pick_playwright_backend_port() {
    local base="${PLAYWRIGHT_BACKEND_PORT:-18001}"
    local p
    for p in $(seq "$base" $((base + 19))); do
        if ! port_in_use "$p"; then
            echo "$p"
            return 0
        fi
    done
    echo ""
    return 1
}

pick_playwright_frontend_port() {
    local base="${PLAYWRIGHT_WEB_PORT:-3107}"
    local p
    for p in $(seq "$base" $((base + 15))); do
        if ! port_in_use "$p"; then
            echo "$p"
            return 0
        fi
    done
    echo ""
    return 1
}

if [ "$1" = "--full" ] || [ "$1" = "-f" ]; then
    echo -e "\n${YELLOW}[4/4] Running frontend Playwright tests...${NC}"

    # Check if Playwright is installed
    if [ ! -d "frontend/node_modules/@playwright/test" ]; then
        echo -e "${YELLOW}Installing Playwright (yarn + chromium)...${NC}"
        (cd frontend && yarn install && npx playwright install chromium) || exit 1
    fi

    PW_BACKEND_PORT="$(pick_playwright_backend_port)"
    PW_FRONTEND_PORT="$(pick_playwright_frontend_port)"
    if [ -z "$PW_BACKEND_PORT" ]; then
        echo -e "${RED}Playwright için boş backend TCP portu yok (18001–18020 aralığı dolu).${NC}"
        FRONTEND_EXIT=1
    elif [ -z "$PW_FRONTEND_PORT" ]; then
        echo -e "${RED}Playwright için boş frontend portu yok (3107–3122 aralığı dolu).${NC}"
        FRONTEND_EXIT=1
    else
        echo -e "${YELLOW}Building & starting Nest on :${PW_BACKEND_PORT} (NODE_ENV=test, E2E_THROTTLE_OFF=1)...${NC}"
        cd backend
        export DATABASE_URL="postgresql://test:test@localhost:5434/crm_test?schema=public"
        export JWT_SECRET="test-secret-key-e2e"
        export PORT="$PW_BACKEND_PORT"
        export REDIS_HOST=localhost
        export REDIS_PORT=6380
        export NODE_ENV=test
        export E2E_THROTTLE_OFF=1
        export WHATSAPP_API_KEY=mock
        export TWILIO_SID=mock
        export TWILIO_AUTH_TOKEN=mock
        export GEMINI_API_KEY=mock
        # Tarayıcı kökeni (ör. 127.0.0.1:3107) — .env CORS_ORIGINS dar ise giriş CORS’tan düşer.
        export CORS_ORIGINS="http://127.0.0.1:${PW_FRONTEND_PORT},http://localhost:${PW_FRONTEND_PORT}"
        yarn build
        node dist/src/main &
        PW_BACKEND_PID=$!
        cd ..

        sleep 1
        if ! kill -0 "$PW_BACKEND_PID" 2>/dev/null; then
            echo -e "${RED}Nest süreci hemen çıktı (log için backend dizininde dist/src/main çalıştırın).${NC}"
            cleanup_pw_backend
            FRONTEND_EXIT=1
        else
            READY=0
            for _i in $(seq 1 120); do
                if curl -sf "http://127.0.0.1:${PW_BACKEND_PORT}/api/health" >/dev/null 2>&1; then
                    READY=1
                    break
                fi
                sleep 1
            done

            if [ "$READY" -ne 1 ]; then
                echo -e "${RED}Playwright için backend :${PW_BACKEND_PORT} üzerinde api/health yanıt vermedi.${NC}"
                cleanup_pw_backend
                FRONTEND_EXIT=1
            else
                API_ROOT="http://127.0.0.1:${PW_BACKEND_PORT}"
                echo -e "${CYAN}Vite (Playwright) → http://127.0.0.1:${PW_FRONTEND_PORT}  |  API → ${API_ROOT}${NC}"
                (
                    cd frontend &&
                        PLAYWRIGHT_WEB_PORT="$PW_FRONTEND_PORT" \
                        E2E_BASE_URL="http://127.0.0.1:${PW_FRONTEND_PORT}" \
                        E2E_API_URL="$API_ROOT" \
                        VITE_BACKEND_URL="$API_ROOT" \
                        yarn test:e2e
                ) || FRONTEND_EXIT=$?
                cleanup_pw_backend
            fi
        fi
    fi
else
    echo -e "\n${YELLOW}[4/4] Skipping frontend tests (use --full to include)${NC}"
fi

# ── Results ──
echo -e "\n${CYAN}══════════════════════════════════════════${NC}"
if [ $BACKEND_EXIT -eq 0 ] && [ $FRONTEND_EXIT -eq 0 ]; then
    echo -e "${GREEN}✅ All E2E tests passed!${NC}"
else
    echo -e "${RED}❌ Some tests failed${NC}"
    [ $BACKEND_EXIT -ne 0 ] && echo -e "  ${RED}Backend: FAILED${NC}"
    [ $FRONTEND_EXIT -ne 0 ] && echo -e "  ${RED}Frontend: FAILED${NC}"
fi

# ── Cleanup ──
echo -e "\n${YELLOW}Stopping test infrastructure...${NC}"
$DOCKER_COMPOSE -f docker-compose.test.yml down

exit $(( BACKEND_EXIT + FRONTEND_EXIT ))
