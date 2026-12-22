#!/usr/bin/env bash
# End-to-end curl smoke test for Relay's session auth, cookie jar, and profile upsert routes.
# Usage: bash scripts/test-auth-profile.sh   (or BASE_URL=http://localhost:3000 bash ...)

# -e: exit immediately on any failing command; -u: error on unset vars; -o pipefail: catch pipeline errors
set -euo pipefail

# Default to Wrangler's local dev server (:8787); override BASE_URL when testing Express 5 (:3000) or prod
BASE_URL="${BASE_URL:-http://localhost:8787}"

# Store HttpOnly session cookies and a temporary 1x1 PNG avatar in temp files cleaned up on exit
COOKIE_JAR="$(mktemp)"
AVATAR_PNG="$(mktemp)"
FAKE_PNG="$(mktemp)"
trap 'rm -f "$COOKIE_JAR" "$AVATAR_PNG" "$FAKE_PNG"' EXIT

# Small helper asserting the exact HTTP status code returned by curl
assert_status() {
  local label="$1" expected="$2" actual="$3"
  if [[ "$actual" != "$expected" ]]; then
    echo "FAIL [$label]: expected HTTP $expected, got HTTP $actual" >&2
    exit 1
  fi
  echo "PASS [$label]: HTTP $actual"
}

echo "==> Testing auth & profile flow against $BASE_URL"

# 1) Unauthenticated request MUST be rejected with 401 Unauthorized (proves auth guard runs first)
# -sS: silence progress meter while still showing errors; -o /dev/null: discard body; -w: print status code
ANON_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" "$BASE_URL/api/conversations")"
assert_status "Anonymous GET /api/conversations rejected" "401" "$ANON_STATUS"

# 2) Register a local demo user and SAVE the Set-Cookie header into $COOKIE_JAR using -c
REG_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" \
  -X POST "$BASE_URL/api/auth/dev-register" \
  -H "Content-Type: application/json" \
  -c "$COOKIE_JAR" \
  -d '{"email":"curl-tester@relay.dev","handle":"curl_tester","displayName":"Curl Tester"}')"
assert_status "POST /api/auth/dev-register mints session cookie" "201" "$REG_STATUS"

# 3) Send the saved cookie back using -b to verify resolveSessionUser() identifies our account
ME_BODY="$(curl -sS --fail-with-body -b "$COOKIE_JAR" "$BASE_URL/api/me")"
# Use Node (already installed for Relay) to parse JSON portably without requiring jq
ME_HANDLE="$(printf '%s' "$ME_BODY" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.user?.handle ?? '');")"
if [[ "$ME_HANDLE" != "curl_tester" ]]; then
  echo "FAIL [GET /api/me]: expected handle 'curl_tester', got '$ME_HANDLE'" >&2
  exit 1
fi
echo "PASS [GET /api/me]: resolved authenticated handle @$ME_HANDLE"

# 4) Update profile via PATCH /api/profile (tests Zod validation + SQLite ON CONFLICT upsert)
PATCH_BODY="$(curl -sS --fail-with-body \
  -X PATCH "$BASE_URL/api/profile" \
  -H "Content-Type: application/json" \
  -b "$COOKIE_JAR" \
  -d '{"displayName":"Curl Explorer","statusText":"Testing REST APIs","bio":"Verified via bash + curl","accentColor":"#06b6d4"}')"
UPDATED_NAME="$(printf '%s' "$PATCH_BODY" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.profile?.displayName ?? '');")"
if [[ "$UPDATED_NAME" != "Curl Explorer" ]]; then
  echo "FAIL [PATCH /api/profile]: expected 'Curl Explorer', got '$UPDATED_NAME'" >&2
  exit 1
fi
echo "PASS [PATCH /api/profile]: updated displayName to '$UPDATED_NAME'"

# 5) Upload a valid 1x1 PNG profile picture (POST /api/profile/avatar) and verify magic-byte + delete guards
node -e "require('fs').writeFileSync(process.argv[1], Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));" "$AVATAR_PNG"
printf 'not-a-real-png' > "$FAKE_PNG"

# Spoofed .png text file MUST be rejected with 415 Unsupported Media Type
SPOOF_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -X POST -b "$COOKIE_JAR" -F "file=@$FAKE_PNG;filename=fake.png;type=image/png" "$BASE_URL/api/profile/avatar")"
assert_status "Spoofed avatar rejected by magic-byte check" "415" "$SPOOF_STATUS"

# Valid PNG succeeds, returns /api/media/avatars/..., and streams back with 200 OK
AVATAR_BODY="$(curl -sS --fail-with-body -X POST -b "$COOKIE_JAR" -F "file=@$AVATAR_PNG;filename=avatar.png;type=image/png" "$BASE_URL/api/profile/avatar")"
AVATAR_URL="$(printf '%s' "$AVATAR_BODY" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.avatarUrl ?? '');")"
if [[ "$AVATAR_URL" != /api/media/avatars* ]]; then
  echo "FAIL [POST /api/profile/avatar]: expected /api/media/avatars..., got '$AVATAR_URL'" >&2
  exit 1
fi
AVATAR_GET_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" "$BASE_URL$AVATAR_URL")"
assert_status "Uploaded avatar streams via GET $AVATAR_URL" "200" "$AVATAR_GET_STATUS"

# Remove profile picture via DELETE /api/profile/avatar (resets avatarUrl to null)
DEL_AVATAR_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -X DELETE -b "$COOKIE_JAR" "$BASE_URL/api/profile/avatar")"
assert_status "DELETE /api/profile/avatar clears avatar" "200" "$DEL_AVATAR_STATUS"

# 6) Log out (deletes hashed session row from DB + clears cookie) and verify 401 returns
LOGOUT_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -X POST -b "$COOKIE_JAR" -c "$COOKIE_JAR" "$BASE_URL/api/auth/logout")"
assert_status "POST /api/auth/logout revokes session" "200" "$LOGOUT_STATUS"

AFTER_LOGOUT_STATUS="$(curl -sS -o /dev/null -w "%{http_code}" -b "$COOKIE_JAR" "$BASE_URL/api/conversations")"
assert_status "Session rejected after logout" "401" "$AFTER_LOGOUT_STATUS"
echo "All auth & profile curl checks passed!"
