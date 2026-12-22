# End-to-end PowerShell + curl.exe integration script testing 3+ person groups, Zod 4 validation, and 403 IDOR guards.
# Compatible with both Windows PowerShell 5.1 and cross-platform PowerShell 7+ (pwsh).
# Usage: .\scripts\test-messaging-idor.ps1   (or .\scripts\test-messaging-idor.ps1 -BaseUrl http://localhost:3000)

[CmdletBinding()]
param(
    [string]$BaseUrl = $(if ($env:BASE_URL) { $env:BASE_URL } else { "http://localhost:8787" })
)

$ErrorActionPreference = "Stop"
$NullDevice = if ($env:OS -eq "Windows_NT") { "NUL" } else { "/dev/null" }

# Create 4 isolated temporary cookie jars: 3 group members (maya, noah, lin) + 1 non-member outsider (eve)
$MayaJar = (New-TemporaryFile).FullName
$NoahJar = (New-TemporaryFile).FullName
$LinJar  = (New-TemporaryFile).FullName
$EveJar  = (New-TemporaryFile).FullName

# Helper: register a demo user into a dedicated cookie jar and return their generated userId
function Register-RelayUser {
    param([string]$Jar, [string]$Email, [string]$Handle, [string]$DisplayName)
    $body = @{ email = $Email; handle = $Handle; displayName = $DisplayName } | ConvertTo-Json -Compress
    # Pipe JSON over stdin (`--data-binary "@-"`) so PowerShell never strips nested quotes
    $resp = ($body | curl.exe -sS --fail-with-body -X POST "$BaseUrl/api/auth/dev-register" `
        -H "Content-Type: application/json" -c $Jar --data-binary "@-") | ConvertFrom-Json
    return $resp.userId
}

# Helper: assert exact HTTP status code and print a clear pass/fail message
function Assert-Status {
    param([string]$Label, [string]$Expected, [string]$Actual)
    if ($Actual -ne $Expected) {
        throw "FAIL [$Label]: expected HTTP $Expected, got HTTP $Actual"
    }
    Write-Host "PASS [$Label]: HTTP $Actual"
}

try {
    Write-Host "==> Seeding 3 group members + 1 non-member outsider against $BaseUrl"
    $mayaId = Register-RelayUser -Jar $MayaJar -Email "maya-ps@relay.dev" -Handle "maya_ps" -DisplayName "Maya"
    $noahId = Register-RelayUser -Jar $NoahJar -Email "noah-ps@relay.dev" -Handle "noah_ps" -DisplayName "Noah"
    $linId  = Register-RelayUser -Jar $LinJar  -Email "lin-ps@relay.dev"  -Handle "lin_ps"  -DisplayName "Lin"
    $eveId  = Register-RelayUser -Jar $EveJar  -Email "eve-ps@relay.dev"  -Handle "eve_ps"  -DisplayName "Eve Outsider"
    Write-Host "Seeded users: maya=$mayaId noah=$noahId lin=$linId eve=$eveId"

    # 1) As Maya, create a 3-person group (creator + 2 other members) and capture conversation.id
    $groupBody = @{
        kind      = "group"
        title     = "PowerShell Launch Crew"
        memberIds = @($noahId, $linId)
    } | ConvertTo-Json -Compress
    $groupResp = ($groupBody | curl.exe -sS --fail-with-body -X POST "$BaseUrl/api/conversations" `
        -H "Content-Type: application/json" -b $MayaJar --data-binary "@-") | ConvertFrom-Json
    $convId = $groupResp.conversation.id
    if ([string]::IsNullOrWhiteSpace($convId)) {
        throw "FAIL [POST /api/conversations]: missing conversation.id in response"
    }
    Write-Host "PASS [POST /api/conversations]: created 3-person group $convId"

    # 2) As member Maya, post a valid message -> expects 201 Created
    $msgBody = @{ body = "Hello from our automated PowerShell curl test script!" } | ConvertTo-Json -Compress
    $sendStatus = $msgBody | curl.exe -sS -o $NullDevice -w "%{http_code}" `
        -X POST "$BaseUrl/api/conversations/$convId/messages" `
        -H "Content-Type: application/json" -b $MayaJar --data-binary "@-"
    Assert-Status -Label "Member POST message succeeds" -Expected "201" -Actual $sendStatus

    # 3) Send an invalid blank body -> expects 400 Bad Request from Zod 4 SendMessageSchema
    $badBody = @{ body = "   " } | ConvertTo-Json -Compress
    $badStatus = $badBody | curl.exe -sS -o $NullDevice -w "%{http_code}" `
        -X POST "$BaseUrl/api/conversations/$convId/messages" `
        -H "Content-Type: application/json" -b $MayaJar --data-binary "@-"
    Assert-Status -Label "Blank message rejected by Zod 4" -Expected "400" -Actual $badStatus

    # 4) IDOR security check: authenticated outsider Eve MUST receive 403 Forbidden on both GET and POST
    $eveGet = curl.exe -sS -o $NullDevice -w "%{http_code}" -b $EveJar "$BaseUrl/api/conversations/$convId/messages"
    Assert-Status -Label "Outsider GET private group blocked (IDOR guard)" -Expected "403" -Actual $eveGet

    $evePostBody = @{ body = "Trying to sneak into Maya group" } | ConvertTo-Json -Compress
    $evePost = $evePostBody | curl.exe -sS -o $NullDevice -w "%{http_code}" `
        -X POST "$BaseUrl/api/conversations/$convId/messages" `
        -H "Content-Type: application/json" -b $EveJar --data-binary "@-"
    Assert-Status -Label "Outsider POST private group blocked (IDOR guard)" -Expected "403" -Actual $evePost

    # 5) As member Maya, read back message history and verify SQL analytics endpoint returns 200 OK
    $histStatus = curl.exe -sS -o $NullDevice -w "%{http_code}" -b $MayaJar "$BaseUrl/api/conversations/$convId/messages"
    Assert-Status -Label "Member GET message history" -Expected "200" -Actual $histStatus

    $statsStatus = curl.exe -sS -o $NullDevice -w "%{http_code}" -b $MayaJar "$BaseUrl/api/stats"
    Assert-Status -Label "Authenticated GET /api/stats" -Expected "200" -Actual $statsStatus
    Write-Host "All messaging, Zod validation, and IDOR PowerShell curl checks passed!"
}
finally {
    # Clean up all 4 temporary cookie jars on exit
    Remove-Item -Force -ErrorAction SilentlyContinue $MayaJar, $NoahJar, $LinJar, $EveJar
}
