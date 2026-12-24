# ==============================================================================
# Instalador 1-Clic para PC Local Windows - Sistema POS Librería María y José
# Requisitos previos en la PC: Java 21 (JDK/JRE) y PostgreSQL 15+ instalados.
# Seguro para reinstalaciones: NO borra bases de datos existentes.
# ==============================================================================
$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
$JarPath = Join-Path $RootDir "target\libreria-0.0.1-SNAPSHOT.jar"
$EnvPath = Join-Path $RootDir ".env"

function Write-Step($msg) {
    Write-Host "`n==> $msg" -ForegroundColor Cyan
}

function Find-PostgresBin {
    $psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
    if ($psqlCmd) {
        return Split-Path -Parent $psqlCmd.Source
    }
    $pgRoot = "C:\Program Files\PostgreSQL"
    if (Test-Path $pgRoot) {
        $versions = Get-ChildItem -Path $pgRoot -Directory | Sort-Object Name -Descending
        foreach ($v in $versions) {
            $binDir = Join-Path $v.FullName "bin"
            if (Test-Path (Join-Path $binDir "psql.exe")) {
                return $binDir
            }
        }
    }
    return $null
}

function Read-EnvFile([string]$path) {
    $map = @{}
    if (-not (Test-Path $path)) { return $map }
    Get-Content $path | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $map[$parts[0].Trim()] = $parts[1].Trim()
        }
    }
    return $map
}

function New-RandomBase64Key([int]$bytesLength = 32) {
    $bytes = New-Object byte[] $bytesLength
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
    } finally {
        $rng.Dispose()
    }
    return [Convert]::ToBase64String($bytes)
}

function New-RandomPassword([int]$length = 20) {
    $chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    $bytes = New-Object byte[] $length
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
    } finally {
        $rng.Dispose()
    }
    return -join ($bytes | ForEach-Object { $chars[$_ % $chars.Length] })
}

Write-Host "==========================================================" -ForegroundColor Blue
Write-Host "   INSTALADOR LOCAL - POS LIBRERIA MARIA Y JOSE (v1.0)    " -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Blue

# 1. Verificar JAR empaquetado
Write-Step "1/7 Verificando paquete compilado (.jar)..."
if (-not (Test-Path $JarPath)) {
    throw "No se encontro '$JarPath'. Primero ejecuta .\scripts\empaquetar_produccion.ps1 en tu PC de desarrollo y copia la carpeta completa."
}
Write-Host "    OK: $JarPath" -ForegroundColor Green

# 2. Verificar Java 21 (usando cmd /c para evitar NativeCommandError en PowerShell 5.1)
Write-Step "2/7 Verificando Java 21..."
$javaExe = Get-Command java -ErrorAction SilentlyContinue
if (-not $javaExe) {
    throw "Java no esta instalado o no esta en el PATH. Instala Eclipse Temurin JDK/JRE 21 primero."
}
$javaVerOut = (cmd /c "java -version 2>&1" | Select-Object -First 1)
if ("$javaVerOut" -notmatch '"21\.') {
    Write-Host "    Advertencia: se detecto '$javaVerOut'. Se recomienda Java 21." -ForegroundColor Yellow
} else {
    Write-Host "    OK: $javaVerOut" -ForegroundColor Green
}

# 3. Verificar PostgreSQL
Write-Step "3/7 Verificando PostgreSQL (psql y pg_dump)..."
$pgBin = Find-PostgresBin
if (-not $pgBin) {
    throw "No se encontro PostgreSQL (psql.exe). Instala PostgreSQL 15+ antes de continuar."
}
$psqlExe = Join-Path $pgBin "psql.exe"
$env:PATH = "$pgBin;$env:PATH"
Write-Host "    OK: PostgreSQL encontrado en $pgBin" -ForegroundColor Green

