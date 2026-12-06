import subprocess
import json
import os
import shutil
import zipfile
from pathlib import Path
from typing import Dict, Any, Optional, List

def run_cmd(cmd: List[str], timeout: int = 180) -> subprocess.CompletedProcess:
    try:
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=timeout)
        return res
    except subprocess.TimeoutExpired:
        raise RuntimeError(f"Command timed out after {timeout}s: {' '.join(cmd)}")
    except Exception as e:
        raise RuntimeError(f"Command failed: {' '.join(cmd)}, error: {str(e)}")

def probe_video(video_path: str) -> Dict[str, Any]:
    """Runs ffprobe on the video file to get metadata and validate integrity."""
    if not os.path.exists(video_path):
        raise FileNotFoundError(f"Video file does not exist: {video_path}")

    cmd = [
        "ffprobe",
        "-v", "quiet",
        "-print_format", "json",
        "-show_format",
        "-show_streams",
        video_path
    ]
    res = run_cmd(cmd, timeout=30)
    if res.returncode != 0:
        raise ValueError(f"Corrupt or unsupported media file: {res.stderr}")

    try:
        data = json.loads(res.stdout)
    except Exception as e:
        raise ValueError(f"Failed to parse video metadata: {str(e)}")

    video_stream = None
    audio_stream = None
    for s in data.get("streams", []):
        if s.get("codec_type") == "video" and not video_stream:
            video_stream = s
        elif s.get("codec_type") == "audio" and not audio_stream:
            audio_stream = s

    if not video_stream:
        raise ValueError("No video stream found in file.")

    format_info = data.get("format", {})
    duration = float(format_info.get("duration", 0.0) or video_stream.get("duration", 0.0) or 0.0)
    width = int(video_stream.get("width", 0))
    height = int(video_stream.get("height", 0))
    size_bytes = int(format_info.get("size", os.path.getsize(video_path)))

    return {
        "duration": duration,
        "width": width,
        "height": height,
        "resolution": f"{width}x{height}",
        "size_bytes": size_bytes,
        "has_audio": audio_stream is not None,
        "codec_name": video_stream.get("codec_name", "unknown")
    }

def extract_audio_wav(video_path: str, output_wav_path: str) -> str:
    """Extracts 16kHz mono WAV audio required by Whisper."""
    os.makedirs(os.path.dirname(output_wav_path), exist_ok=True)
    cmd = [
        "ffmpeg", "-y",
        "-i", video_path,
        "-vn",
        "-ar", "16000",
        "-ac", "1",
        "-c:a", "pcm_s16le",
        output_wav_path
    ]
    res = run_cmd(cmd, timeout=120)
    if res.returncode != 0 or not os.path.exists(output_wav_path):
        raise RuntimeError(f"Audio extraction failed: {res.stderr}")
    return output_wav_path

def generate_thumbnail(video_path: str, timestamp_s: float, output_thumb_path: str) -> str:
    """Captures a snapshot image at the given timestamp."""
    os.makedirs(os.path.dirname(output_thumb_path), exist_ok=True)
    cmd = [
        "ffmpeg", "-y",
        "-ss", str(max(0.0, timestamp_s)),
        "-i", video_path,
        "-vframes", "1",
        "-q:v", "3",
        output_thumb_path
    ]
    run_cmd(cmd, timeout=20)
    return output_thumb_path

def render_vertical_clip(
    video_path: str,
    start_s: float,
    end_s: float,
    output_clip_path: str,
    crop_preset: str = "blurred_fill",
    ass_subtitle_path: Optional[str] = None
) -> str:
    """
    Trims and reframes video to 9:16 vertical (720x1280 standard for fast mobile rendering).
    Supports 'blurred_fill' and 'center_crop', plus burning ASS subtitles if provided.
    """
    os.makedirs(os.path.dirname(output_clip_path), exist_ok=True)
    duration = max(1.0, end_s - start_s)

    # Base video filtergraph for 9:16
    if crop_preset == "center_crop":
        vf_base = "[0:v]crop=ih*9/16:ih:(iw-ih*9/16)/2:0,scale=720:1280,setsar=1[v]"
    else: # blurred_fill default
        vf_base = (
            "[0:v]scale=720:1280:force_original_aspect_ratio=increase,"
            "crop=720:1280,boxblur=20:5[bg];"
            "[0:v]scale=720:1280:force_original_aspect_ratio=decrease[fg];"
            "[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1[v]"
        )

    if ass_subtitle_path and os.path.exists(ass_subtitle_path):
        escaped_ass = ass_subtitle_path.replace(":", "\\:").replace("'", "\\'")
        filter_complex = f"{vf_base};[v]ass='{escaped_ass}'[vout]"
        map_v = "[vout]"
    else:
        filter_complex = vf_base
        map_v = "[v]"

    cmd = [
        "ffmpeg", "-y",
        "-ss", f"{start_s:.2f}",
        "-t", f"{duration:.2f}",
        "-i", video_path,
        "-filter_complex", filter_complex,
        "-map", map_v,
        "-map", "0:a?",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "23",
        "-c:a", "aac",
        "-b:a", "128k",
        "-movflags", "+faststart",
        output_clip_path
    ]

    res = run_cmd(cmd, timeout=300)
    if res.returncode != 0 or not os.path.exists(output_clip_path):
        raise RuntimeError(f"Vertical video render failed: {res.stderr}")

    return output_clip_path

def create_zip_archive(clip_paths: List[str], output_zip_path: str) -> str:
    """Zips multiple exported MP4 files together for batch downloading."""
    os.makedirs(os.path.dirname(output_zip_path), exist_ok=True)
    with zipfile.ZipFile(output_zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for p in clip_paths:
            if os.path.exists(p):
                zipf.write(p, arcname=os.path.basename(p))
    return output_zip_path
