import os
import json
from pathlib import Path
from typing import Dict, Any, Optional
from fastapi import APIRouter, HTTPException, BackgroundTasks, Response

from ..database import get_db_connection
from ..schemas import ClipUpdate, ClipRenderRequest
from ..services.media_processor import render_vertical_clip
from ..services.transcriber import generate_ass_subtitles, generate_srt_subtitles
from ..services.social_kit import generate_social_media_kit

router = APIRouter(prefix="/api/v1/clips", tags=["Clips"])
DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"

def render_clip_task(clip_id: str, crop_preset: str, burn_subtitles: bool, caption_style: str):
    conn = get_db_connection()
    clip = conn.execute("""
        SELECT c.*, p.original_video_path
        FROM clips c
        JOIN projects p ON c.project_id = p.id
        WHERE c.id = ?
    """, (clip_id,)).fetchone()
    conn.close()

    if not clip:
        return

    video_path = clip["original_video_path"]
    if not video_path or not os.path.exists(video_path):
        conn = get_db_connection()
        with conn:
            conn.execute("UPDATE clips SET render_status = 'failed' WHERE id = ?", (clip_id,))
        conn.close()
        return

    clips_dir = DATA_DIR / "clips"
    clips_dir.mkdir(parents=True, exist_ok=True)
    out_mp4 = str(clips_dir / f"clip_{clip_id}.mp4")

    ass_path = None
    if burn_subtitles:
        subs = []
        try:
            subs = json.loads(clip["subtitles_data"]) if clip["subtitles_data"] else []
        except Exception:
            subs = []

        if subs:
            ass_path = str(clips_dir / f"clip_{clip_id}.ass")
            generate_ass_subtitles(
                subtitles_data=subs,
                output_ass_path=ass_path,
                video_width=720,
                video_height=1280,
                style_theme=caption_style or "kinetic_yellow"
            )

    try:
        render_vertical_clip(
            video_path=video_path,
            start_s=clip["start_seconds"],
            end_s=clip["end_seconds"],
            output_clip_path=out_mp4,
            crop_preset=crop_preset or clip["crop_preset"] or "blurred_fill",
            ass_subtitle_path=ass_path
        )
        conn = get_db_connection()
        with conn:
            conn.execute("""
                UPDATE clips
                SET render_status = 'completed', output_path = ?, crop_preset = ?
                WHERE id = ?
            """, (out_mp4, crop_preset, clip_id))
        conn.close()
    except Exception as e:
        print(f"Failed to render clip {clip_id}: {str(e)}")
        conn = get_db_connection()
        with conn:
            conn.execute("UPDATE clips SET render_status = 'failed' WHERE id = ?", (clip_id,))
        conn.close()

@router.get("/{clip_id}")
def get_clip(clip_id: str):
    conn = get_db_connection()
    r = conn.execute("SELECT * FROM clips WHERE id = ?", (clip_id,)).fetchone()
    conn.close()

    if not r:
        raise HTTPException(status_code=404, detail="Clip not found")

    subs = []
    try:
        subs = json.loads(r["subtitles_data"]) if r["subtitles_data"] else []
    except Exception:
        subs = []

    return {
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
        "video_stream_url": f"/api/v1/media/clip/{r['id']}" if r["render_status"] == "completed" else None,
        "created_at": str(r["created_at"])
    }

@router.patch("/{clip_id}")
def update_clip(clip_id: str, data: ClipUpdate):
    conn = get_db_connection()
    clip = conn.execute("SELECT * FROM clips WHERE id = ?", (clip_id,)).fetchone()
    if not clip:
        conn.close()
        raise HTTPException(status_code=404, detail="Clip not found")

    title = data.title if data.title is not None else clip["title"]
    hook = data.hook if data.hook is not None else clip["hook"]
    start_s = data.start_seconds if data.start_seconds is not None else clip["start_seconds"]
    end_s = data.end_seconds if data.end_seconds is not None else clip["end_seconds"]
    category = data.category if data.category is not None else clip["category"]
    crop_preset = data.crop_preset if data.crop_preset is not None else clip["crop_preset"]
    transcript = data.transcript if data.transcript is not None else clip["transcript"]
    
    subtitles_json = clip["subtitles_data"]
    if data.subtitles_data is not None:
        subtitles_json = json.dumps(data.subtitles_data)

    with conn:
        conn.execute("""
            UPDATE clips
            SET title = ?, hook = ?, start_seconds = ?, end_seconds = ?,
                category = ?, crop_preset = ?, transcript = ?, subtitles_data = ?,
                render_status = CASE WHEN render_status = 'completed' THEN 'pending' ELSE render_status END
            WHERE id = ?
        """, (title, hook, start_s, end_s, category, crop_preset, transcript, subtitles_json, clip_id))
    conn.close()

    return {"status": "updated", "clip_id": clip_id}

@router.post("/{clip_id}/render")
def render_clip(
    clip_id: str,
    req: ClipRenderRequest,
    background_tasks: BackgroundTasks
):
    conn = get_db_connection()
    clip = conn.execute("SELECT * FROM clips WHERE id = ?", (clip_id,)).fetchone()
    if not clip:
        conn.close()
        raise HTTPException(status_code=404, detail="Clip not found")

    with conn:
        conn.execute("UPDATE clips SET render_status = 'rendering' WHERE id = ?", (clip_id,))
    conn.close()

    background_tasks.add_task(
        render_clip_task,
        clip_id=clip_id,
        crop_preset=req.crop_preset or "blurred_fill",
        burn_subtitles=req.burn_subtitles if req.burn_subtitles is not None else True,
        caption_style=req.caption_style or "kinetic_yellow"
    )

    return {
        "status": "rendering",
        "clip_id": clip_id,
        "message": "Vertical 9:16 video rendering started."
    }

@router.delete("/{clip_id}")
def delete_clip(clip_id: str):
    conn = get_db_connection()
    clip = conn.execute("SELECT * FROM clips WHERE id = ?", (clip_id,)).fetchone()
    if not clip:
        conn.close()
        raise HTTPException(status_code=404, detail="Clip not found")

    if clip["output_path"] and os.path.exists(clip["output_path"]):
        try:
            os.remove(clip["output_path"])
        except Exception:
            pass

    with conn:
        conn.execute("DELETE FROM clips WHERE id = ?", (clip_id,))
    conn.close()

    return {"status": "deleted", "clip_id": clip_id}

@router.get("/{clip_id}/subtitles.srt")
def export_clip_srt(clip_id: str):
    conn = get_db_connection()
    clip = conn.execute("SELECT subtitles_data, title FROM clips WHERE id = ?", (clip_id,)).fetchone()
    conn.close()

    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")

    subs = []
    try:
        subs = json.loads(clip["subtitles_data"]) if clip["subtitles_data"] else []
    except Exception:
        subs = []

    srt_content = generate_srt_subtitles(subs)
    return Response(
        content=srt_content,
        media_type="text/plain",
        headers={"Content-Disposition": f'attachment; filename="clip_{clip_id}.srt"'}
    )

@router.get("/{clip_id}/social-kit")
def get_clip_social_kit(clip_id: str):
    conn = get_db_connection()
    clip = conn.execute("""
        SELECT c.*, p.title as project_title
        FROM clips c
        JOIN projects p ON c.project_id = p.id
        WHERE c.id = ?
    """, (clip_id,)).fetchone()
    conn.close()

    if not clip:
        raise HTTPException(status_code=404, detail="Clip not found")

    clip_dict = dict(clip)
    kit = generate_social_media_kit(clip_dict, clip["project_title"] or "Podcast Video")
    return kit