# 4. Solicitar datos minimos al usuario
Write-Step "4/7 Configuracion inicial..."
$pgAdminPass = Read-Host "Ingresa la contrasena del usuario 'postgres' de PostgreSQL"
if (-not $pgAdminPass) {
    throw "La contrasena de 'postgres' es requerida para crear/verificar la base de datos."
}

$dbName = "bd_libreria"
$dbUser = "user_libreria"
$dbPass = ""
$usarEnvExistente = $false

if (Test-Path $EnvPath) {
    $resp = Read-Host "Ya existe un archivo .env en esta carpeta. Deseas conservarlo? (S/N) [S]"
    if (-not $resp -or $resp -match '^[SsYy]') {
        $usarEnvExistente = $true
        $envMap = Read-EnvFile $EnvPath
        if ($envMap["DB_USER"]) { $dbUser = $envMap["DB_USER"] }
        if ($envMap["DB_PASSWORD"]) { $dbPass = $envMap["DB_PASSWORD"] }
        Write-Host "    Se conservara el .env existente (usuario BD: $dbUser)." -ForegroundColor Green
    }
}

if (-not $usarEnvExistente) {
    $inputDbPass = Read-Host "Contrasena para el usuario de BD '$dbUser' (Enter para generar una segura automaticamente)"
    $dbPass = if ($inputDbPass) { $inputDbPass } else { New-RandomPassword 20 }
}

$adminPosPass = Read-Host "Contrasena para iniciar sesion como 'administradorLB' en el POS (Enter = Admin1234!)"
if (-not $adminPosPass) {
    $adminPosPass = "Admin1234!"
}

$backupDir = Read-Host "Carpeta para backups diarios automaticos [C:\Backups_Libreria]"
if (-not $backupDir) {
    $backupDir = "C:\Backups_Libreria"
}

