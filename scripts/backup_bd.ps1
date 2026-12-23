# =====================================================
# Backup Diario Automático de PostgreSQL (pg_dump)
# Uso: .\scripts\backup_bd.ps1 [-BackupDir "C:\Backups\Libreria"] [-RetentionDays 30]
# =====================================================
param(
    [string]$BackupDir = "",
    [int]$RetentionDays = 30
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $RootDir ".env"

if (-not $BackupDir) {
    $BackupDir = Join-Path $RootDir "backups"
}

if (-not (Test-Path $EnvFile)) {
    throw "No se encontró el archivo .env en $EnvFile"
}

# Leer variables desde .env
$EnvVars = @{}
Get-Content $EnvFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
        $parts = $line.Split("=", 2)
        $EnvVars[$parts[0].Trim()] = $parts[1].Trim()
    }
}

$DbUrl = $EnvVars["DB_URL"]
$DbUser = $EnvVars["DB_USER"]
$DbPassword = $EnvVars["DB_PASSWORD"]

# Extraer host, puerto y nombre de BD desde jdbc:postgresql://host:port/dbname
if ($DbUrl -match "jdbc:postgresql://([^:/]+):?(\d+)?/([^\?]+)") {
    $DbHost = $Matches[1]
    $DbPort = if ($Matches[2]) { $Matches[2] } else { "5432" }
    $DbName = $Matches[3]
} else {
    throw "Formato de DB_URL inválido en .env: $DbUrl"
}

if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

$Timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$OutputFile = Join-Path $BackupDir "backup_${DbName}_${Timestamp}.sql"

$pgDumpCmd = Get-Command pg_dump -ErrorAction SilentlyContinue
$PgDumpExe = if ($pgDumpCmd) { $pgDumpCmd.Source } else { $null }
if (-not $PgDumpExe -and (Test-Path "C:\Program Files\PostgreSQL")) {
    $found = Get-ChildItem -Path "C:\Program Files\PostgreSQL" -Directory |
        Sort-Object Name -Descending |
        ForEach-Object { Join-Path $_.FullName "bin\pg_dump.exe" } |
        Where-Object { Test-Path $_ } |
        Select-Object -First 1
    $PgDumpExe = $found
}
if (-not $PgDumpExe) {
    throw "No se encontró pg_dump.exe en el PATH ni en C:\Program Files\PostgreSQL\*\bin"
}

$env:PGPASSWORD = $DbPassword
try {
    & $PgDumpExe -h $DbHost -p $DbPort -U $DbUser -d $DbName -F p -f $OutputFile
    Write-Host "Backup generado correctamente: $OutputFile" -ForegroundColor Green
} finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

# Limpiar backups antiguos
$CutoffDate = (Get-Date).AddDays(-$RetentionDays)
Get-ChildItem -Path $BackupDir -Filter "backup_${DbName}_*.sql" |
    Where-Object { $_.LastWriteTime -lt $CutoffDate } |
    ForEach-Object {
        Remove-Item $_.FullName -Force
        Write-Host "Backup antiguo eliminado: $($_.Name)" -ForegroundColor Yellow
    }
