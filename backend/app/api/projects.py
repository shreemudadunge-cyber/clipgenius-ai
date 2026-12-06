import os
import json
import uuid
import shutil
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, HTTPException, UploadFile, File, BackgroundTasks

from ..database import get_db_connection
from ..schemas import ProjectCreate, ProjectUpdate, ProjectResponse, AnalysisStartRequest, JobStatusResponse, UrlImportRequest
from ..services.pipeline_worker import process_video_analysis_pipeline
from ..services.media_processor import probe_video
from ..services.url_downloader import download_video_from_url

router = APIRouter(prefix="/api/v1/projects", tags=["Projects"])
DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"

@router.get("", response_model=List[ProjectResponse])
def list_projects():
    conn = get_db_connection()
    rows = conn.execute("""
        SELECT p.*, COUNT(c.id) as clips_count
        FROM projects p
        LEFT JOIN clips c ON p.id = c.project_id
        GROUP BY p.id
        ORDER BY p.created_at DESC
    """).fetchall()
    conn.close()

    result = []
    for r in rows:
        cats = []
        try:
            cats = json.loads(r["categories"]) if r["categories"] else []
        except Exception:
            cats = []
        result.append(ProjectResponse(
            id=r["id"],
            user_id=r["user_id"],
            title=r["title"],
            original_video_path=r["original_video_path"],
            duration_seconds=r["duration_seconds"] or 0.0,
            resolution=r["resolution"] or "1920x1080",
            file_size_bytes=r["file_size_bytes"] or 0,
            language=r["language"] or "auto",
            target_duration=r["target_duration"] or "30-45",
            categories=cats,
            status=r["status"] or "pending",
            created_at=str(r["created_at"]),
            clips_count=r["clips_count"]
        ))
    return result

@router.post("", response_model=ProjectResponse)
def create_project(data: ProjectCreate):
    project_id = str(uuid.uuid4())[:8]
    conn = get_db_connection()
    with conn:
        conn.execute("""
            INSERT INTO projects (id, title, language, target_duration, categories, status)
            VALUES (?, ?, ?, ?, ?, 'pending')
        """, (
            project_id,
            data.title,
            data.language,
            data.target_duration,
            json.dumps(data.categories or ["Comedy", "Interesting", "Reactions"])
        ))
    conn.close()

    return ProjectResponse(
        id=project_id,
        user_id="default_user",
        title=data.title,
        original_video_path=None,
        duration_seconds=0.0,
        resolution="1920x1080",
        file_size_bytes=0,
        language=data.language or "auto",
        target_duration=data.target_duration or "30-45",
        categories=data.categories or ["Comedy", "Interesting", "Reactions"],
        status="pending",
        created_at="",
        clips_count=0
    )

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str):
    conn = get_db_connection()
    row = conn.execute("""
        SELECT p.*, COUNT(c.id) as clips_count
        FROM projects p
        LEFT JOIN clips c ON p.id = c.project_id
        WHERE p.id = ?
        GROUP BY p.id
    """, (project_id,)).fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Project not found")

    cats = []
    try:
        cats = json.loads(row["categories"]) if row["categories"] else []
    except Exception:
        pass

    return ProjectResponse(
        id=row["id"],
        user_id=row["user_id"],
        title=row["title"],
        original_video_path=row["original_video_path"],
        duration_seconds=row["duration_seconds"] or 0.0,
        resolution=row["resolution"] or "1920x1080",
        file_size_bytes=row["file_size_bytes"] or 0,
        language=row["language"] or "auto",
        target_duration=row["target_duration"] or "30-45",
        categories=cats,
        status=row["status"] or "pending",
        created_at=str(row["created_at"]),
        clips_count=row["clips_count"]
    )

@router.post("/{project_id}/upload")
async def upload_video(project_id: str, file: UploadFile = File(...)):
    conn = get_db_connection()
    project = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Validate file extension
    ext = Path(file.filename).suffix.lower()
    if ext not in [".mp4", ".mov", ".webm", ".mkv"]:
        raise HTTPException(status_code=400, detail="Unsupported video format. Please upload MP4, MOV, or WebM.")

    upload_dir = DATA_DIR / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    dest_path = str(upload_dir / f"{project_id}_{file.filename}")

    try:
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save upload: {str(e)}")

    # Probe uploaded video
    try:
        meta = probe_video(dest_path)
    except Exception as e:
        if os.path.exists(dest_path):
            os.remove(dest_path)
        raise HTTPException(status_code=400, detail=f"Video validation failed: {str(e)}")

    conn = get_db_connection()
    with conn:
        conn.execute("""
            UPDATE projects
            SET original_video_path = ?, duration_seconds = ?, resolution = ?, file_size_bytes = ?
            WHERE id = ?
        """, (dest_path, meta["duration"], meta["resolution"], meta["size_bytes"], project_id))
    conn.close()

    return {
        "status": "success",
        "message": "Video uploaded and verified successfully",
        "metadata": meta,
        "video_url": f"/api/v1/media/video/{project_id}"
    }

