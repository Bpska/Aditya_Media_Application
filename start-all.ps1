<#
.SYNOPSIS
  Starts Aditya Media Backend (NestJS :5100) and Admin Dashboard (Next.js :3100),
  and prints a live connection status report for Database, Redis, Backend, Admin, and Flutter App.
.USAGE
  .\start-all.ps1              # Ensure env/deps/services are running + show connection status
  .\start-all.ps1 -StatusOnly  # Check live connection status without starting/stopping anything
  .\start-all.ps1 -NewWindows  # Launch Backend and Admin in separate visible PowerShell windows
  .\start-all.ps1 -SkipInstall # Skip npm install / prisma generate checks
  .\start-all.ps1 -Stop        # Stop Backend and Admin processes
#>
[CmdletBinding()]
param(
  [switch]$StatusOnly,
  [switch]$Stop,
  [switch]$SkipInstall,
  [switch]$NewWindows
)

$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir 'backend_nestjs'
$AdminDir = Join-Path $RootDir 'admin_nextjs'
$FlutterDir = Join-Path $RootDir 'flutter_app'
$LogsDir = Join-Path $RootDir '.run-logs'
$PidsFile = Join-Path $LogsDir 'pids.json'

function Write-Header([string]$Text) {
  Write-Host ''
  Write-Host '============================================================' -ForegroundColor DarkCyan
  Write-Host "  $Text" -ForegroundColor Cyan
  Write-Host '============================================================' -ForegroundColor DarkCyan
}

function Write-StatusLine([string]$Label, [string]$Badge, [string]$Color, [string]$Detail) {
  $paddedLabel = $Label.PadRight(26)
  $paddedBadge = ('[' + $Badge + ']').PadRight(17)
  Write-Host -NoNewline "  $paddedLabel"
  Write-Host -NoNewline $paddedBadge -ForegroundColor $Color
  Write-Host " $Detail" -ForegroundColor Gray
}

function Test-TcpPort([string]$HostName, [int]$Port, [int]$TimeoutMs = 500) {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $async = $client.BeginConnect($HostName, $Port, $null, $null)
    $ok = $async.AsyncWaitHandle.WaitOne($TimeoutMs, $false)
    if (-not $ok) { return $false }
    $client.EndConnect($async)
    return $true
  } catch {
    return $false
  } finally {
    $client.Dispose()
  }
}

function Test-PortListening([int]$Port) {
  if (Test-TcpPort '127.0.0.1' $Port) { return $true }
  if (Test-TcpPort '::1' $Port) { return $true }
  return ($null -ne (Get-ListeningPid $Port))
}

function Get-ListeningPid([int]$Port) {
  try {
    $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($conn) { return [int]$conn.OwningProcess }
  } catch {}
  return $null
}

function Get-ProcessSummary([int]$ProcId) {
  try {
    $p = Get-CimInstance Win32_Process -Filter "ProcessId = $ProcId" -ErrorAction SilentlyContinue
    if ($p -and $p.CommandLine) { return "PID ${ProcId}: $($p.CommandLine)" }
    if ($p -and $p.Name) { return "PID ${ProcId}: $($p.Name)" }
  } catch {}
  return "PID $ProcId"
}

function Ensure-EnvFiles {
  $backendEnv = Join-Path $BackendDir '.env'
  $backendExample = Join-Path $BackendDir '.env.example'
  if (-not (Test-Path $backendEnv) -and (Test-Path $backendExample)) {
    Copy-Item $backendExample $backendEnv
    $raw = Get-Content $backendEnv -Raw
    if ($raw -match 'CORS_ORIGINS=([^\r\n]*)') {
      $origins = $Matches[1]
      if ($origins -notmatch 'localhost:3100') {
        $updated = $origins.TrimEnd(',') + ',http://localhost:3100'
        $raw = $raw -replace 'CORS_ORIGINS=[^\r\n]*', "CORS_ORIGINS=$updated"
        Set-Content -Path $backendEnv -Value $raw -NoNewline
      }
    }
    Write-Host '  Created backend_nestjs\.env from .env.example (with CORS for :3100)' -ForegroundColor Yellow
  }

  $adminEnv = Join-Path $AdminDir '.env.local'
  $adminExample = Join-Path $AdminDir '.env.example'
  if (-not (Test-Path $adminEnv) -and (Test-Path $adminExample)) {
    Copy-Item $adminExample $adminEnv
    Write-Host '  Created admin_nextjs\.env.local from .env.example' -ForegroundColor Yellow
  }
}

