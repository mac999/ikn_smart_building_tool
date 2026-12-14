#requires -Version 5
<#
.SYNOPSIS
  One-command automated deploy of the Indonesia Smart Building KPI web app to Fly.io.

.DESCRIPTION
  Handles everything end-to-end:
    1. installs the Fly CLI (flyctl) if it is missing
    2. logs in (opens a browser) if you are not authenticated
    3. creates the Fly app if it does not exist
    4. creates a small persistent volume for the SQLite database
    5. deploys as a single machine so the volume mounts cleanly
  Re-running the script just redeploys (idempotent).

.PARAMETER AppName
  Globally-unique Fly app name (becomes https://<AppName>.fly.dev).

.PARAMETER Region
  Fly region code. Default "sin" (Singapore), closest to Indonesia.

.PARAMETER VolumeSizeGB
  Size of the SQLite volume in GB (1 is plenty for a test).

.EXAMPLE
  ./deploy_fly.ps1
  ./deploy_fly.ps1 -AppName my-kpi-demo -Region nrt
#>
[CmdletBinding()]
param(
  [string]$AppName      = "ind-smartbuilding-kpi",
  [string]$Region       = "sin",
  [int]   $VolumeSizeGB = 1
)

$ErrorActionPreference = "Stop"
Set-Location -Path $PSScriptRoot

function Have($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }

Write-Host "==> Deploying '$AppName' to Fly.io (region: $Region)" -ForegroundColor Cyan

# 1) Fly CLI ---------------------------------------------------------------
if (-not (Have flyctl)) {
  Write-Host "Installing flyctl..." -ForegroundColor Yellow
  Invoke-WebRequest -Uri "https://fly.io/install.ps1" -UseBasicParsing | Invoke-Expression
  $env:FLYCTL_INSTALL = "$HOME\.fly"
  $env:PATH = "$env:FLYCTL_INSTALL\bin;$env:PATH"
}
if (-not (Have flyctl)) {
  throw "flyctl not found after install. Add %USERPROFILE%\.fly\bin to PATH and re-run."
}

# 2) Auth ------------------------------------------------------------------
# FLY_API_TOKEN (from `fly tokens create deploy`) skips the interactive login, handy for CI.
$loggedIn = $true
try { flyctl auth whoami 2>$null | Out-Null } catch { $loggedIn = $false }
if (-not $loggedIn) {
  Write-Host "Not logged in, opening browser for Fly.io login..." -ForegroundColor Yellow
  flyctl auth login
}

# 3) App -------------------------------------------------------------------
$apps = (flyctl apps list 2>$null) -join "`n"
if ($apps -notmatch "(?m)^\s*$([regex]::Escape($AppName))\b") {
  Write-Host "Creating app '$AppName'..." -ForegroundColor Yellow
  flyctl apps create $AppName
} else {
  Write-Host "App '$AppName' already exists, reusing." -ForegroundColor DarkGray
}

# 4) Stamp app name + region into fly.toml ---------------------------------
$toml    = Join-Path $PSScriptRoot "fly.toml"
$content = Get-Content $toml -Raw
$content = $content -replace '(?m)^app\s*=.*$',            "app = `"$AppName`""
$content = $content -replace '(?m)^primary_region\s*=.*$', "primary_region = `"$Region`""
Set-Content -Path $toml -Value $content -Encoding UTF8

# 5) Persistent volume for SQLite ------------------------------------------
$vols = (flyctl volumes list -a $AppName 2>$null) -join "`n"
if ($vols -notmatch "kpi_data") {
  Write-Host "Creating ${VolumeSizeGB}GB volume 'kpi_data' in $Region..." -ForegroundColor Yellow
  flyctl volumes create kpi_data -a $AppName -r $Region -s $VolumeSizeGB --yes
} else {
  Write-Host "Volume 'kpi_data' already exists, reusing." -ForegroundColor DarkGray
}

# 6) Deploy (single machine so the one volume mounts cleanly) --------------
# Try Fly's remote builder first; if it fails (e.g. a TLS-intercepting proxy/AV
# breaks the builder connection with an x509 "unknown authority" error), fall
# back to building locally with Docker and pushing the image.
Write-Host "Deploying (remote build)..." -ForegroundColor Yellow
flyctl deploy -a $AppName --ha=false
if ($LASTEXITCODE -ne 0) {
  if (Have docker) {
    Write-Host "Remote build failed - retrying with local Docker build (--local-only)..." -ForegroundColor Yellow
    flyctl deploy -a $AppName --ha=false --local-only
  } else {
    throw "Remote build failed and Docker is not installed for a local-build fallback. Install Docker Desktop and re-run, or fix the network/proxy TLS trust."
  }
}
if ($LASTEXITCODE -ne 0) { throw "Deploy failed (exit $LASTEXITCODE)." }

# 7) Smoke test ------------------------------------------------------------
$url = "https://$AppName.fly.dev"
Write-Host "`n==> Deployed: $url" -ForegroundColor Green
try {
  # tool v3: an empty request has no inputs (all KPIs "missing"), so check the catalog instead
  $r = Invoke-WebRequest -Uri "$url/api/catalog" -UseBasicParsing -TimeoutSec 40
  $cat = $r.Content | ConvertFrom-Json
  Write-Host "Smoke test OK, /api/catalog: tool $($cat.version.version) ($($cat.version.date)), $($cat.kpis.Count) KPIs" -ForegroundColor Green
} catch {
  Write-Host "Smoke test skipped/failed (app may still be waking): $($_.Exception.Message)" -ForegroundColor DarkYellow
}
Write-Host "Open the app:  $url" -ForegroundColor Cyan
Write-Host "Logs:          flyctl logs -a $AppName" -ForegroundColor DarkGray
Write-Host "Tear down:     flyctl apps destroy $AppName" -ForegroundColor DarkGray
