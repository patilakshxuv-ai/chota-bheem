#!/bin/bash
# ToonMela Arena — One-Click Startup Script

echo "=========================================================="
echo "🦚 Starting ToonMela Indian Cartoon Multiplayer Platform"
echo "=========================================================="

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
  echo "📦 Installing npm dependencies..."
  npm install
fi

# Build production bundle if dist does not exist
if [ ! -d "dist" ]; then
  echo "🔨 Building frontend production assets..."
  npm run build
fi

echo "🚀 Starting server at http://localhost:3001..."
echo "🎮 Gully Cricket, Laddoo Dash, Battle Arena, Kart Racing ready!"
node server/index.js
