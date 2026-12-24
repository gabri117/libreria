@echo off
setlocal
echo Deteniendo servidor POS Libreria Maria y Jose...
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*libreria-0.0.1-SNAPSHOT.jar*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; Write-Host ('Proceso detenido PID ' + $_.ProcessId) }"
echo Listo.
timeout /t 2 >nul
endlocal
