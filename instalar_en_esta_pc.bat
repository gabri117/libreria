@echo off
setlocal
title Instalador - POS Libreria Maria y Jose
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\instalar_en_esta_pc.ps1"
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] La instalacion se detuvo con errores. Revisa el mensaje anterior.
    pause
    exit /b %errorlevel%
)
echo.
pause
endlocal
