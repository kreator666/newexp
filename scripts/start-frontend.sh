#!/usr/bin/env bash
set -e

echo "=== Starting EIP-8004 Frontend ==="
cd "$(dirname "$0")/../frontend"

if [ ! -d "node_modules" ]; then
  echo "Installing frontend dependencies..."
  npm install
fi

echo "Starting Vite dev server..."
npm run dev
