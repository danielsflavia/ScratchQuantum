#!/usr/bin/env bash
# ScratchQuantum: start everything with one command.
#   ./start.sh
# Starts the quantum server (Flask + Qiskit Aer) on port 5000 and the Scratch editor
# on http://localhost:8601. Press Ctrl+C once to stop both.

ROOT="$(cd "$(dirname "$0")" && pwd)"
SERVER="$ROOT/quantum-server"
GUI="$ROOT/scratch-gui-develop"

if ! command -v python3 >/dev/null 2>&1; then echo "python3 not found. Install it from python.org first."; exit 1; fi
if ! command -v npm >/dev/null 2>&1; then echo "npm not found. Install Node.js first."; exit 1; fi

# 1) Python environment (first run only)
if [ ! -x "$SERVER/venv/bin/python" ]; then
    echo "First run: creating the Python environment (about a minute)..."
    python3 -m venv "$SERVER/venv" || exit 1
    "$SERVER/venv/bin/pip" install -r "$SERVER/requirements.txt" || exit 1
fi

# 2) Editor dependencies (first run only)
if [ ! -d "$GUI/node_modules" ]; then
    echo "First run: installing editor packages (a few minutes)..."
    (cd "$GUI" && npm install) || exit 1
fi

# 3) Make sure port 5000 is free
if lsof -ti :5000 >/dev/null 2>&1; then
    echo "Port 5000 is already in use (an old server is still running)."
    echo "Stop it with:  lsof -ti :5000 | xargs kill   then run ./start.sh again."
    exit 1
fi

# 4) Start the quantum server in the background, the editor in the foreground
"$SERVER/venv/bin/python" "$SERVER/server.py" &
SERVER_PID=$!
trap 'echo; echo "Stopping the quantum server..."; kill $SERVER_PID 2>/dev/null' EXIT
sleep 2
if ! kill -0 $SERVER_PID 2>/dev/null; then echo "The quantum server did not start. See the messages above."; exit 1; fi

echo
echo "Quantum server:  http://127.0.0.1:5000"
echo "Editor:          http://localhost:8601   (ready when the build finishes)"
echo "Lesson link:     http://localhost:8601/?game=quantum_tutorial_1"
echo
cd "$GUI" && npm start
