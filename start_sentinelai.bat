@echo off
echo ==========================================
echo    STARTING SENTINEL AI HACKATHON DEMO
echo ==========================================
echo.
echo Launching ML Service on port 5001...
start cmd /k "cd ml-service && title ML-Service && python app.py"

echo Launching Backend Node Server on port 5000...
start cmd /k "cd backend && title Backend && npm start"

echo Launching Frontend React App on port 3000...
start cmd /k "cd frontend && title Frontend && npm start"

echo.
echo All services have been instructed to launch.
echo Waiting for frontend to open in your browser...
echo You can close this window now. (Do NOT close the popup terminal windows)
pause
