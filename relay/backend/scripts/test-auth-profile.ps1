# End-to-end curl.exe smoke test for Relay's session auth, cookie jar, and profile upsert routes.
# Compatible with both Windows PowerShell 5.1 and cross-platform PowerShell 7+ (pwsh).
# Usage: .\scripts\test-auth-profile.ps1   (or .\scripts\test-auth-profile.ps1 -BaseUrl http://localhost:3000)

[CmdletBinding()]
param(
    # Default to Wrangler's local dev server (:8787); override via -BaseUrl or $env:BASE_URL for Express 5 (:3000)
    [string]$BaseUrl = $(if ($env:BASE_URL) { $env:BASE_URL } else { "http://localhost:8787" })
)

# Stop immediately on terminating or non-terminating cmdlet errors
$ErrorActionPreference = "Stop"

# Cross-platform null sink for discarding curl.exe response bodies when checking only HTTP status codes
$NullDevice = if ($env:OS -eq "Windows_NT") { "NUL" } else { "/dev/null" }

# Create a temporary Netscape cookie jar file for HttpOnly session cookies
$CookieJar = (New-TemporaryFile).FullName

# Helper asserting the exact 3-digit HTTP status code returned by curl.exe
function Assert-Status {
    param([string]$Label, [string]$Expected, [string]$Actual)
    if ($Actual -ne $Expected) {
        throw "FAIL [$Label]: expected HTTP $Expected, got HTTP $Actual"
    }
    Write-Host "PASS [$Label]: HTTP $Actual"
}

try {
    Write-Host "==> Testing auth & profile flow against $BaseUrl"

    # 1) Unauthenticated request MUST be rejected with 401 Unauthorized (proves auth guard runs first)
    # Note: ALWAYS call `curl.exe` (not bare `curl`, which aliases Invoke-WebRequest in Windows PowerShell 5.1)
    $anonStatus = curl.exe -sS -o $NullDevice -w "%{http_code}" "$BaseUrl/api/conversations"
    Assert-Status -Label "Anonymous GET /api/conversations rejected" -Expected "401" -Actual $anonStatus

    # 2) Register a demo user and SAVE Set-Cookie into $CookieJar via -c
    # Piping ConvertTo-Json into `--data-binary "@-"` avoids Windows command-line double-quote stripping
    $regPayload = @{
        email       = "curl-tester@relay.dev"
        handle      = "curl_tester"
        displayName = "Curl Tester"
    } | ConvertTo-Json -Compress
    $regStatus = $regPayload | curl.exe -sS -o $NullDevice -w "%{http_code}" `
        -X POST "$BaseUrl/api/auth/dev-register" `
        -H "Content-Type: application/json" `
        -c $CookieJar `
        --data-binary "@-"
    Assert-Status -Label "POST /api/auth/dev-register mints session cookie" -Expected "201" -Actual $regStatus

    # 3) Replay the saved cookie jar via -b and parse the JSON response natively with ConvertFrom-Json
    $meJson = (curl.exe -sS --fail-with-body -b $CookieJar "$BaseUrl/api/me") | ConvertFrom-Json
    if ($meJson.user.handle -ne "curl_tester") {
        throw "FAIL [GET /api/me]: expected handle 'curl_tester', got '$($meJson.user.handle)'"
    }
    Write-Host "PASS [GET /api/me]: resolved authenticated handle @$($meJson.user.handle)"

    # 4) Update profile via PATCH /api/profile (verifies Zod 4 validation + SQLite ON CONFLICT upsert)
    $patchPayload = @{
        displayName = "Curl Explorer"
        statusText  = "Testing REST APIs"
        bio         = "Verified via PowerShell + curl.exe"
        accentColor = "#06b6d4"
    } | ConvertTo-Json -Compress
    $patchJson = ($patchPayload | curl.exe -sS --fail-with-body `
        -X PATCH "$BaseUrl/api/profile" `
        -H "Content-Type: application/json" `
        -b $CookieJar `
        --data-binary "@-") | ConvertFrom-Json
    if ($patchJson.profile.displayName -ne "Curl Explorer") {
        throw "FAIL [PATCH /api/profile]: expected 'Curl Explorer', got '$($patchJson.profile.displayName)'"
    }
    Write-Host "PASS [PATCH /api/profile]: updated displayName to '$($patchJson.profile.displayName)'"

    # 5) Log out (deletes hashed session row + clears cookie) and verify 401 returns
    $logoutStatus = curl.exe -sS -o $NullDevice -w "%{http_code}" -X POST -b $CookieJar -c $CookieJar "$BaseUrl/api/auth/logout"
    Assert-Status -Label "POST /api/auth/logout revokes session" -Expected "200" -Actual $logoutStatus

    $afterLogoutStatus = curl.exe -sS -o $NullDevice -w "%{http_code}" -b $CookieJar "$BaseUrl/api/conversations"
    Assert-Status -Label "Session rejected after logout" -Expected "401" -Actual $afterLogoutStatus
    Write-Host "All auth & profile PowerShell curl checks passed!"
}
finally {
    # Always delete the temporary cookie jar even when an assertion throws (mirrors Bash `trap EXIT`)
    Remove-Item -Force -ErrorAction SilentlyContinue $CookieJar
}
