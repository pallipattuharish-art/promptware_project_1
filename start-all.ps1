# Unified Single-Port Local Runner (http://localhost:8000/)
Write-Host "Building Frontend and Admin bundles..." -ForegroundColor Cyan
Push-Location frontend
npm.cmd run build
Pop-Location

Push-Location admin
npm.cmd run build
Pop-Location

Write-Host "Starting unified Emergency Management server at http://localhost:8000/ ..." -ForegroundColor Green
Write-Host "  - Main App:    http://localhost:8000/"
Write-Host "  - Admin App:   http://localhost:8000/admin"
Write-Host "  - API Docs:    http://localhost:8000/docs"
Push-Location backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
Pop-Location
