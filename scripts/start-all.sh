#!/usr/bin/env bash
set -e

echo "=== Starting EIP-8004 Full Stack ==="

# Start subgraph in background
echo "[1/2] Starting subgraph..."
"$(dirname "$0")/start-subgraph.sh" &
SUBGRAPH_PID=$!

# Start frontend
echo "[2/2] Starting frontend..."
"$(dirname "$0")/start-frontend.sh" &
FRONTEND_PID=$!

echo ""
echo "========================================"
echo "Services started:"
echo "  Frontend:   http://localhost:5173"
echo "  GraphiQL:   http://localhost:8000/subgraphs/name/eip8004-subgraph"
echo ""
echo "Press Ctrl+C to stop all services"
echo "========================================"

# Wait for both
trap "kill $SUBGRAPH_PID $FRONTEND_PID 2>/dev/null; docker compose -f $(dirname "$0")/../subgraph/docker-compose.yml down; exit" INT TERM
wait
