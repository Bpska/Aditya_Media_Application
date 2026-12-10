<#
.SYNOPSIS
  Initializes local PostgreSQL 18 for Aditya Media (role + database + Prisma migrations + full-text SQL + seed).
.USAGE
  .\setup-db.bat
#>
$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir 'backend_nestjs'
$EnvPath = Join-Path $BackendDir '.env'
$EnvExample = Join-Path $BackendDir '.env.example'

function Find-Psql {
  $cmd = Get-Command psql -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  foreach ($ver in @('18', '17', '16', '15')) {
    $candidate = "C:\Program Files\PostgreSQL\$ver\bin\psql.exe"
    if (Test-Path $candidate) { return $candidate }
  }
  return $null
}

function Test-BackendDb {
  Push-Location $BackendDir
  try {
    $code = "const { Client } = require('pg'); require('dotenv/config'); (async () => { const c = new Client({ connectionString: process.env.DATABASE_URL }); try { await c.connect(); await c.query('SELECT 1'); process.exit(0); } catch (e) { console.error(e.message); process.exit(1); } finally { await c.end().catch(() => {}); } })();"
    $out = & node -e $code 2>&1
    return @{ Ok = ($LASTEXITCODE -eq 0); Error = ($out -join "`n") }
  } finally {
    Pop-Location
  }
}

Write-Host ''
Write-Host '============================================================' -ForegroundColor DarkCyan
Write-Host '  ADITYA MEDIA - POSTGRESQL DATABASE SETUP' -ForegroundColor Cyan
Write-Host '============================================================' -ForegroundColor DarkCyan

if (-not (Test-Path $EnvPath) -and (Test-Path $EnvExample)) {
  Copy-Item $EnvExample $EnvPath
  Write-Host '  Created backend_nestjs\.env from .env.example' -ForegroundColor Yellow
}

$psqlExe = Find-Psql
if (-not $psqlExe) {
  throw 'psql.exe was not found. Install PostgreSQL 18 or add its bin folder to PATH.'
}

$check = Test-BackendDb
if (-not $check.Ok) {
  Write-Host "  Current DATABASE_URL check failed: $($check.Error)" -ForegroundColor Yellow
  Write-Host '  Will create/update role "aditya" and database "aditya_media" on localhost:5432.' -ForegroundColor Gray
  $sec = Read-Host "  Enter your local PostgreSQL 'postgres' superuser password" -AsSecureString
  $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  $pgPass = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

  $prevPgPass = $env:PGPASSWORD
  $env:PGPASSWORD = $pgPass
  try {
    $roleExists = ((& $psqlExe -h localhost -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname = 'aditya'" 2>$null) -join '').Trim()
    if ($LASTEXITCODE -ne 0) {
      throw 'Could not connect as user "postgres" on localhost:5432. Check your password.'
    }

    if ($roleExists -eq '1') {
      & $psqlExe -h localhost -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c "ALTER ROLE aditya WITH LOGIN PASSWORD 'aditya' CREATEDB;" | Out-Null
      Write-Host '  Updated role "aditya" password & CREATEDB permission.' -ForegroundColor Green
    } else {
      & $psqlExe -h localhost -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE ROLE aditya WITH LOGIN PASSWORD 'aditya' CREATEDB;" | Out-Null
      Write-Host '  Created role "aditya".' -ForegroundColor Green
    }

    $dbExists = ((& $psqlExe -h localhost -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = 'aditya_media'" 2>$null) -join '').Trim()
    if ($dbExists -ne '1') {
      & $psqlExe -h localhost -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE aditya_media OWNER aditya;" | Out-Null
      Write-Host '  Created database "aditya_media" owned by "aditya".' -ForegroundColor Green
    } else {
      Write-Host '  Database "aditya_media" already exists.' -ForegroundColor Gray
    }
  } finally {
    $env:PGPASSWORD = $prevPgPass
    $pgPass = $null
  }
} else {
  Write-Host '  DATABASE_URL connection already works!' -ForegroundColor Green
}

Push-Location $BackendDir
try {
  Write-Host '  Running Prisma generate...' -ForegroundColor Yellow
  & npx prisma generate
  if ($LASTEXITCODE -ne 0) { throw 'npx prisma generate failed.' }

  $migrationsDir = Join-Path $BackendDir 'prisma\migrations'
  $hasMigrations = (Test-Path $migrationsDir) -and ((Get-ChildItem $migrationsDir -Directory -ErrorAction SilentlyContinue).Count -gt 0)
  if ($hasMigrations) {
    Write-Host '  Applying Prisma migrations (migrate deploy)...' -ForegroundColor Yellow
    & npx prisma migrate deploy
  } else {
    Write-Host '  Creating & applying initial Prisma migration (migrate dev --name init)...' -ForegroundColor Yellow
    & npx prisma migrate dev --name init
  }
  if ($LASTEXITCODE -ne 0) { throw 'Prisma migration failed.' }

  Write-Host '  Seeding database (npm run db:seed)...' -ForegroundColor Yellow
  & npm run db:seed
  if ($LASTEXITCODE -ne 0) { throw 'Database seed failed.' }
} finally {
  Pop-Location
}

Write-Host '  Database setup complete!' -ForegroundColor Green
& (Join-Path $RootDir 'start-all.bat') -StatusOnly
