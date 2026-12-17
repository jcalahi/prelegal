# Builds and starts the Prelegal container, then waits until the app answers.
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

# Prints a plain error message and exits. (Write-Error would throw under "Stop" and show a
# raw PowerShell error instead of the message.)
function Fail([string]$Message) {
    Write-Host $Message -ForegroundColor Red
    exit 1
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Fail "Docker is not installed. Install Docker Desktop from https://www.docker.com/products/docker-desktop/ and try again."
}

# Windows PowerShell 5.1 turns a native command's redirected error output into a terminating
# error under "Stop", so relax it for this check alone.
$ErrorActionPreference = "Continue"
docker info *> $null
$dockerRunning = $LASTEXITCODE -eq 0
$ErrorActionPreference = "Stop"

if (-not $dockerRunning) {
    Fail "Docker is not running. Start Docker Desktop and try again."
}
if (-not (Test-Path ".env")) {
    Fail "No .env file in $(Get-Location). Create one with KILO_API_KEY=... and try again."
}

docker compose up -d --build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Waiting for Prelegal to start..."
for ($i = 0; $i -lt 30; $i++) {
    try {
        Invoke-WebRequest -Uri "http://localhost:8000/api/health" -UseBasicParsing -TimeoutSec 2 | Out-Null
        Write-Host "Prelegal is running at http://localhost:8000"
        exit 0
    } catch {
        Start-Sleep -Seconds 1
    }
}
Fail "Prelegal did not answer within 30 seconds. See the logs with: docker compose logs"