function Ensure-Dependencies {
  if ($SkipInstall) { return }

  $nestBin = Join-Path $BackendDir 'node_modules\.bin\nest.cmd'
  $pinoPkg = Join-Path $BackendDir 'node_modules\nestjs-pino\package.json'
  if (-not (Test-Path $nestBin) -or -not (Test-Path $pinoPkg)) {
    Write-Host '  Installing backend_nestjs dependencies (npm install)...' -ForegroundColor Yellow
    Push-Location $BackendDir
    try {
      & npm install
      if ($LASTEXITCODE -ne 0) { throw 'backend_nestjs npm install failed.' }
    } finally {
      Pop-Location
    }
  }

  $prismaClient = Join-Path $BackendDir 'node_modules\.prisma\client\index.js'
  if (-not (Test-Path $prismaClient)) {
    Write-Host '  Generating Prisma Client...' -ForegroundColor Yellow
    Push-Location $BackendDir
    try {
      & npx prisma generate
      if ($LASTEXITCODE -ne 0) { throw 'npx prisma generate failed.' }
    } finally {
      Pop-Location
    }
  }

  $nextBin = Join-Path $AdminDir 'node_modules\.bin\next.cmd'
  if (-not (Test-Path $nextBin)) {
    Write-Host '  Installing admin_nextjs dependencies (npm install)...' -ForegroundColor Yellow
    Push-Location $AdminDir
    try {
      & npm install
      if ($LASTEXITCODE -ne 0) { throw 'admin_nextjs npm install failed.' }
    } finally {
      Pop-Location
    }
  }
}

function Ensure-Infra {
  $pgUp = Test-TcpPort '127.0.0.1' 5432
  $redisUp = Test-TcpPort '127.0.0.1' 6379
  if ($pgUp -and $redisUp) { return }

  $dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
  if ($dockerCmd) {
    Write-Host '  Starting PostgreSQL & Redis via Docker Compose...' -ForegroundColor Yellow
    Push-Location $BackendDir
    try {
      & docker compose up -d postgres redis 2>&1 | Out-Null
    } catch {} finally {
      Pop-Location
    }
    Start-Sleep -Seconds 3
  }
}

function Stop-Services {
  Write-Header 'Stopping Aditya Media Services'
  $stoppedAny = $false

  if (Test-Path $PidsFile) {
    try {
      $saved = Get-Content $PidsFile -Raw | ConvertFrom-Json
      foreach ($name in @('backend', 'admin')) {
        $procId = $saved.$name
        if ($procId) {
          $p = Get-Process -Id ([int]$procId) -ErrorAction SilentlyContinue
          if ($p) {
            & taskkill /PID $procId /T /F 2>&1 | Out-Null
            Write-Host "  Stopped $name (PID $procId)" -ForegroundColor Green
            $stoppedAny = $true
          }
        }
      }
      Remove-Item $PidsFile -Force -ErrorAction SilentlyContinue
    } catch {}
  }

  foreach ($item in @(@{ Name = 'Backend'; Port = 5100 }, @{ Name = 'Admin'; Port = 3100 })) {
    $listeningPid = Get-ListeningPid $item.Port
    if ($listeningPid) {
      & taskkill /PID $listeningPid /T /F 2>&1 | Out-Null
      Write-Host "  Stopped $($item.Name) listening on :$($item.Port) (PID $listeningPid)" -ForegroundColor Green
      $stoppedAny = $true
    }
  }

  if (-not $stoppedAny) {
    Write-Host '  No running Backend (:5100) or Admin (:3100) processes found.' -ForegroundColor Gray
  }
}

