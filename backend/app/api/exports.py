import os
import json
import uuid
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, HTTPException, BackgroundTasks
from fastapi.responses import FileResponse

from ..database import get_db_connection
from ..schemas import ExportRequest
from ..services.media_processor import create_zip_archive, render_vertical_clip

router = APIRouter(prefix="/api/v1", tags=["Exports"])
DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"

def process_export_job(export_id: str, project_id: str, clip_ids: List[str]):
    conn = get_db_connection()
    clips = conn.execute("""
        SELECT c.*, p.original_video_path
        FROM clips c
        JOIN projects p ON c.project_id = p.id
        WHERE c.id IN ({})
    """.format(','.join(['?'] * len(clip_ids))), clip_ids).fetchall()
    conn.close()

    exports_dir = DATA_DIR / "exports"
    exports_dir.mkdir(parents=True, exist_ok=True)
    zip_path = str(exports_dir / f"export_{export_id}.zip")

    ready_paths = []
    for c in clips:
        p = c["output_path"]
        if not p or not os.path.exists(p):
            # Render on the fly if not already rendered
            clips_dir = DATA_DIR / "clips"
            clips_dir.mkdir(parents=True, exist_ok=True)
            p = str(clips_dir / f"clip_{c['id']}.mp4")
            try:
                render_vertical_clip(
                    video_path=c["original_video_path"],
                    start_s=c["start_seconds"],
                    end_s=c["end_seconds"],
                    output_clip_path=p,
                    crop_preset=c["crop_preset"] or "blurred_fill"
                )
                conn = get_db_connection()
                with conn:
                    conn.execute("UPDATE clips SET render_status = 'completed', output_path = ? WHERE id = ?", (p, c["id"]))
                conn.close()
            except Exception as e:
                print(f"Error rendering clip {c['id']} for export: {e}")
                continue

        if p and os.path.exists(p):
            ready_paths.append(p)

    if ready_paths:
        create_zip_archive(ready_paths, zip_path)
        conn = get_db_connection()
        with conn:
            conn.execute("""
                UPDATE exports
                SET status = 'completed', output_path = ?, zip_filename = ?
                WHERE id = ?
            """, (zip_path, f"ClipGenius_Batch_{export_id}.zip", export_id))
        conn.close()
    else:
        conn = get_db_connection()
        with conn:
            conn.execute("UPDATE exports SET status = 'failed' WHERE id = ?", (export_id,))
        conn.close()

@router.post("/projects/{project_id}/export")
def create_export(
    project_id: str,
    req: ExportRequest,
    background_tasks: BackgroundTasks
):
    if not req.selected_clip_ids:
        raise HTTPException(status_code=400, detail="No clips selected for export.")

    export_id = str(uuid.uuid4())[:8]
    conn = get_db_connection()
    with conn:
        conn.execute("""
            INSERT INTO exports (id, project_id, selected_clip_ids, status)
            VALUES (?, ?, ?, 'processing')
        """, (export_id, project_id, json.dumps(req.selected_clip_ids)))
    conn.close()

    background_tasks.add_task(
        process_export_job,
        export_id=export_id,
        project_id=project_id,
        clip_ids=req.selected_clip_ids
    )

    return {
        "export_id": export_id,
        "project_id": project_id,
        "status": "processing",
        "message": "Export batch generation started."
    }

@router.get("/exports/{export_id}")
def get_export_status(export_id: str):
    conn = get_db_connection()
    exp = conn.execute("SELECT * FROM exports WHERE id = ?", (export_id,)).fetchone()
    conn.close()

    if not exp:
        raise HTTPException(status_code=404, detail="Export not found")

    selected_ids = []
    try:
        selected_ids = json.loads(exp["selected_clip_ids"])
    except Exception:
        pass

    return {
        "id": exp["id"],
        "project_id": exp["project_id"],
        "selected_clip_ids": selected_ids,
        "status": exp["status"],
        "download_url": f"/api/v1/exports/{exp['id']}/download" if exp["status"] == "completed" else None,
        "zip_filename": exp["zip_filename"] or f"ClipGenius_{exp['id']}.zip",
        "created_at": str(exp["created_at"])
    }

@router.get("/exports/{export_id}/download")
def download_export(export_id: str):
    conn = get_db_connection()
    exp = conn.execute("SELECT * FROM exports WHERE id = ?", (export_id,)).fetchone()
    conn.close()

    if not exp or exp["status"] != "completed" or not exp["output_path"] or not os.path.exists(exp["output_path"]):
        raise HTTPException(status_code=404, detail="Export file not ready or not found")

    filename = exp["zip_filename"] or f"ClipGenius_{export_id}.zip"
    return FileResponse(
        exp["output_path"],
        media_type="application/zip",
        filename=filename
    )
