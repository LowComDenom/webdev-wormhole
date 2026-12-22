#!/usr/bin/env bash
# End-to-end curl integration script testing 3+ person groups, Zod 4 validation, and 403 IDOR guards.
# Usage: bash scripts/test-messaging-idor.sh   (or BASE_URL=http://localhost:3000 bash ...)

set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8787}"

# Create isolated cookie jars for 3 group members (maya, noah, lin) and 1 non-member outsider (eve)
MAYA_JAR="$(mktemp)"
NOAH_JAR="$(mktemp)"
LIN_JAR="$(mktemp)"
EVE_JAR="$(mktemp)"
trap 'rm -f "$MAYA_JAR" "$NOAH_JAR" "$LIN_JAR" "$EVE_JAR"' EXIT

# Helper: extract a dotted JSON field from stdin using Node (portable alternative to jq)
json_get() {
  node -e "const p = process.argv[1].split('.'); let v = JSON.parse(require('fs').readFileSync(0,'utf8')); for (const k of p) v = v?.[k]; console.log(v ?? '');" "$1"
}

# Helper: register a demo user into a dedicated cookie jar and echo back their generated userId
register_user() {
  local jar="$1" email="$2" handle="$3" name="$4"
  curl -sS --fail-with-body -X POST "$BASE_URL/api/auth/dev-register" \
    -H "Content-Type: application/json" -c "$jar" \
    -d "{\"email\":\"$email\",\"handle\":\"$handle\",\"displayName\":\"$name\"}" | json_get "userId"
}

# Helper: assert exact HTTP status code and print a clear pass/fail line
assert_status() {
  local label="$1" expected="$2" actual="$3"
  if [[ "$actual" != "$expected" ]]; then
    echo "FAIL [$label]: expected HTTP $expected, got HTTP $actual" >&2
    exit 1
  fi
  echo "PASS [$label]: HTTP $actual"
}

echo "==> Seeding 3 group members + 1 non-member outsider against $BASE_URL"
MAYA_ID="$(register_user "$MAYA_JAR" "maya-curl@relay.dev" "maya_curl" "Maya")"
NOAH_ID="$(register_user "$NOAH_JAR" "noah-curl@relay.dev" "noah_curl" "Noah")"
LIN_ID="$(register_user "$LIN_JAR" "lin-curl@relay.dev" "lin_curl" "Lin")"
EVE_ID="$(register_user "$EVE_JAR" "eve-curl@relay.dev" "eve_curl" "Eve Outsider")"
echo "Seeded users: maya=$MAYA_ID noah=$NOAH_ID lin=$LIN_ID eve=$EVE_ID"

# 1) As Maya, create a 3-person group (creator + 2 other members) and capture its conversation.id
GROUP_RESP="$(curl -sS --fail-with-body -X POST "$BASE_URL/api/conversations" \
  -H "Content-Type: application/json" -b "$MAYA_JAR" \
  -d "{\"kind\":\"group\",\"title\":\"Curl Launch Crew\",\"memberIds\":[\"$NOAH_ID\",\"$LIN_ID\"]}")"
CONV_ID="$(printf '%s' "$GROUP_RESP" | json_get "conversation.id")"
if [[ -z "$CONV_ID" ]]; then
  echo "FAIL [POST /api/conversations]: missing conversation.id in response: $GROUP_RESP" >&2
  exit 1
fi
echo "PASS [POST /api/conversations]: created 3-person group $CONV_ID"

# 2) As member Maya, post a valid message -> expects 201 Created
SEND_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/api/conversations/$CONV_ID/messages" \
  -H "Content-Type: application/json" -b "$MAYA_JAR" \
  -d '{"body":"Hello from our automated curl test script!"}')"
assert_status "Member POST message succeeds" "201" "$SEND_STATUS"

# 3) Send an invalid blank body -> expects 400 Bad Request from Zod 4 SendMessageSchema
BAD_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/api/conversations/$CONV_ID/messages" \
  -H "Content-Type: application/json" -b "$MAYA_JAR" \
  -d '{"body":"   "}')"
assert_status "Blank message rejected by Zod 4" "400" "$BAD_STATUS"

# 4) IDOR security check: authenticated outsider Eve MUST get 403 Forbidden on both GET and POST
EVE_GET="$(curl -sS -o /dev/null -w "%{http_code}" -b "$EVE_JAR" "$BASE_URL/api/conversations/$CONV_ID/messages")"
assert_status "Outsider GET private group blocked (IDOR guard)" "403" "$EVE_GET"

EVE_POST="$(curl -sS -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/api/conversations/$CONV_ID/messages" \
  -H "Content-Type: application/json" -b "$EVE_JAR" \
  -d '{"body":"Trying to sneak into Maya group"}')"
assert_status "Outsider POST private group blocked (IDOR guard)" "403" "$EVE_POST"

# 5) As member Maya, read back message history and verify SQL analytics endpoint returns 200 OK
HIST_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -b "$MAYA_JAR" "$BASE_URL/api/conversations/$CONV_ID/messages")"
assert_status "Member GET message history" "200" "$HIST_STATUS"

STATS_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -b "$MAYA_JAR" "$BASE_URL/api/stats")"
assert_status "Authenticated GET /api/stats" "200" "$STATS_STATUS"
echo "All messaging, Zod validation, and IDOR curl checks passed!"
