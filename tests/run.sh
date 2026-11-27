#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

PORT="${PORT:-$(python3 -c 'import socket; s = socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1]); s.close()')}"
CHROME_BIN="${CHROME_BIN:-chromium}"
PROFILE_DIR="$(mktemp -d)"
SERVER_LOG="$(mktemp)"

cleanup() {
  if [[ -n "${SERVER_PID:-}" ]]; then
    kill "$SERVER_PID" 2>/dev/null || true
  fi
  rm -rf "$PROFILE_DIR" "$SERVER_LOG"
}
trap cleanup EXIT

python3 -m http.server "$PORT" --bind 127.0.0.1 >"$SERVER_LOG" 2>&1 &
SERVER_PID=$!

sleep 1

run_page() {
  local page="$1"
  "$CHROME_BIN" \
    --headless=new \
    --no-sandbox \
    --disable-gpu \
    --disable-dev-shm-usage \
    --user-data-dir="$PROFILE_DIR" \
    --virtual-time-budget=10000 \
    --dump-dom \
    "http://127.0.0.1:$PORT/$page" 2>/dev/null || true
}

UNIT_OUTPUT="$(run_page tests/test.html)"

if ! grep -q 'data-result="pass"' <<<"$UNIT_OUTPUT"; then
  echo "$UNIT_OUTPUT"
  echo
  echo "FAIL: os testes unitários falharam."
  exit 1
fi
echo "PASS: testes unitários."

SMOKE_OUTPUT="$(run_page tests/smoke.html)"

if ! grep -q 'data-result="pass"' <<<"$SMOKE_OUTPUT"; then
  echo "$SMOKE_OUTPUT"
  echo
  echo "FAIL: o smoke test da interface falhou."
  exit 1
fi
echo "PASS: smoke test da interface."
echo "PASS: todos os testes passaram."
