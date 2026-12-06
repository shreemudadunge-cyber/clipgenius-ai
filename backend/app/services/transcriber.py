import subprocess
import json
import os
import re
import shutil
from pathlib import Path
from typing import Dict, Any, List, Optional

BASE_DIR = Path(__file__).resolve().parent.parent.parent
WHISPER_CLI = os.getenv("WHISPER_CLI") or shutil.which("whisper-cli") or "/usr/bin/whisper-cli"
MODEL_PATH = os.getenv("WHISPER_MODEL_PATH") or str(BASE_DIR / "models" / "ggml-tiny.bin")

def transcribe_audio(
    audio_wav_path: str,
    output_prefix: str,
    language: str = "auto"
) -> Dict[str, Any]:
    """
    Runs whisper-cli with full token/word JSON output.
    Returns parsed structured transcript with words and segments.
    """
    if not os.path.exists(WHISPER_CLI):
        raise FileNotFoundError(f"Whisper-cli binary not found at {WHISPER_CLI}")
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(f"Whisper model not found at {MODEL_PATH}")

    os.makedirs(os.path.dirname(output_prefix), exist_ok=True)

    cmd = [
        WHISPER_CLI,
        "-m", MODEL_PATH,
        "-f", audio_wav_path,
        "-ojf",
        "-of", output_prefix,
        "-sow",
        "-l", language if language != "auto" else "auto"
    ]

    try:
        proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=600)
    except subprocess.TimeoutExpired:
        raise RuntimeError("Transcription timed out after 600 seconds.")

    json_path = f"{output_prefix}.json"
    if not os.path.exists(json_path):
        raise RuntimeError(f"Whisper did not generate expected JSON file. Error: {proc.stderr}")

    with open(json_path, "r", encoding="utf-8") as f:
        raw_data = json.load(f)

    # Process and clean transcription segments and tokens
    detected_lang = raw_data.get("result", {}).get("language", language)
    segments = []
    all_words = []

    for seg in raw_data.get("transcription", []):
        seg_text = seg.get("text", "").strip()
        t_offsets = seg.get("offsets", {})
        seg_start = t_offsets.get("from", 0) / 1000.0
        seg_end = t_offsets.get("to", 0) / 1000.0

        words_in_seg = []
        tokens = seg.get("tokens", [])
        
        current_word = ""
        word_start = None
        word_end = None
        word_prob = 1.0

        for tok in tokens:
            t_text = tok.get("text", "")
            # Skip special tokens
            if t_text.startswith("[_") and t_text.endswith("]"):
                continue

            t_offsets = tok.get("offsets", {})
            tok_start = t_offsets.get("from", 0) / 1000.0
            tok_end = t_offsets.get("to", 0) / 1000.0
            prob = tok.get("p", 1.0)

            # If token starts with space, it's the beginning of a new word
            if t_text.startswith(" ") or not current_word:
                if current_word:
                    clean_w = current_word.strip()
                    if clean_w:
                        w_item = {
                            "word": clean_w,
                            "start": round(word_start if word_start is not None else seg_start, 2),
                            "end": round(word_end if word_end is not None else seg_end, 2),
                            "confidence": round(word_prob, 2),
                            "highlight": bool(re.search(r'\b(never|secret|crazy|insane|money|warning|huge|first|stop|best|worst|why|how)\b', clean_w, re.I))
                        }
                        words_in_seg.append(w_item)
                        all_words.append(w_item)

                current_word = t_text
                word_start = tok_start
                word_end = tok_end
                word_prob = prob
            else:
                current_word += t_text
                word_end = tok_end
                word_prob = min(word_prob, prob)

        if current_word:
            clean_w = current_word.strip()
            if clean_w:
                w_item = {
                    "word": clean_w,
                    "start": round(word_start if word_start is not None else seg_start, 2),
                    "end": round(word_end if word_end is not None else seg_end, 2),
                    "confidence": round(word_prob, 2),
                    "highlight": bool(re.search(r'\b(never|secret|crazy|insane|money|warning|huge|first|stop|best|worst|why|how)\b', clean_w, re.I))
                }
                words_in_seg.append(w_item)
                all_words.append(w_item)

        segments.append({
            "start": round(seg_start, 2),
            "end": round(seg_end, 2),
            "text": seg_text,
            "words": words_in_seg
        })

    return {
        "language": detected_lang,
        "segments": segments,
        "words": all_words,
        "full_text": " ".join(s["text"] for s in segments if s["text"])
    }

