import os
import json
import sqlite3
import traceback
from pathlib import Path
from typing import Dict, Any, List

from ..database import get_db_connection
from .media_processor import probe_video, extract_audio_wav
from .transcriber import transcribe_audio
from .moment_detector import detect_candidate_moments

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"

def update_job_status(job_id: str, progress: int, step_label: str, status: str = "running", error_msg: str = None):
    conn = get_db_connection()
    with conn:
        conn.execute("""
            UPDATE jobs
            SET progress = ?, step_label = ?, status = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (progress, step_label, status, error_msg, job_id))
    conn.close()

def process_video_analysis_pipeline(project_id: str, job_id: str, settings: Dict[str, Any]):
    """
    Background worker that runs the full end-to-end video understanding pipeline:
    1. Validation & Probing
    2. 16kHz WAV Audio Extraction
    3. Whisper AI Speech Recognition & Word Timestamps
    4. Context Understanding & Category Moment Mining
    5. Viral Potential Scoring (0-100)
    6. Candidate Clip Generation & Database Insertion
    """
    conn = get_db_connection()
    project = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    if not project:
        update_job_status(job_id, 0, "Failed", "failed", "Project not found")
        return

    video_path = project["original_video_path"]
    if not video_path or not os.path.exists(video_path):
        update_job_status(job_id, 0, "Failed", "failed", f"Video file not found at {video_path}")
        return

    try:
        # Step 1: Probe video
        update_job_status(job_id, 15, "Validating & probing video file...")
        meta = probe_video(video_path)

        # Update project metadata
        conn = get_db_connection()
        with conn:
            conn.execute("""
                UPDATE projects
                SET duration_seconds = ?, resolution = ?, file_size_bytes = ?
                WHERE id = ?
            """, (meta["duration"], meta["resolution"], meta["size_bytes"], project_id))
        conn.close()

        # Step 2: Audio extraction
        update_job_status(job_id, 30, "Extracting audio waveform...")
        audio_wav_path = str(DATA_DIR / "uploads" / f"{project_id}_audio.wav")
        extract_audio_wav(video_path, audio_wav_path)

        # Step 3: Whisper Transcription
        update_job_status(job_id, 50, "Generating timestamped transcript with Whisper AI...")
        transcript_prefix = str(DATA_DIR / "uploads" / f"{project_id}_transcript")
        lang = settings.get("language") or project["language"] or "auto"
        transcript_data = transcribe_audio(audio_wav_path, transcript_prefix, language=lang)

        # Step 4: Moment Detection & Viral Scoring
        update_job_status(job_id, 75, "Mining viral moments & scoring retention hooks...")
        user_cats = settings.get("categories")
        if not user_cats and project["categories"]:
            try:
                user_cats = json.loads(project["categories"])
            except Exception:
                user_cats = None

        target_dur = settings.get("target_duration") or project["target_duration"] or "30-45"
        max_clips = settings.get("max_clips", 5)

        candidate_clips = detect_candidate_moments(
            transcript_data=transcript_data,
            total_duration=meta["duration"],
            target_duration=target_dur,
            user_categories=user_cats,
            max_clips=max_clips
        )

        # Step 5: Save candidate clips into Database
        update_job_status(job_id, 90, "Finalizing candidate clips & preview cards...")
        conn = get_db_connection()
        with conn:
            # Clear any previous pending clips for this project
            conn.execute("DELETE FROM clips WHERE project_id = ? AND render_status = 'pending'", (project_id,))

            for clip in candidate_clips:
                conn.execute("""
                    INSERT INTO clips (
                        id, project_id, start_seconds, end_seconds, category,
                        transcript, title, hook, engagement_score, confidence_score,
                        explanation, render_status, crop_preset, subtitles_data
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
                """, (
                    clip["id"],
                    project_id,
                    clip["start_seconds"],
                    clip["end_seconds"],
                    clip["category"],
                    clip["transcript"],
                    clip["title"],
                    clip.get("hook", ""),
                    clip["engagement_score"],
                    clip["confidence_score"],
                    clip.get("explanation", ""),
                    clip.get("crop_preset", "blurred_fill"),
                    json.dumps(clip.get("subtitles_data", []))
                ))

            # Mark project completed
            conn.execute("UPDATE projects SET status = 'completed' WHERE id = ?", (project_id,))
        conn.close()

        update_job_status(job_id, 100, "Analysis complete! Ready for editing and export.", "completed")

    except Exception as e:
        err_str = f"{str(e)}\n{traceback.format_exc()}"
        print(f"Error in pipeline: {err_str}")
        update_job_status(job_id, 0, "Processing error", "failed", str(e))
        conn = get_db_connection()
        with conn:
            conn.execute("UPDATE projects SET status = 'failed' WHERE id = ?", (project_id,))
        conn.close()