# 5. Crear usuario y base de datos en PostgreSQL (idempotente, NO borra datos existentes)
Write-Step "5/7 Preparando base de datos '$dbName' en PostgreSQL..."
$env:PGPASSWORD = $pgAdminPass
$prevEap = $ErrorActionPreference
$ErrorActionPreference = "Continue"
try {
    if ($dbPass) {
        $escapedDbPass = $dbPass.Replace("'", "''")
        $sqlUser = "DO `$`$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '$dbUser') THEN CREATE USER $dbUser WITH PASSWORD '$escapedDbPass'; ELSE ALTER USER $dbUser WITH PASSWORD '$escapedDbPass'; END IF; END `$`$;"
        & $psqlExe -h localhost -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c $sqlUser | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw "Error al conectar con PostgreSQL como 'postgres'. Verifica que la contrasena de 'postgres' sea correcta y el servicio este activo."
        }
    }

    $dbExistsRaw = & $psqlExe -h localhost -p 5432 -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$dbName'"
    if ($LASTEXITCODE -ne 0) {
        throw "Error consultando bases de datos en PostgreSQL."
    }
    $dbExists = ("$dbExistsRaw").Trim()

    if ($dbExists -ne "1") {
        & $psqlExe -h localhost -p 5432 -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE $dbName OWNER $dbUser;" | Out-Null
        if ($LASTEXITCODE -ne 0) {
            throw "No se pudo crear la base de datos '$dbName'."
        }
        Write-Host "    Base de datos '$dbName' creada correctamente." -ForegroundColor Green
    } else {
        Write-Host "    La base de datos '$dbName' ya existe (datos conservados intactos)." -ForegroundColor Green
    }
} finally {
    $ErrorActionPreference = $prevEap
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

# 6. Generar .env (si no se conservo el anterior)
if (-not $usarEnvExistente) {
    Write-Step "6/7 Generando archivo .env de produccion..."
    $jwtSecret = New-RandomBase64Key 32
    $envContent = @"
SPRING_PROFILES_ACTIVE=prod
DB_URL=jdbc:postgresql://localhost:5432/$dbName
DB_USER=$dbUser
DB_PASSWORD=$dbPass
JWT_SECRET=$jwtSecret
JWT_EXPIRATION=86400000
CORS_ALLOWED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080
"@
    # Escribir UTF-8 SIN BOM (dotenv-java falla si .env tiene BOM de PowerShell 5.1)
    [System.IO.File]::WriteAllText($EnvPath, $envContent, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "    Archivo .env creado con JWT_SECRET Base64 seguro." -ForegroundColor Green
} else {
    Write-Step "6/7 Usando archivo .env existente..."
}

# 7. Acceso directo de escritorio + tarea programada de backup diario
Write-Step "7/7 Creando acceso directo en el Escritorio y backup diario..."
& (Join-Path $PSScriptRoot "crear_acceso_directo.ps1")

if (-not (Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
}

try {
    $backupScript = Join-Path $PSScriptRoot "backup_bd.ps1"
    $taskAction = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$backupScript`" -BackupDir `"$backupDir`""
    cmd /c "schtasks /Create /F /SC DAILY /ST 20:00 /TN `"POS-Libreria-Backup-Diario`" /TR `"$taskAction`"" | Out-Null
    Write-Host "    Backup diario programado a las 8:00 PM en: $backupDir" -ForegroundColor Green
} catch {
    Write-Host "    Aviso: no se pudo registrar la tarea programada automaticamente (puedes crearla manualmente luego)." -ForegroundColor Yellow
}

# Arrancar el sistema en segundo plano sin ventana (javaw) para que Flyway cree/actualice tablas
Write-Host "`nIniciando el sistema por primera vez..." -ForegroundColor Cyan
Start-Process -FilePath "javaw" -ArgumentList "-jar", "target\libreria-0.0.1-SNAPSHOT.jar", "--spring.profiles.active=prod" -WorkingDirectory $RootDir

$ready = $false
for ($i = 0; $i -lt 45; $i++) {
    if (Test-NetConnection -ComputerName localhost -Port 8080 -InformationLevel Quiet) {
        $ready = $true
        break
    }
    Start-Sleep -Seconds 1
}

if (-not $ready) {
    Write-Host "El servidor tardo mas de 45s en responder. Revisa logs\libreria.log para detalles." -ForegroundColor Yellow
} else {
    if ($adminPosPass) {
        $env:PGPASSWORD = $pgAdminPass
        $prevEap2 = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            $escapedAdminPass = $adminPosPass.Replace("'", "''")
            $sqlAdmin = "CREATE EXTENSION IF NOT EXISTS pgcrypto; UPDATE Usuarios SET password_hash = crypt('$escapedAdminPass', gen_salt('bf', 12)), activo = TRUE WHERE username = 'administradorLB';"
            & $psqlExe -h localhost -p 5432 -U postgres -d $dbName -v ON_ERROR_STOP=1 -c $sqlAdmin | Out-Null
            if ($LASTEXITCODE -eq 0) {
                Write-Host "Contrasena de 'administradorLB' configurada correctamente." -ForegroundColor Green
            } else {
                Write-Host "Aviso: no se pudo actualizar la contrasena de administradorLB automaticamente." -ForegroundColor Yellow
            }
        } finally {
            $ErrorActionPreference = $prevEap2
            Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
        }
    }

    Write-Host "`n==========================================================" -ForegroundColor Green
    Write-Host "   INSTALACION COMPLETADA CON EXITO                       " -ForegroundColor Green
    Write-Host "   URL:      http://localhost:8080                        " -ForegroundColor White
    Write-Host "   Usuario:  administradorLB                              " -ForegroundColor White
    if ($adminPosPass) {
        Write-Host "   Clave:    $adminPosPass" -ForegroundColor White
    }
    Write-Host "   Icono creado en el Escritorio: POS Libreria Maria y Jose" -ForegroundColor White
    Write-Host "==========================================================" -ForegroundColor Green

    # Abrir ventana modo escritorio
    $edge = Get-Command msedge -ErrorAction SilentlyContinue
    if ($edge) {
        Start-Process msedge "--app=http://localhost:8080"
    } else {
        Start-Process "http://localhost:8080"
    }
}
