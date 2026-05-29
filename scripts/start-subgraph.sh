#!/usr/bin/env bash
set -e

echo "=== Starting EIP-8004 Subgraph (Local) ==="
cd "$(dirname "$0")/../subgraph"

if [ ! -d "node_modules" ]; then
  echo "Installing subgraph dependencies..."
  npm install
fi

# Check if graph-node docker is running
if ! docker compose ps | grep -q "graph-node"; then
  echo "Starting local graph-node (docker-compose)..."
  docker compose up -d
  echo "Waiting for graph-node to be ready (15s)..."
  sleep 15
else
  echo "Local graph-node already running."
fi

echo "Generating subgraph code..."
npm run codegen

echo "Building subgraph..."
npm run build

echo "Creating subgraph (if not exists)..."
npm run create-local 2>/dev/null || true

echo "Deploying subgraph locally..."
npm run deploy-local

echo ""
echo "Subgraph deployed! GraphiQL: http://localhost:8000/subgraphs/name/eip8004-subgraph"