function Start-Services {
  if (-not (Test-Path $LogsDir)) {
    New-Item -ItemType Directory -Path $LogsDir -Force | Out-Null
  }

  $pidMap = @{}
  if (Test-Path $PidsFile) {
    try {
      $existing = Get-Content $PidsFile -Raw | ConvertFrom-Json
      if ($existing.backend) { $pidMap['backend'] = [int]$existing.backend }
      if ($existing.admin) { $pidMap['admin'] = [int]$existing.admin }
    } catch {}
  }

  $backendConflict = $false
  $backendCmd = if (Test-Path (Join-Path $BackendDir 'dist\main.js')) { 'npm run start:prod' } else { 'npm run start:dev' }
  if (-not (Test-PortListening 5100)) {
    Write-Host "  Starting Backend API (NestJS on :5100 via $backendCmd)..." -ForegroundColor Yellow
    if ($NewWindows) {
      $p = Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoExit', '-Command', "Set-Location '$BackendDir'; $backendCmd" -PassThru
      $pidMap['backend'] = $p.Id
    } else {
      $outLog = Join-Path $LogsDir 'backend.log'
      $errLog = Join-Path $LogsDir 'backend.err.log'
      $p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $backendCmd -WorkingDirectory $BackendDir -WindowStyle Hidden -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru
      $pidMap['backend'] = $p.Id
    }
  } else {
    $existingPid = Get-ListeningPid 5100
    try {
      $probe = Invoke-RestMethod -Uri 'http://localhost:5100/api/v1/health' -TimeoutSec 2 -ErrorAction Stop
      if (($probe.data -and $probe.data.checks) -or $probe.checks) {
        Write-Host '  Backend API is already listening on :5100.' -ForegroundColor Gray
      } else {
        $backendConflict = $true
        Write-Host "  CONFLICT: Port 5100 is already in use by another app ($(Get-ProcessSummary $existingPid))." -ForegroundColor Red
      }
    } catch {
      $backendConflict = $true
      Write-Host "  CONFLICT: Port 5100 is already in use ($(Get-ProcessSummary $existingPid))." -ForegroundColor Red
    }
  }

  if (-not (Test-PortListening 3100)) {
    Write-Host '  Starting Admin Dashboard (Next.js on :3100)...' -ForegroundColor Yellow
    if ($NewWindows) {
      $p = Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoExit', '-Command', "Set-Location '$AdminDir'; npm run dev" -PassThru
      $pidMap['admin'] = $p.Id
    } else {
      $outLog = Join-Path $LogsDir 'admin.log'
      $errLog = Join-Path $LogsDir 'admin.err.log'
      $p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', 'npm run dev' -WorkingDirectory $AdminDir -WindowStyle Hidden -RedirectStandardOutput $outLog -RedirectStandardError $errLog -PassThru
      $pidMap['admin'] = $p.Id
    }
  } else {
    Write-Host '  Admin Dashboard is already listening on :3100.' -ForegroundColor Gray
  }

  $pidMap | ConvertTo-Json | Set-Content -Path $PidsFile -Encoding UTF8

  # Wait up to 90s for HTTP readiness
  Write-Host -NoNewline '  Waiting for services to become ready' -ForegroundColor Gray
  $deadline = (Get-Date).AddSeconds(90)
  $backendReady = $backendConflict
  $adminReady = $false
  while ((Get-Date) -lt $deadline) {
    if (-not $backendReady) {
      try {
        $probe = Invoke-RestMethod -Uri 'http://localhost:5100/api/v1/health' -TimeoutSec 2 -ErrorAction Stop
        if (($probe.data -and $probe.data.checks) -or $probe.checks) { $backendReady = $true }
      } catch {}
    }
    if (-not $adminReady) {
      try {
        $null = Invoke-WebRequest -Uri 'http://localhost:3100/login' -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
        $adminReady = $true
      } catch {}
    }
    if ($backendReady -and $adminReady) { break }
    Write-Host -NoNewline '.' -ForegroundColor DarkGray
    Start-Sleep -Seconds 2
  }
  Write-Host ''
}

function Get-AdminApiUrl {
  $defaultUrl = 'http://localhost:5100/api/v1'
  $adminEnv = Join-Path $AdminDir '.env.local'
  if (Test-Path $adminEnv) {
    $line = Get-Content $adminEnv | Where-Object { $_ -match '^\s*API_BASE_URL\s*=' } | Select-Object -First 1
    if ($line) {
      $val = ($line -split '=', 2)[1].Trim().Trim('"').Trim("'")
      if ($val) { return $val }
    }
  }
  return $defaultUrl
}

function Get-FlutterApiUrl {
  $envDart = Join-Path $FlutterDir 'lib\core\config\env.dart'
  if (Test-Path $envDart) {
    $raw = Get-Content $envDart -Raw
    if ($raw -match "defaultValue:\s*'([^']+)'") {
      return $Matches[1]
    }
  }
  return 'http://10.0.2.2:5100/api/v1'
}