def format_ass_time(seconds: float) -> str:
    """Formats float seconds into ASS timestamp format: H:MM:SS.cs"""
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    cs = int(round((seconds - int(seconds)) * 100))
    if cs >= 100:
        cs = 99
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"

def format_srt_time(seconds: float) -> str:
    """Formats float seconds into SRT timestamp format: HH:MM:SS,mmm"""
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int(round((seconds - int(seconds)) * 1000))
    if ms >= 1000:
        ms = 999
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

def generate_srt_subtitles(subtitles_data: List[Dict[str, Any]]) -> str:
    """Generates standard SubRip (.srt) subtitles text."""
    lines = []
    chunk_size = 4
    idx = 1
    for i in range(0, len(subtitles_data), chunk_size):
        chunk = subtitles_data[i:i + chunk_size]
        if not chunk:
            continue
        c_start = chunk[0].get("start", 0.0)
        c_end = chunk[-1].get("end", c_start + 1.2)
        words_text = " ".join(w.get("word", "") for w in chunk)
        lines.append(f"{idx}\n{format_srt_time(c_start)} --> {format_srt_time(c_end)}\n{words_text}\n")
        idx += 1
    return "\n".join(lines)

def generate_ass_subtitles(
    subtitles_data: List[Dict[str, Any]],
    output_ass_path: str,
    video_width: int = 720,
    video_height: int = 1280,
    style_theme: str = "kinetic_yellow"
) -> str:
    """
    Generates an ASS subtitle file formatted specifically for 9:16 vertical shorts.
    Creates 2-4 word animated kinetic caption cards with highlighted key words.
    """
    os.makedirs(os.path.dirname(output_ass_path), exist_ok=True)

    # Styles
    # PrimaryColor: &H00FFFFFF (White), SecondaryColor: &H0000FFFF (Yellow), OutlineColor: &H00000000 (Black)
    primary_color = "&H00FFFFFF"
    highlight_color = "&H0000FFFF" # ASS BGR format: Yellow is &H0000FFFF& or &H002BF7F3&
    if style_theme == "neon_cyan":
        highlight_color = "&H00FFFF00" # Cyan
    elif style_theme == "hot_red":
        highlight_color = "&H002020FF" # Red/Orange

    header = f"""[Script Info]
Title: ClipGenius Dynamic Viral Captions
ScriptType: v4.00+
PlayResX: {video_width}
PlayResY: {video_height}
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,52,{primary_color},&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,5,2,2,40,40,260,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

    dialogue_lines = []

    # Group words into chunks of 3-4 words for dynamic pacing
    chunk_size = 3
    for i in range(0, len(subtitles_data), chunk_size):
        chunk = subtitles_data[i:i + chunk_size]
        if not chunk:
            continue

        c_start = chunk[0].get("start", 0.0)
        c_end = chunk[-1].get("end", c_start + 1.0)
        if c_end <= c_start:
            c_end = c_start + 1.2

        # Format words in chunk with highlight
        formatted_words = []
        for w in chunk:
            w_text = w.get("word", "").upper()
            if w.get("highlight"):
                formatted_words.append(f"{{\\c{highlight_color}\\b1}}{w_text}{{\\r}}")
            else:
                formatted_words.append(w_text)

        line_text = " ".join(formatted_words)
        start_fmt = format_ass_time(c_start)
        end_fmt = format_ass_time(c_end)
        dialogue_lines.append(f"Dialogue: 0,{start_fmt},{end_fmt},Default,,0,0,0,,{line_text}")

    full_content = header + "\n".join(dialogue_lines) + "\n"
    with open(output_ass_path, "w", encoding="utf-8") as f:
        f.write(full_content)

    return output_ass_path
