#!/usr/bin/env bash
# ClipGenius AI - Startup Script

set -e
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

echo "================================================"
echo "🚀 Starting ClipGenius AI (v1.0)"
echo "   Long Video to Viral Shorts Generator"
echo "================================================"

cd "$BACKEND_DIR"

if [ ! -d "venv" ]; then
    echo "📦 Initializing Python virtual environment..."
    python3 -m venv venv
    ./venv/bin/pip install --upgrade pip
    ./venv/bin/pip install fastapi uvicorn python-multipart pydantic
fi

echo "⚡ Starting FastAPI Engine on http://localhost:8000..."
echo "⚡ Starting Vite Frontend on  http://localhost:5173..."
echo ""
echo "📱 Local Web App:     http://localhost:5173"
echo "🌐 Unified API & App: http://localhost:8000"
echo "📖 Swagger API Docs:  http://localhost:8000/docs"
echo "================================================"

# Start backend in background
PYTHONPATH=. ./venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# Start frontend in background
cd "$FRONTEND_DIR"
npx vite --host 0.0.0.0 --port 5173 &
FRONTEND_PID=$!

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM

wait
