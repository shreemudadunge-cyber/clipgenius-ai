import subprocess
import os
import re
from pathlib import Path
from typing import Dict, Any

def normalize_youtube_url(url: str) -> str:
    m = re.search(r'(?:youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]+)', url)
    if m:
        return f"https://www.youtube.com/watch?v={m.group(1)}"
    return url

def download_video_from_url(url: str, output_path: str, timeout: int = 300) -> Dict[str, Any]:
    """
    Downloads video from direct MP4/WebM URL or YouTube/Vimeo using curl / yt-dlp.
    """
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    clean_url = normalize_youtube_url(url.strip())

    # 1. Direct file link download using curl
    if re.search(r'\.(mp4|webm|mov|mkv)(\?.*)?$', clean_url, re.I):
        curl_cmd = [
            "curl", "-s", "-L",
            "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "-o", output_path,
            clean_url
        ]
        res = subprocess.run(curl_cmd, timeout=timeout)
        if res.returncode == 0 and os.path.exists(output_path) and os.path.getsize(output_path) > 1000:
            return {
                "status": "success",
                "title": os.path.basename(output_path),
                "path": output_path
            }

    # 2. YouTube / Social Media download using yt-dlp
    cmd = [
        "yt-dlp",
        "--extractor-args", "youtube:player_client=android,web",
        "--socket-timeout", "25",
        "--no-playlist",
        "-f", "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
        "--merge-output-format", "mp4",
        "-o", output_path,
        "--no-warnings",
        clean_url
    ]

    try:
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=timeout)
        if proc.returncode != 0 and (not os.path.exists(output_path) or os.path.getsize(output_path) == 0):
            # Fallback to single stream format
            cmd_fallback = [
                "yt-dlp",
                "--no-playlist",
                "-f", "worst[ext=mp4]/mp4/best",
                "-o", output_path,
                clean_url
            ]
            proc2 = subprocess.run(cmd_fallback, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=timeout)
            if proc2.returncode != 0 and (not os.path.exists(output_path) or os.path.getsize(output_path) == 0):
                raise RuntimeError(f"Download failed: {proc.stderr or proc2.stderr}")

        # Extract video title
        title_cmd = ["yt-dlp", "--print", "title", "--no-warnings", clean_url]
        t_res = subprocess.run(title_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=15)
        video_title = t_res.stdout.strip() if t_res.returncode == 0 and t_res.stdout.strip() else "Imported Video"

        return {
            "status": "success",
            "title": video_title,
            "path": output_path
        }

    except subprocess.TimeoutExpired:
        raise RuntimeError("Video download timed out.")
    except Exception as e:
        raise RuntimeError(f"Error downloading video: {str(e)}")
