@echo off
setlocal
set ROOT_DIR=%~dp0..
set PORT=8080
set URL=http://localhost:%PORT%

:: Verificar si el backend ya esta escuchando en el puerto 8080
powershell -NoProfile -Command "if (Test-NetConnection -ComputerName localhost -Port %PORT% -InformationLevel Quiet) { exit 0 } else { exit 1 }"
if %errorlevel% neq 0 (
    :: Usar javaw.exe para ejecutar el backend 100% en segundo plano SIN ventana de terminal
    pushd "%ROOT_DIR%"
    start "" javaw -jar target\libreria-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod
    popd
    powershell -NoProfile -Command "for ($i=0; $i -lt 30; $i++) { if (Test-NetConnection -ComputerName localhost -Port %PORT% -InformationLevel Quiet) { exit 0 }; Start-Sleep -Seconds 1 }; exit 1"
)

:: Abrir en modo ventana limpia (app de escritorio) con Edge o Chrome
where msedge >nul 2>&1
if %errorlevel% equ 0 (
    start "" msedge --app=%URL%
    exit /b 0
)

where chrome >nul 2>&1
if %errorlevel% equ 0 (
    start "" chrome --app=%URL%
    exit /b 0
)

:: Fallback navegador predeterminado
start "" %URL%
endlocal
