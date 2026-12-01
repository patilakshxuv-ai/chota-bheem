@echo off
echo ==========================================================
echo 🦚 Starting ToonMela Indian Cartoon Multiplayer Platform
echo ==========================================================

if not exist node_modules (
  echo 📦 Installing npm dependencies...
  call npm install
)

if not exist dist (
  echo 🔨 Building frontend production assets...
  call npm run build
)

echo 🚀 Starting server at http://localhost:3001...
node server/index.js
pause
