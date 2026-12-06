@echo off
chcp 65001 >nul
title Flower Shop AI - Khoi dong he thong

echo ========================================================
echo         HE THONG BAN HOA THONG MINH AI (FLOWER SHOP AI)
echo ========================================================
echo.

:: 1. Kiem tra thu muc
if not exist "%~dp0backend" (
    echo [LOI] Khong tim thay thu muc backend!
    pause
    exit /b
)

if not exist "%~dp0frontend" (
    echo [LOI] Khong tim thay thu muc frontend!
    pause
    exit /b
)

:: 2. Khoi dong Backend (FastAPI)
echo [1/3] Dang khoi dong Backend (FastAPI tai http://127.0.0.1:8000)...
start "FlowerShop - Backend API" cmd /k "title Backend API && cd /d "%~dp0backend" && .\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

:: 3. Khoi dong Frontend (React Vite)
echo [2/3] Dang khoi dong Frontend (React Vite)...
start "FlowerShop - Frontend Web" cmd /k "title Frontend Web && cd /d "%~dp0frontend" && npm run dev"

:: 4. Cho khoang 3 giay de server khoi tao xong roi mo trinh duyet
echo [3/3] Dang cho he thong san sang...
ping 127.0.0.1 -n 4 >nul
echo Mo trinh duyet giao dien web...
start http://localhost:5173

echo.
echo ========================================================
echo   [OK] Da bat xong ca Backend va Frontend!
echo   - Giao dien Web: http://localhost:5173
echo   - Tai lieu API:  http://127.0.0.1:8000/docs
echo   - De dung he thong, dong 2 cua so cmd hoac chay stop.bat
echo ========================================================
echo.
pause
