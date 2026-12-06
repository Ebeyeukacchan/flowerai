@echo off
chcp 65001 >nul
title Flower Shop AI - Dung he thong

echo ========================================================
echo             DANG DUNG HE THONG FLOWER SHOP AI
echo ========================================================
echo.

echo Dang tat cac tien trinh tren port 8000 (Backend) va 5173 (Frontend)...

for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000" ^| findstr "LISTENING"') do (
    echo Tat Backend PID: %%a
    taskkill /F /PID %%a >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5173" ^| findstr "LISTENING"') do (
    echo Tat Frontend PID: %%a
    taskkill /F /PID %%a >nul 2>&1
)

echo.
echo [OK] Da tat Backend va Frontend thanh cong!
echo ========================================================
pause
