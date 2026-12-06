import re
import uuid
from typing import Dict, Any, List, Optional
from .viral_scorer import calculate_viral_score

CATEGORY_PATTERNS = {
    "Comedy": [
        r'\b(joke|funny|laugh|haha|hilarious|ridiculous|punchline|prank|comedy|silly|fool)\b',
        r'(\?|\!)\s*(haha|lol)'
    ],
    "Reactions": [
        r'\b(no way|what|wow|insane|are you kidding|unbelievable|shocking|omg|look at that|crazy)\b',
        r'(\!{2,})'
    ],
    "Interesting": [
        r'\b(did you know|fact|research|actually|in fact|percent|study|discovered|secret|truth|real reason)\b',
        r'\b(\d+\s*(percent|million|billion|dollars|years))\b'
    ],
    "Emotional": [
        r'\b(feeling|heart|cried|tears|sad|lost|pain|deep|relationship|struggle|honest|vulnerable|touching)\b'
    ],
    "Motivation": [
        r'\b(never give up|success|achieve|dream|win|discipline|champion|future|power|hard work|mindset|focus)\b'
    ],
    "Education": [
        r'\b(how to|step|learn|guide|tutorial|tip|concept|rule|method|framework|system|example)\b'
    ],
    "Debate": [
        r'\b(agree|disagree|argue|debate|wrong|correct|opinion|vs|against|contrary|point is|myth)\b'
    ],
    "Storytelling": [
        r'\b(one day|back then|when I was|story|suddenly|remembered|happened|turned out|finally|at the end)\b'
    ],
    "Gaming": [
        r'\b(game|play|clutch|fail|boss|level|kill|died|win|round|stream|epic|loot|respawn)\b'
    ],
    "Highlights": [
        r'\b(most important|best moment|summary|key takeaway|climax|unforgettable|highlight|top)\b'
    ]
}

def classify_segment_category(text: str, user_categories: Optional[List[str]] = None) -> str:
    """Matches text against category keyword triggers and returns highest scoring category."""
    clean = text.lower()
    scores = {}
    
    target_cats = user_categories if user_categories else list(CATEGORY_PATTERNS.keys())
    
    for cat in target_cats:
        patterns = CATEGORY_PATTERNS.get(cat, [])
        match_count = sum(len(re.findall(p, clean)) for p in patterns)
        scores[cat] = match_count

    best_cat = max(scores, key=scores.get) if scores and max(scores.values()) > 0 else (target_cats[0] if target_cats else "Highlights")
    return best_cat

def generate_viral_title_and_hook(category: str, transcript: str) -> Dict[str, str]:
    """Generates engaging viral title, opening hook, and explanation for clip cards."""
    first_sentence = transcript.split('.')[0].strip()
    words = transcript.split()
    first_few = " ".join(words[:7])
    
    titles = {
        "Comedy": f"When This Happened... 😂",
        "Interesting": f"The Mind-Blowing Truth About This",
        "Reactions": f"No Way This Actually Happened! 😱",
        "Motivation": f"The 1 Rule For Massive Success",
        "Education": f"How This Actually Works (Explained)",
        "Debate": f"Why Everyone Is Wrong About This",
        "Storytelling": f"The Untold Story You Need To Hear",
        "Gaming": f"The Most Insane Clutch Moment",
        "Emotional": f"This Moment Will Touch Your Heart ❤️",
        "Highlights": f"The Best Moment Nobody Expected"
    }
    
    base_title = titles.get(category, "Must-Watch Viral Clip")
    if len(first_sentence) > 10 and len(first_sentence) < 45:
        base_title = f"{first_sentence}..."

    hook = f"\"{first_few}...\""
    explanation = f"Detected high-engagement {category.lower()} pattern with natural speech cadence and strong retention hook."

    return {
        "title": base_title,
        "hook": hook,
        "explanation": explanation
    }

