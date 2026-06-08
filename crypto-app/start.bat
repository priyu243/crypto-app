@echo off
echo Starting CryptoLens Backend...
cd backend
python -m venv venv 2>NUL
call venv\Scripts\activate
pip install -r requirements.txt -q
start "Backend" cmd /k "uvicorn main:app --reload --port 8000"

echo Starting CryptoLens Frontend...
cd ..\frontend
call npm install --silent
start "Frontend" cmd /k "npm start"

echo.
echo   Backend : http://localhost:8000
echo   Frontend: http://localhost:3000
echo   API Docs: http://localhost:8000/docs
echo.
pause
