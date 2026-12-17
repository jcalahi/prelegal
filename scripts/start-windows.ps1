# Builds and starts the Prelegal container, then waits until the app answers.
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

docker info *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Error "Docker is not running. Start Docker Desktop and try again."
    exit 1
}
if (-not (Test-Path ".env")) {
    Write-Error "No .env file in $(Get-Location). Create one with KILO_API_KEY=... and try again."
    exit 1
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
Write-Error "Prelegal did not answer within 30 seconds. See the logs with: docker compose logs"
exit 1
