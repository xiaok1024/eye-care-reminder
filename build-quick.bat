@echo off
chcp 65001 >nul
echo ============================================
echo Quick Build (Portable Only)
echo ============================================
echo.

echo Cleaning old build files...
if exist dist (
    timeout /t 2 /nobreak >nul
    rmdir /s /q dist
    timeout /t 1 /nobreak >nul
)

echo Starting portable build...
set CSC_IDENTITY_AUTO_DISCOVERY=false
call npx electron-builder --win portable --config.win.sign=null

echo.
if exist dist\*.exe (
    echo ============================================
    echo Build Success!
    echo ============================================
    echo.
    dir dist\*.exe /B
    echo.
    echo Files located in dist directory
    echo.
) else (
    echo ============================================
    echo Build Failed, please check errors
    echo ============================================
)

pause