@router.post("/{project_id}/import-url")
def import_video_url(project_id: str, data: UrlImportRequest):
    conn = get_db_connection()
    project = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    upload_dir = DATA_DIR / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    dest_path = str(upload_dir / f"{project_id}_imported.mp4")

    try:
        download_info = download_video_from_url(data.url, dest_path)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to import video from link: {str(e)}")

    try:
        meta = probe_video(dest_path)
    except Exception as e:
        if os.path.exists(dest_path):
            os.remove(dest_path)
        raise HTTPException(status_code=400, detail=f"Imported video validation failed: {str(e)}")

    new_title = project["title"]
    if new_title == "Viral Video Project" or new_title == "Online Video Clip":
        new_title = download_info.get("title", new_title)

    conn = get_db_connection()
    with conn:
        conn.execute("""
            UPDATE projects
            SET title = ?, original_video_path = ?, duration_seconds = ?, resolution = ?, file_size_bytes = ?
            WHERE id = ?
        """, (new_title, dest_path, meta["duration"], meta["resolution"], meta["size_bytes"], project_id))
    conn.close()

    return {
        "status": "success",
        "message": "Video successfully imported from link",
        "metadata": meta,
        "title": new_title,
        "video_url": f"/api/v1/media/video/{project_id}"
    }

@router.post("/{project_id}/analyze")
def start_analysis(
    project_id: str,
    settings: AnalysisStartRequest,
    background_tasks: BackgroundTasks
):
    conn = get_db_connection()
    project = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if not project:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    if not project["original_video_path"] or not os.path.exists(project["original_video_path"]):
        conn.close()
        raise HTTPException(status_code=400, detail="Please upload a video before starting AI analysis.")

    job_id = str(uuid.uuid4())[:8]
    with conn:
        # Create a new job record
        conn.execute("""
            INSERT INTO jobs (id, project_id, job_type, progress, step_label, status)
            VALUES (?, ?, 'analysis', 5, 'Queued for processing', 'running')
        """, (job_id, project_id))

        # Update project status
        conn.execute("UPDATE projects SET status = 'processing' WHERE id = ?", (project_id,))
    conn.close()

    # Dispatch to background tasks
    background_tasks.add_task(
        process_video_analysis_pipeline,
        project_id=project_id,
        job_id=job_id,
        settings=settings.model_dump()
    )

    return {
        "status": "started",
        "job_id": job_id,
        "project_id": project_id,
        "message": "AI analysis started in background."
    }

@router.get("/{project_id}/status", response_model=JobStatusResponse)
def get_project_status(project_id: str):
    conn = get_db_connection()
    job = conn.execute("""
        SELECT * FROM jobs
        WHERE project_id = ?
        ORDER BY created_at DESC
        LIMIT 1
    """, (project_id,)).fetchone()
    conn.close()

    if not job:
        return JobStatusResponse(
            id="none",
            project_id=project_id,
            job_type="none",
            progress=0,
            step_label="No active job",
            status="pending",
            error_message=None,
            updated_at=""
        )

    return JobStatusResponse(
        id=job["id"],
        project_id=job["project_id"],
        job_type=job["job_type"],
        progress=job["progress"],
        step_label=job["step_label"],
        status=job["status"],
        error_message=job["error_message"],
        updated_at=str(job["updated_at"])
    )

@router.get("/{project_id}/clips")
def list_project_clips(project_id: str):
    conn = get_db_connection()
    rows = conn.execute("""
        SELECT * FROM clips
        WHERE project_id = ?
        ORDER BY engagement_score DESC
    """, (project_id,)).fetchall()
    conn.close()

    clips = []
    for r in rows:
        subs = []
        try:
            subs = json.loads(r["subtitles_data"]) if r["subtitles_data"] else []
        except Exception:
            subs = []
        clips.append({
            "id": r["id"],
            "project_id": r["project_id"],
            "start_seconds": r["start_seconds"],
            "end_seconds": r["end_seconds"],
            "duration": round(r["end_seconds"] - r["start_seconds"], 2),
            "category": r["category"],
            "transcript": r["transcript"],
            "title": r["title"],
            "hook": r["hook"],
            "engagement_score": r["engagement_score"],
            "confidence_score": r["confidence_score"],
            "explanation": r["explanation"],
            "render_status": r["render_status"],
            "output_path": r["output_path"],
            "crop_preset": r["crop_preset"],
            "subtitles_data": subs,
            "created_at": str(r["created_at"])
        })
    return clips

@router.delete("/{project_id}")
def delete_project(project_id: str):
    conn = get_db_connection()
    project = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if not project:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    # Delete video file and associated media
    if project["original_video_path"] and os.path.exists(project["original_video_path"]):
        try:
            os.remove(project["original_video_path"])
        except Exception:
            pass

    # Clean up audio and transcript if present
    upload_dir = DATA_DIR / "uploads"
    for p in upload_dir.glob(f"{project_id}*"):
        try:
            if p.is_file():
                p.unlink()
        except Exception:
            pass

    with conn:
        conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    conn.close()

    return {"status": "deleted", "project_id": project_id}
