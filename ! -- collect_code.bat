@echo off
chcp 65001 >nul
setlocal

rem --- Папка для бэкапов ---
set "BACKUP_DIR=%~dp0backup"
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

rem --- Метка даты и времени (2026-11-29_19-05-42) ---
for /f "tokens=1-3 delims=." %%a in ("%date%") do set "D=%%c-%%b-%%a"
set "T=%time:~0,8%"
set "T=%T::=-%"
set "STAMP=%D%_%T: =0%"

set "OUT=%BACKUP_DIR%\all_text_%STAMP%.txt"

if exist "%OUT%" del "%OUT%"

for /r . %%f in (*.js *.html *.css *.json *.txt *.md) do (
    echo %%~ff | findstr /i /c:"\\backup\\" /c:"— копия\\" >nul || (
        echo ====================================== start %%~nxf ====================================== >> "%OUT%"
        echo FILE: %%~ff >> "%OUT%"
        type "%%f" >> "%OUT%"
        echo(>> "%OUT%"
        echo ====================================== end %%~nxf ====================================== >> "%OUT%"
        echo(>> "%OUT%"
    )
)

echo.
echo Done. Output: "%OUT%"
pause
