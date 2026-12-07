@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Prvi put: instaliram sve sto aplikaciji treba. Sacekajte malo...
  call npm install
  if errorlevel 1 (
    echo Instalacija nije uspela.
    pause
    exit /b 1
  )
)
echo Otvaram LOTA atelje. Ostavite ovaj prozor otvoren dok radite.
start "" http://localhost:8080
call npm run dev -- --host 127.0.0.1 --port 8080
pause
