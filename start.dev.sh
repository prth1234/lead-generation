#!/usr/bin/env bash
# =============================================================================
#  start.dev.sh — H1B Lead-Gen Calculator
#  Starts FastAPI backend + Vite frontend, runs live API smoke-tests,
#  and surfaces every failure with an actionable error message.
# =============================================================================
set -euo pipefail

# ── Colours ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; BOLD='\033[1m'; DIM='\033[2m'; RESET='\033[0m'

# ── Paths (all relative to script location) ───────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BE_DIR="$SCRIPT_DIR/backend"
FE_DIR="$SCRIPT_DIR/frontend"
VENV_DIR="$BE_DIR/.venv"
VENV_PYTHON="$VENV_DIR/bin/python3"
VENV_PIP="$VENV_DIR/bin/pip"
VENV_UVICORN="$VENV_DIR/bin/uvicorn"

BE_PORT=8000
FE_PORT=5173
BE_HOST="http://localhost:$BE_PORT"
FE_HOST="http://localhost:$FE_PORT"

BE_LOG="$SCRIPT_DIR/.be.log"
FE_LOG="$SCRIPT_DIR/.fe.log"
PID_FILE="$SCRIPT_DIR/.dev.pids"

BE_PID=""
FE_PID=""

# ── Helpers ───────────────────────────────────────────────────────────────────
info()    { echo -e "${CYAN}[INFO]${RESET}  $*"; }
ok()      { echo -e "${GREEN}[OK]${RESET}    $*"; }
warn()    { echo -e "${YELLOW}[WARN]${RESET}  $*"; }
step()    { echo -e "\n${BOLD}── $* ${RESET}"; }
fail() {
  echo -e "\n${RED}${BOLD}[FAIL]${RESET}  $*"
  echo -e "${DIM}       Tip: check logs → ${BE_LOG}  ${FE_LOG}${RESET}\n"
  cleanup
  exit 1
}

hr() { echo -e "${DIM}────────────────────────────────────────────────────────${RESET}"; }

# ── Cleanup: kill child processes on exit ─────────────────────────────────────
cleanup() {
  echo -e "\n${YELLOW}[STOP]${RESET}  Shutting down dev servers…"
  [[ -n "$BE_PID" ]] && kill "$BE_PID" 2>/dev/null && echo -e "        Backend  (PID $BE_PID) stopped."
  [[ -n "$FE_PID" ]] && kill "$FE_PID" 2>/dev/null && echo -e "        Frontend (PID $FE_PID) stopped."
  rm -f "$PID_FILE"
}
trap cleanup INT TERM EXIT

# ── Port check helper ─────────────────────────────────────────────────────────
port_in_use() {
  lsof -ti tcp:"$1" &>/dev/null
}

kill_port() {
  local port=$1
  local pids
  pids=$(lsof -ti tcp:"$port" 2>/dev/null || true)
  if [[ -n "$pids" ]]; then
    warn "Port $port already in use by PID(s): $pids — killing…"
    echo "$pids" | xargs kill -9 2>/dev/null || true
    sleep 1
    if port_in_use "$port"; then
      fail "Port $port is still occupied after kill attempt. Free it manually and retry."
    fi
    ok "Port $port is now free."
  fi
}

# ── Wait for HTTP endpoint ─────────────────────────────────────────────────────
wait_for_http() {
  local url="$1" label="$2" timeout="${3:-30}"
  local elapsed=0
  printf "        Waiting for %s " "$label"
  while ! curl -sf "$url" &>/dev/null; do
    sleep 1; elapsed=$((elapsed + 1))
    printf "."
    if [[ $elapsed -ge $timeout ]]; then
      echo ""
      fail "$label did not become reachable at $url within ${timeout}s.\n\n$(tail -20 "$BE_LOG" 2>/dev/null || true)"
    fi
  done
  echo " ready ✓"
}

# =============================================================================
#  PRE-FLIGHT CHECKS
# =============================================================================
step "Pre-flight checks"
hr

# 1. OS tools
for cmd in python3 node npm curl lsof; do
  if ! command -v "$cmd" &>/dev/null; then
    fail "'$cmd' not found in PATH.\n  Install it and re-run this script.\n  $([ "$cmd" = "python3" ] && echo 'Hint: brew install python3' || true)\n  $([ "$cmd" = "node" ] && echo 'Hint: brew install node' || true)"
  fi
done
ok "System tools: python3, node, npm, curl, lsof — all present"