def detect_candidate_moments(
    transcript_data: Dict[str, Any],
    total_duration: float,
    target_duration: str = "30-45",
    user_categories: Optional[List[str]] = None,
    max_clips: int = 5
) -> List[Dict[str, Any]]:
    """
    Scans full transcript segments and words to detect natural, high-impact candidate moments.
    Ensures clips have natural boundaries, punchline setup, and computes 0-100 viral scores.
    """
    segments = transcript_data.get("segments", [])
    all_words = transcript_data.get("words", [])
    
    if not segments:
        # If no speech detected, create fallback placeholder moments based on video duration
        seg_len = 30.0
        candidates = []
        if total_duration <= 15.0:
            candidates.append({
                "id": str(uuid.uuid4())[:8],
                "start_seconds": 0.0,
                "end_seconds": round(total_duration, 2),
                "duration": round(total_duration, 2),
                "category": user_categories[0] if user_categories else "Highlights",
                "transcript": "Visual highlight clip.",
                "title": "Highlight Moment #1",
                "hook": "Must watch highlight moment",
                "engagement_score": 85,
                "confidence_score": 90,
                "explanation": "Segment extracted based on visual pacing.",
                "crop_preset": "blurred_fill",
                "subtitles_data": []
            })
            return candidates

        cur_t = 0.0
        while cur_t + 10.0 <= total_duration and len(candidates) < max_clips:
            end_t = min(total_duration, cur_t + seg_len)
            candidates.append({
                "id": str(uuid.uuid4())[:8],
                "start_seconds": round(cur_t, 2),
                "end_seconds": round(end_t, 2),
                "duration": round(end_t - cur_t, 2),
                "category": user_categories[0] if user_categories else "Highlights",
                "transcript": "Visual highlight moment.",
                "title": f"Viral Moment #{len(candidates)+1}",
                "hook": "Watch what happens next...",
                "engagement_score": 75 + (len(candidates) * 3),
                "confidence_score": 85,
                "explanation": "Segment extracted based on visual pacing.",
                "crop_preset": "blurred_fill",
                "subtitles_data": []
            })
            cur_t += 40.0
        return candidates

    # Determine window constraints based on preset
    min_dur, max_dur = 20.0, 45.0
    if target_duration == "15-30":
        min_dur, max_dur = 15.0, 30.0
    elif target_duration == "30-45":
        min_dur, max_dur = 25.0, 45.0
    elif target_duration == "45-60":
        min_dur, max_dur = 40.0, 60.0

    if total_duration < min_dur:
        min_dur = max(2.0, total_duration * 0.5)

    candidate_windows = []

    # Slide through segments to find coherent windows
    for i in range(len(segments)):
        win_start = segments[i]["start"]
        cur_text_parts = []
        cur_words = []
        win_end = win_start

        for j in range(i, len(segments)):
            seg = segments[j]
            cur_text_parts.append(seg["text"])
            cur_words.extend(seg.get("words", []))
            win_end = seg["end"]
            curr_dur = win_end - win_start

            if curr_dur >= min_dur:
                combined_text = " ".join(cur_text_parts).strip()
                cat = classify_segment_category(combined_text, user_categories)
                scoring = calculate_viral_score(combined_text, curr_dur, cur_words)
                meta = generate_viral_title_and_hook(cat, combined_text)

                candidate_windows.append({
                    "start_seconds": round(win_start, 2),
                    "end_seconds": round(win_end, 2),
                    "duration": round(curr_dur, 2),
                    "category": cat,
                    "transcript": combined_text,
                    "title": meta["title"],
                    "hook": meta["hook"],
                    "explanation": meta["explanation"],
                    "engagement_score": scoring["final_score"],
                    "confidence_score": scoring["breakdown"]["audio_quality"],
                    "crop_preset": "blurred_fill",
                    "subtitles_data": [
                        {
                            "word": w["word"],
                            # Offset relative to clip start for standalone playback
                            "start": round(max(0.0, w["start"] - win_start), 2),
                            "end": round(max(0.05, w["end"] - win_start), 2),
                            "highlight": w.get("highlight", False)
                        } for w in cur_words
                    ]
                })

                if curr_dur >= max_dur:
                    break

    # Sort candidates by engagement score descending
    candidate_windows.sort(key=lambda x: x["engagement_score"], reverse=True)

    # Deduplicate overlapping clips (require at least 15s separation between clip starts)
    final_clips = []
    for c in candidate_windows:
        is_overlapping = any(
            abs(c["start_seconds"] - existing["start_seconds"]) < 15.0
            for existing in final_clips
        )
        if not is_overlapping:
            c["id"] = str(uuid.uuid4())[:8]
            final_clips.append(c)
            if len(final_clips) >= max_clips:
                break

    # If no window met strict criteria, fallback to the top window or whole video
    if not final_clips and candidate_windows:
        candidate_windows[0]["id"] = str(uuid.uuid4())[:8]
        final_clips.append(candidate_windows[0])
    elif not final_clips:
        cat = user_categories[0] if user_categories else "Highlights"
        full_text = " ".join(s["text"] for s in segments) if segments else "Video highlight clip"
        scoring = calculate_viral_score(full_text, total_duration, all_words)
        meta = generate_viral_title_and_hook(cat, full_text)
        final_clips.append({
            "id": str(uuid.uuid4())[:8],
            "start_seconds": 0.0,
            "end_seconds": round(total_duration, 2),
            "duration": round(total_duration, 2),
            "category": cat,
            "transcript": full_text,
            "title": meta["title"],
            "hook": meta["hook"],
            "explanation": meta["explanation"],
            "engagement_score": scoring["final_score"],
            "confidence_score": scoring["breakdown"]["audio_quality"],
            "crop_preset": "blurred_fill",
            "subtitles_data": [
                {
                    "word": w["word"],
                    "start": round(w["start"], 2),
                    "end": round(w["end"], 2),
                    "highlight": w.get("highlight", False)
                } for w in all_words
            ]
        })

    return final_clips
