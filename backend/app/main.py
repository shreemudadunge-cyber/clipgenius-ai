import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .database import init_db, get_db_connection
from .api import projects, clips, exports


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="ClipGenius AI Engine",
    version="1.0.0",
    description="Automated Long Video to Viral Shorts Generator Engine",
    lifespan=lifespan,
)

ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
    ).split(",")
    if origin.strip()
]

# Enable CORS for React/Vite development
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ClipGenius AI",
        "version": "1.0.0"
    }

# Include REST Routers
app.include_router(projects.router)
app.include_router(clips.router)
app.include_router(exports.router)

# Media streaming endpoints
@app.get("/api/v1/media/video/{project_id}")
def stream_original_video(project_id: str):
    conn = get_db_connection()
    project = conn.execute("SELECT original_video_path FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    if not project or not project["original_video_path"] or not os.path.exists(project["original_video_path"]):
        raise HTTPException(status_code=404, detail="Video file not found")

    return FileResponse(project["original_video_path"], media_type="video/mp4")

@app.get("/api/v1/media/clip/{clip_id}")
def stream_rendered_clip(clip_id: str):
    conn = get_db_connection()
    clip = conn.execute("SELECT output_path FROM clips WHERE id = ?", (clip_id,)).fetchone()
    conn.close()

    if not clip or not clip["output_path"] or not os.path.exists(clip["output_path"]):
        raise HTTPException(status_code=404, detail="Clip render not found or pending")

    return FileResponse(clip["output_path"], media_type="video/mp4")

# System info & public access URL endpoint
@app.get("/api/v1/system/public-url")
def get_public_url():
    url_file = Path(__file__).resolve().parent.parent.parent / "PUBLIC_URL.txt"
    if url_file.exists():
        url = url_file.read_text().strip()
        if url:
            return {"public_url": url, "available": True}

    # Fallback to checking tunnel.log
    log_file = Path(__file__).resolve().parent.parent.parent / "tunnel.log"
    if log_file.exists():
        import re
        txt = log_file.read_text()
        matches = re.findall(r'https://[a-zA-Z0-9]+\.lhr\.life', txt)
        if matches:
            return {"public_url": matches[-1], "available": True}

    return {"public_url": "http://localhost:8000", "available": False}

# Serve frontend build if dist directory exists
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        # Don't intercept API or docs routes
        if full_path.startswith("api") or full_path.startswith("docs") or full_path.startswith("openapi.json"):
            raise HTTPException(status_code=404, detail="Not Found")
        
        index_file = FRONTEND_DIST / "index.html"
        if index_file.exists():
            return FileResponse(str(index_file))
        raise HTTPException(status_code=404, detail="Frontend build index not found")
