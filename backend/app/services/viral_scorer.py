import re
from typing import Dict, Any, List

HOOK_TRIGGERS = [
    r'\bwhy\b', r'\bhow\b', r'\bthe secret\b', r'\bnever\b', r'\bstop\b',
    r'\bif you\b', r'\bthis is why\b', r'\beveryone thinks\b', r'\bwhat if\b',
    r'\bdid you know\b', r'\bthe truth about\b', r'\bwarning\b', r'\bbiggest mistake\b'
]

IMPACT_TRIGGERS = [
    r'\bhaha\b', r'\blol\b', r'\bfunny\b', r'\bcrazy\b', r'\binsane\b',
    r'\bunbelievable\b', r'\bshocking\b', r'\bmillion\b', r'\bbillion\b',
    r'\bcrying\b', r'\bheart\b', r'\blife\b', r'\bdied\b', r'\bwin\b',
    r'\bpowerful\b', r'\bgenius\b', r'\bepic\b', r'\bhate\b', r'\blove\b'
]

def calculate_viral_score(
    transcript: str,
    duration: float,
    words: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Computes 0-100 viral potential score with breakdown based on PRD Section 4.5:
    - Hook strength: 25%
    - Content clarity: 20%
    - Emotional / comedy impact: 20%
    - Standalone context: 15%
    - Pacing & retention: 10%
    - Audio & visual quality: 10%
    """
    clean_text = transcript.lower().strip()
    word_count = len(words) or len(clean_text.split())

    # 1. Hook Strength (25%)
    first_10_words = " ".join(clean_text.split()[:10])
    hook_matches = sum(1 for p in HOOK_TRIGGERS if re.search(p, first_10_words))
    has_question = "?" in transcript[:60]
    hook_score = 65
    if hook_matches > 0:
        hook_score += min(30, hook_matches * 15)
    if has_question:
        hook_score += 10
    hook_score = min(100, max(40, hook_score))

    # 2. Content Clarity (20%)
    clarity_score = 80
    if len(transcript) > 30 and (transcript.strip()[-1] in ".!?"):
        clarity_score += 10
    # Penalty for too short or excessive filler words
    filler_count = len(re.findall(r'\b(um|uh|like|you know)\b', clean_text))
    clarity_score -= min(20, filler_count * 5)
    clarity_score = min(100, max(40, clarity_score))

    # 3. Emotional / Comedy Impact (20%)
    impact_matches = sum(1 for p in IMPACT_TRIGGERS if re.search(p, clean_text))
    impact_score = 60 + min(38, impact_matches * 8)
    impact_score = min(100, max(45, impact_score))

    # 4. Standalone Context (15%)
    context_score = 75
    # If starts with mid-sentence conjunctions, slight penalty
    if re.match(r'^(and|so|but|because|then)\b', clean_text):
        context_score -= 15
    else:
        context_score += 15
    context_score = min(100, max(40, context_score))

    # 5. Pacing & Retention (10%)
    # Optimal WPM for shorts is 130 - 170 WPM
    wpm = (word_count / max(1.0, duration)) * 60.0
    if 130 <= wpm <= 180:
        pacing_score = 95
    elif 100 <= wpm <= 210:
        pacing_score = 82
    else:
        pacing_score = 65

    # 6. Audio Quality (10%)
    confidences = [w.get("confidence", 0.9) for w in words if "confidence" in w]
    avg_conf = sum(confidences) / len(confidences) if confidences else 0.88
    quality_score = int(avg_conf * 100)

    # Weighted Composite Score
    composite = (
        (0.25 * hook_score) +
        (0.20 * clarity_score) +
        (0.20 * impact_score) +
        (0.15 * context_score) +
        (0.10 * pacing_score) +
        (0.10 * quality_score)
    )
    final_score = int(round(composite))

    return {
        "final_score": final_score,
        "breakdown": {
            "hook_strength": hook_score,
            "content_clarity": clarity_score,
            "emotional_impact": impact_score,
            "standalone_context": context_score,
            "pacing_retention": pacing_score,
            "audio_quality": quality_score
        },
        "wpm": round(wpm, 1)
    }