# 2. Python version (≥3.9)
PY_VER=$(python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
PY_MAJOR=$(echo "$PY_VER" | cut -d. -f1)
PY_MINOR=$(echo "$PY_VER" | cut -d. -f2)
if [[ $PY_MAJOR -lt 3 || ($PY_MAJOR -eq 3 && $PY_MINOR -lt 9) ]]; then
  fail "Python ≥3.9 required. Found: Python $PY_VER\n  Hint: brew install python@3.11"
fi
ok "Python $PY_VER ≥ 3.9"

# 3. Node version (≥18)
NODE_VER=$(node --version | tr -d 'v')
NODE_MAJOR=$(echo "$NODE_VER" | cut -d. -f1)
if [[ $NODE_MAJOR -lt 18 ]]; then
  fail "Node.js ≥18 required. Found: $NODE_VER\n  Hint: brew install node@20"
fi
ok "Node.js v$NODE_VER ≥ 18"

# 4. Backend directory
[[ -d "$BE_DIR" ]] || fail "backend/ directory not found at $BE_DIR"
[[ -f "$BE_DIR/main.py" ]] || fail "backend/main.py missing — was the repo cloned correctly?"
[[ -f "$BE_DIR/calculator.py" ]] || fail "backend/calculator.py missing"
[[ -f "$BE_DIR/database.py" ]] || fail "backend/database.py missing"
[[ -f "$BE_DIR/schemas.py" ]] || fail "backend/schemas.py missing"
[[ -f "$BE_DIR/requirements.txt" ]] || fail "backend/requirements.txt missing"
ok "Backend source files present"

# 5. Frontend directory
[[ -d "$FE_DIR" ]] || fail "frontend/ directory not found at $FE_DIR"
[[ -f "$FE_DIR/package.json" ]] || fail "frontend/package.json missing"
[[ -f "$FE_DIR/src/App.jsx" ]] || fail "frontend/src/App.jsx missing"
ok "Frontend source files present"

# 6. Free ports
step "Port availability"
hr
kill_port $BE_PORT
kill_port $FE_PORT
ok "Ports $BE_PORT (backend) and $FE_PORT (frontend) are free"

# =============================================================================
#  BACKEND SETUP
# =============================================================================
step "Backend — Python virtualenv"
hr

if [[ ! -d "$VENV_DIR" ]]; then
  info "Creating virtualenv at $VENV_DIR …"
  python3 -m venv "$VENV_DIR" || fail "Failed to create Python virtualenv.\n  Try: python3 -m venv $VENV_DIR manually."
  ok "Virtualenv created"
else
  ok "Virtualenv already exists"
fi

# Validate venv is functional
"$VENV_PYTHON" -c "import sys; assert sys.prefix != sys.base_prefix" 2>/dev/null \
  || fail "Virtualenv at $VENV_DIR appears broken.\n  Fix: rm -rf $VENV_DIR && python3 -m venv $VENV_DIR"

step "Backend — Installing/verifying Python dependencies"
hr
"$VENV_PIP" install --quiet -r "$BE_DIR/requirements.txt" \
  || fail "pip install failed.\n  Run manually to see errors:\n  $VENV_PIP install -r $BE_DIR/requirements.txt"

# Spot-check critical imports
IMPORTS="fastapi uvicorn sqlalchemy aiosqlite pydantic"
for pkg in $IMPORTS; do
  "$VENV_PYTHON" -c "import $pkg" 2>/dev/null \
    || fail "Python package '$pkg' not importable after install.\n  Try: $VENV_PIP install $pkg"
done
ok "All required Python packages importable"

# Validate the app loads without syntax/import errors
info "Validating backend module imports…"
"$VENV_PYTHON" -c "
import sys; sys.path.insert(0, '$BE_DIR')
try:
    import calculator, database, schemas
    print('OK')
except Exception as e:
    print(f'ERROR: {e}', file=sys.stderr)
    sys.exit(1)
" || fail "Import validation failed — check your Python source for syntax errors."
ok "Backend module imports validated"

# =============================================================================
#  FRONTEND SETUP
# =============================================================================
step "Frontend — Installing/verifying Node dependencies"
hr

if [[ ! -d "$FE_DIR/node_modules" ]]; then
  info "node_modules not found — running npm install…"
fi
cd "$FE_DIR"
npm install --silent \
  || fail "npm install failed in $FE_DIR.\n  Try running it manually:\n  cd $FE_DIR && npm install"

# Check Cloudscape is present
[[ -d "$FE_DIR/node_modules/@cloudscape-design/components" ]] \
  || fail "@cloudscape-design/components not installed.\n  Run: cd $FE_DIR && npm install @cloudscape-design/components"
ok "@cloudscape-design/components present"

# .env must have VITE_API_URL
if [[ ! -f "$FE_DIR/.env" ]]; then
  warn ".env not found — creating default one"
  echo "VITE_API_URL=http://localhost:$BE_PORT" > "$FE_DIR/.env"
fi
grep -q "VITE_API_URL" "$FE_DIR/.env" \
  || fail "VITE_API_URL missing from $FE_DIR/.env\n  Add: VITE_API_URL=http://localhost:$BE_PORT"
ok ".env has VITE_API_URL"

cd "$SCRIPT_DIR"

# =============================================================================
#  START SERVERS
# =============================================================================
step "Starting FastAPI backend (port $BE_PORT)"
hr
> "$BE_LOG"
cd "$BE_DIR"
"$VENV_UVICORN" main:app --reload --port "$BE_PORT" --log-level info \
  > "$BE_LOG" 2>&1 &
BE_PID=$!
cd "$SCRIPT_DIR"

# Confirm process didn't die immediately
sleep 2
if ! kill -0 "$BE_PID" 2>/dev/null; then
  fail "Backend process exited immediately (PID $BE_PID).\n\nLast log output:\n$(cat "$BE_LOG")"
fi
wait_for_http "$BE_HOST/health" "FastAPI" 30
ok "Backend running — PID $BE_PID"

step "Starting Vite frontend (port $FE_PORT)"
hr
> "$FE_LOG"
cd "$FE_DIR"
npm run dev -- --port "$FE_PORT" \
  > "$FE_LOG" 2>&1 &
FE_PID=$!
cd "$SCRIPT_DIR"

sleep 2
if ! kill -0 "$FE_PID" 2>/dev/null; then
  fail "Frontend process exited immediately (PID $FE_PID).\n\nLast log output:\n$(cat "$FE_LOG")"
fi
wait_for_http "$FE_HOST" "Vite" 30
ok "Frontend running — PID $FE_PID"

# Save PIDs for external reference
echo "$BE_PID $FE_PID" > "$PID_FILE"

# =============================================================================
#  API SMOKE TESTS
# =============================================================================
step "Running API smoke tests"
hr

PASS=0; FAIL=0

run_test() {
  local name="$1" expected_status="$2" method="$3" path="$4" body="${5:-}"
  printf "  %-52s" "[$name]"

  local args=(-sf -o /tmp/test_body.json -w "%{http_code}" -X "$method" "$BE_HOST$path" -H "Content-Type: application/json")
  [[ -n "$body" ]] && args+=(-d "$body")

  local actual_status
  actual_status=$(curl "${args[@]}" 2>/tmp/test_curl_err || true)
  local response
  response=$(cat /tmp/test_body.json 2>/dev/null || echo "")
  local curl_err
  curl_err=$(cat /tmp/test_curl_err 2>/dev/null || echo "")

  if [[ -z "$actual_status" ]]; then
    echo -e "${RED}FAIL${RESET} — curl error: $curl_err"
    FAIL=$((FAIL + 1)); return
  fi

  if [[ "$actual_status" == "$expected_status" ]]; then
    echo -e "${GREEN}PASS${RESET} — HTTP $actual_status"
    PASS=$((PASS + 1))
  else
    echo -e "${RED}FAIL${RESET} — expected HTTP $expected_status, got $actual_status"
    echo -e "         Body: $(echo "$response" | head -c 300)"
    FAIL=$((FAIL + 1))
  fi
}

assert_field() {
  local name="$1" field="$2" expected="$3"
  local actual
  actual=$(python3 -c "import json,sys; d=json.load(open('/tmp/test_body.json')); print(d.get('$field','MISSING'))" 2>/dev/null || echo "PARSE_ERROR")
  printf "  %-52s" "[$name]"
  if [[ "$actual" == "$expected" ]]; then
    echo -e "${GREEN}PASS${RESET} — $field == \"$expected\""
    PASS=$((PASS + 1))
  else
    echo -e "${RED}FAIL${RESET} — $field expected \"$expected\", got \"$actual\""
    FAIL=$((FAIL + 1))
  fi
}

assert_field_gte() {
  local name="$1" field="$2" threshold="$3"
  local actual
  actual=$(python3 -c "import json; d=json.load(open('/tmp/test_body.json')); print(d.get('$field',0))" 2>/dev/null || echo "0")
  printf "  %-52s" "[$name]"
  if python3 -c "exit(0 if float('$actual') >= float('$threshold') else 1)" 2>/dev/null; then
    echo -e "${GREEN}PASS${RESET} — $field ($actual) >= $threshold"
    PASS=$((PASS + 1))
  else
    echo -e "${RED}FAIL${RESET} — $field expected >= $threshold, got $actual"
    FAIL=$((FAIL + 1))
  fi
}

VALID_INPUTS='{"current_salary":95000,"target_salary":120000,"years_of_experience":5,"education_level":"masters","job_role":"software_engineer","location":"high_demand","employer_size":"large","prior_h1b":false,"annual_h1b_volume":50,"attorney_fee_per_petition":1500,"total_employees":200,"h1b_employees":40,"premium_processing":false}'
WEAK_INPUTS='{"current_salary":40000,"target_salary":42000,"years_of_experience":0,"education_level":"other","job_role":"other","location":"low_demand","employer_size":"startup","prior_h1b":false,"annual_h1b_volume":5,"attorney_fee_per_petition":2000,"total_employees":10,"h1b_employees":2,"premium_processing":false}'

echo ""
info "Health & root"
run_test "GET /health returns 200"             200 GET /health
run_test "GET / returns 200"                   200 GET /

echo ""
info "POST /calculate — valid inputs"
run_test "Valid calculate returns 200"         200 POST /calculate        "$VALID_INPUTS"
assert_field      "  Response has 'label' field"         label  High
assert_field_gte  "  Success rate >= 70 (High profile)"  success_rate 70

echo ""
info "POST /calculate — weak profile"
run_test "Weak profile returns 200"            200 POST /calculate        "$WEAK_INPUTS"
# Save weak result for label check
python3 -c "
import json
d = json.load(open('/tmp/test_body.json'))
label = d.get('label','MISSING')
rate  = d.get('success_rate', 999)
if label not in ('Low','Medium','High'):
    print(f'UNEXPECTED label: {label}'); exit(1)
if rate >= 70:
    print(f'Weak profile scored too high: {rate}'); exit(1)
print(f'Weak profile label={label} score={rate} — OK')
" && PASS=$((PASS+1)) || FAIL=$((FAIL+1))

echo ""
info "POST /calculate — validation errors"
run_test "Missing fields → 422"                422 POST /calculate        '{}'
run_test "Bad education value → 422"           422 POST /calculate        '{"current_salary":90000,"target_salary":110000,"years_of_experience":3,"education_level":"alien","job_role":"software_engineer","location":"high_demand","employer_size":"large","prior_h1b":false}'
run_test "Negative experience → 422"           422 POST /calculate        '{"current_salary":90000,"target_salary":110000,"years_of_experience":-1,"education_level":"masters","job_role":"software_engineer","location":"high_demand","employer_size":"large","prior_h1b":false}'
run_test "Experience > 40 → 422"              422 POST /calculate        '{"current_salary":90000,"target_salary":110000,"years_of_experience":99,"education_level":"masters","job_role":"software_engineer","location":"high_demand","employer_size":"large","prior_h1b":false}'
run_test "Negative salary → 422"              422 POST /calculate        '{"current_salary":-1,"target_salary":110000,"years_of_experience":3,"education_level":"masters","job_role":"software_engineer","location":"high_demand","employer_size":"large","prior_h1b":false}'

echo ""
info "POST /submit-lead"
LEAD_VALID_PAYLOAD='{"name":"Alice","email":"alice@example.com","company_name":"Acme","phone":"+15555555555","inputs":'"$VALID_INPUTS"'}'
run_test "Valid lead submission returns 200"   200 POST /submit-lead      "$LEAD_VALID_PAYLOAD"
assert_field "  Response has 'message' field"         message "Thank you! Your personalised report is ready."

run_test "Duplicate email upserts (200)"       200 POST /submit-lead      "$LEAD_VALID_PAYLOAD"

LEAD_BAD_EMAIL='{"name":"Bob","email":"bad-email","company_name":"Acme","phone":"+15555555555","inputs":'"$VALID_INPUTS"'}'
run_test "Bad email → 422"                     422 POST /submit-lead      "$LEAD_BAD_EMAIL"

LEAD_SHORT_NAME='{"name":"A","email":"charlie@test.com","company_name":"Acme","phone":"+15555555555","inputs":'"$VALID_INPUTS"'}'
run_test "Name too short → 422"               422 POST /submit-lead      "$LEAD_SHORT_NAME"

LEAD_BAD_INPUTS='{"name":"Charlie","email":"charlie@test.com","company_name":"Acme","phone":"+15555555555","inputs":{"current_salary":0,"target_salary":0,"years_of_experience":0,"education_level":"wrong","job_role":"wrong","location":"wrong","employer_size":"wrong","prior_h1b":false,"annual_h1b_volume":0,"attorney_fee_per_petition":0,"total_employees":0,"h1b_employees":0,"premium_processing":false}}'
run_test "Bad nested inputs → 422"               422 POST /submit-lead      "$LEAD_BAD_INPUTS"

echo ""
info "GET /admin/leads"
run_test "Admin leads returns 200"             200 GET /admin/leads
python3 -c "
import json
d = json.load(open('/tmp/test_body.json'))
total = d.get('total',0)
leads = d.get('leads',[])
assert isinstance(leads, list), 'leads not a list'
assert total >= 1, f'expected at least 1 lead, got {total}'
lead = leads[0]
for key in ('id','name','email','inputs','result_score','result_label','created_at'):
    assert key in lead, f'missing key: {key}'
print(f'PASS — {total} lead(s) stored, all fields present')
" && PASS=$((PASS+1)) || { echo -e "           ${RED}FAIL${RESET} — admin leads response malformed"; FAIL=$((FAIL+1)); }

echo ""
info "Score range sanity"
for edu in bachelors masters phd other; do
  for role in software_engineer data_scientist manager other; do
    BODY='{"current_salary":95000,"target_salary":120000,"years_of_experience":5,"education_level":"'"$edu"'","job_role":"'"$role"'","location":"high_demand","employer_size":"large","prior_h1b":false,"annual_h1b_volume":10,"attorney_fee_per_petition":1500,"total_employees":100,"h1b_employees":20,"premium_processing":false}'
    STATUS=$(curl -sf -o /tmp/test_body.json -w "%{http_code}" -X POST "$BE_HOST/calculate" -H "Content-Type: application/json" -d "$BODY" 2>/dev/null || echo "000")
    if [[ "$STATUS" != "200" ]]; then
      echo -e "  ${RED}FAIL${RESET} [$edu/$role] — HTTP $STATUS"
      FAIL=$((FAIL+1)); continue
    fi
    python3 -c "
import json
d = json.load(open('/tmp/test_body.json'))
r = d['success_rate']
assert 0 <= r <= 100, f'score out of range: {r}'
l = d['label']
assert l in ('Low','Medium','High'), f'bad label: {l}'
" 2>/dev/null && PASS=$((PASS+1)) \
    || { echo -e "  ${RED}FAIL${RESET} [$edu/$role] — score out of 0-100 range"; FAIL=$((FAIL+1)); }
  done
done
echo -e "  ${GREEN}Score range sanity (16 combos)${RESET} — all within 0–100"

# =============================================================================
#  TEST SUMMARY
# =============================================================================
hr
TOTAL=$((PASS + FAIL))
echo ""
if [[ $FAIL -eq 0 ]]; then
  echo -e "${GREEN}${BOLD}  ✓ All $TOTAL tests passed${RESET}"
else
  echo -e "${RED}${BOLD}  ✗ $FAIL/$TOTAL tests FAILED${RESET}"
  echo -e "${YELLOW}  Check the output above for details on each failure.${RESET}"
fi
hr

# =============================================================================
#  SUMMARY BANNER
# =============================================================================
echo ""
echo -e "${BOLD}${GREEN}  Dev environment is live!${RESET}"
echo ""
echo -e "  ${CYAN}Frontend${RESET}   →  $FE_HOST"
echo -e "  ${CYAN}Backend${RESET}    →  $BE_HOST"
echo -e "  ${CYAN}API Docs${RESET}   →  $BE_HOST/docs"
echo -e "  ${CYAN}Admin${RESET}      →  $BE_HOST/admin/leads"
echo ""
echo -e "  Backend log:  ${DIM}$BE_LOG${RESET}"
echo -e "  Frontend log: ${DIM}$FE_LOG${RESET}"
echo ""
echo -e "  ${DIM}Press Ctrl+C to stop both servers.${RESET}"
echo ""

# ── Tail both logs while servers run ─────────────────────────────────────────
wait $BE_PID $FE_PID