function Get-LanIp {
  try {
    $ip = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
      Where-Object {
        $_.IPAddress -notlike '127.*' -and
        $_.IPAddress -notlike '169.254.*' -and
        $_.InterfaceAlias -notmatch 'vEthernet|Loopback|WSL|Docker'
      } |
      Select-Object -First 1 -ExpandProperty IPAddress
    if ($ip) { return $ip }
  } catch {}
  return '<YOUR_PC_IP>'
}

function Show-StatusReport {
  Write-Header 'ADITYA MEDIA - LIVE CONNECTION STATUS'

  $pgTcp = Test-PortListening 5432
  $redisTcp = Test-PortListening 6379
  $backendPort = Test-PortListening 5100
  $adminPort = Test-PortListening 3100

  # 1. Backend /api/v1/health
  $healthPayload = $null
  $healthError = $null
  $portConflict = $null
  if ($backendPort) {
    try {
      $raw = Invoke-RestMethod -Uri 'http://localhost:5100/api/v1/health' -TimeoutSec 5 -ErrorAction Stop
      if ($raw.data -and $raw.data.checks) {
        $healthPayload = $raw.data
      } elseif ($raw.checks) {
        $healthPayload = $raw
      } else {
        $p5100 = Get-ListeningPid 5100
        $portConflict = "Port 5100 is held by another app ($(Get-ProcessSummary $p5100)), NOT Aditya Media Backend"
      }
    } catch {
      $p5100 = Get-ListeningPid 5100
      $healthError = "$($_.Exception.Message) ($(Get-ProcessSummary $p5100))"
    }
  }

  $dbCheck = $null
  $redisCheck = $null
  $overallHealth = $null
  if ($healthPayload) {
    $overallHealth = $healthPayload.status
    if ($healthPayload.checks) {
      $dbCheck = $healthPayload.checks.database
      $redisCheck = $healthPayload.checks.redis
    }
  }

  # Database status
  if ($dbCheck -eq 'ok') {
    Write-StatusLine 'PostgreSQL DB (:5432)' 'CONNECTED' 'Green' 'Backend DB query (SELECT 1) succeeded'
  } elseif ($pgTcp -and -not $healthPayload) {
    Write-StatusLine 'PostgreSQL DB (:5432)' 'PORT OPEN' 'Yellow' 'Port 5432 is listening (Aditya Media Backend not running to verify query)'
  } elseif ($dbCheck -eq 'down') {
    Write-StatusLine 'PostgreSQL DB (:5432)' 'NOT CONNECTED' 'Red' 'Backend could not query PostgreSQL (run .\setup-db.bat to initialize DB/credentials)'
  } else {
    Write-StatusLine 'PostgreSQL DB (:5432)' 'NOT CONNECTED' 'Red' 'PostgreSQL is not reachable on 127.0.0.1:5432'
  }

  # Redis status
  if ($redisCheck -eq 'ok') {
    Write-StatusLine 'Redis Cache (:6379)' 'CONNECTED' 'Green' 'Backend Redis PING succeeded'
  } elseif ($redisTcp -and -not $healthPayload) {
    Write-StatusLine 'Redis Cache (:6379)' 'PORT OPEN' 'Yellow' 'Port 6379 is listening (Aditya Media Backend not running to verify PING)'
  } elseif ($redisCheck -eq 'down') {
    Write-StatusLine 'Redis Cache (:6379)' 'NOT CONNECTED' 'Red' 'Backend could not ping Redis (check REDIS_HOST / REDIS_PORT)'
  } else {
    Write-StatusLine 'Redis Cache (:6379)' 'NOT CONNECTED' 'Red' 'Redis is not reachable on 127.0.0.1:6379'
  }

  # Backend API status
  if ($healthPayload -and $overallHealth -eq 'healthy') {
    Write-StatusLine 'Backend API (:5100)' 'CONNECTED' 'Green' 'http://localhost:5100/api/v1 (healthy) | Docs: /api/v1/docs'
  } elseif ($healthPayload) {
    Write-StatusLine 'Backend API (:5100)' 'DEGRADED' 'Yellow' "http://localhost:5100/api/v1 (status: $overallHealth)"
  } elseif ($portConflict) {
    Write-StatusLine 'Backend API (:5100)' 'PORT CONFLICT' 'Red' $portConflict
  } elseif ($backendPort) {
    Write-StatusLine 'Backend API (:5100)' 'ERROR' 'Yellow' "Port 5100 open, /api/v1/health failed: $healthError"
  } else {
    Write-StatusLine 'Backend API (:5100)' 'NOT CONNECTED' 'Red' 'Not listening on http://localhost:5100'
  }

  # Admin Dashboard status
  $adminHttpOk = $false
  $adminHttpCode = $null
  $adminApiUrl = Get-AdminApiUrl
  if ($adminPort) {
    try {
      $res = Invoke-WebRequest -Uri 'http://localhost:3100/login' -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
      $adminHttpCode = [int]$res.StatusCode
      $adminHttpOk = ($adminHttpCode -ge 200 -and $adminHttpCode -lt 400)
    } catch {
      $adminHttpOk = $false
    }
  }

  if ($adminHttpOk -and $healthPayload) {
    Write-StatusLine 'Admin Dashboard (:3100)' 'CONNECTED' 'Green' "http://localhost:3100 -> API: $adminApiUrl"
  } elseif ($adminHttpOk) {
    Write-StatusLine 'Admin Dashboard (:3100)' 'DEGRADED' 'Yellow' "UI up at http://localhost:3100, but Backend ($adminApiUrl) is DOWN"
  } else {
    Write-StatusLine 'Admin Dashboard (:3100)' 'NOT CONNECTED' 'Red' 'Not listening on http://localhost:3100'
  }

  # Flutter Application API connectivity
  $flutterApiUrl = Get-FlutterApiUrl
  $flutterEndpointOk = $false
  $flutterDetail = ''
  if ($healthPayload) {
    try {
      $articlesRes = Invoke-RestMethod -Uri 'http://localhost:5100/api/v1/articles?page=1&limit=1' -TimeoutSec 5 -ErrorAction Stop
      $flutterEndpointOk = $true
      $total = $null
      if ($articlesRes.data -and $null -ne $articlesRes.data.total) {
        $total = $articlesRes.data.total
      }
      if ($null -ne $total) {
        $flutterDetail = "API ready (/api/v1/articles returned total=$total) | App default: $flutterApiUrl"
      } else {
        $flutterDetail = "API ready (/api/v1/articles responded) | App default: $flutterApiUrl"
      }
    } catch {
      $flutterDetail = "Backend reachable on :5100, but /api/v1/articles failed: $($_.Exception.Message)"
    }
  } else {
    $flutterDetail = "Backend (:5100) is NOT running; app cannot connect ($flutterApiUrl)"
  }

  if ($flutterEndpointOk -and $dbCheck -eq 'ok') {
    Write-StatusLine 'Flutter App API' 'CONNECTED' 'Green' $flutterDetail
  } elseif ($flutterEndpointOk) {
    Write-StatusLine 'Flutter App API' 'DEGRADED' 'Yellow' $flutterDetail
  } else {
    Write-StatusLine 'Flutter App API' 'NOT CONNECTED' 'Red' $flutterDetail
  }

  $lanIp = Get-LanIp
  Write-Host ''
  Write-Host '  Quick Commands & URLs:' -ForegroundColor Cyan
  Write-Host '    Admin Dashboard : http://localhost:3100' -ForegroundColor White
  Write-Host '    Swagger API Docs: http://localhost:5100/api/v1/docs' -ForegroundColor White
  Write-Host '    Flutter Emulator: cd flutter_app && flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5100/api/v1' -ForegroundColor White
  Write-Host "    Flutter Device  : cd flutter_app && flutter run --dart-define=API_BASE_URL=http://${lanIp}:5100/api/v1" -ForegroundColor White
  if (Test-Path $LogsDir) {
    Write-Host "    Logs folder     : $LogsDir" -ForegroundColor DarkGray
  }
  Write-Host '    Re-check status : .\start-all.bat -StatusOnly' -ForegroundColor DarkGray
  Write-Host '    Stop services   : .\start-all.bat -Stop' -ForegroundColor DarkGray
  Write-Host '============================================================' -ForegroundColor DarkCyan
  Write-Host ''
}

if ($Stop) {
  Stop-Services
  exit 0
}

if (-not $StatusOnly) {
  Write-Header 'Starting Aditya Media Backend & Admin Dashboard'
  Ensure-EnvFiles
  Ensure-Dependencies
  Ensure-Infra
  Start-Services
}

Show-StatusReport
