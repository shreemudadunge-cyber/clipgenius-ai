import re
from typing import Dict, Any, List

HASHTAG_MAP = {
    "Comedy": ["#ComedyShorts", "#FunnyClips", "#Humor", "#Laugh", "#ViralComedy", "#Shorts"],
    "Interesting": ["#DidYouKnow", "#MindBlowing", "#FactsDaily", "#Knowledge", "#LifeHacks", "#Shorts"],
    "Reactions": ["#Reaction", "#Shocking", "#NoWay", "#Unexpected", "#ViralMoments", "#Shorts"],
    "Motivation": ["#Motivation", "#SuccessMindset", "#Hustle", "#Discipline", "#NeverGiveUp", "#Shorts"],
    "Education": ["#LearnOnTikTok", "#Educational", "#HowTo", "#SelfImprovement", "#QuickTips", "#Shorts"],
    "Debate": ["#Debate", "#Controversial", "#Opinion", "#RealTalk", "#Perspectives", "#Shorts"],
    "Storytelling": ["#StoryTime", "#TrueStory", "#Suspense", "#LifeStory", "#DeepTalk", "#Shorts"],
    "Emotional": ["#Emotional", "#Heartwarming", "#Feelings", "#TouchingStory", "#LifeMoments", "#Shorts"],
    "Gaming": ["#GamingClips", "#Gamer", "#ClutchMoment", "#EpicFail", "#TwitchClips", "#Shorts"],
    "Highlights": ["#Highlights", "#TopMoment", "#BestOf", "#MustWatch", "#Trending", "#Shorts"]
}

def generate_social_media_kit(clip: Dict[str, Any], project_title: str = "") -> Dict[str, Any]:
    """
    Generates tailored platform packaging for YouTube Shorts, TikTok, and Instagram Reels
    as mandated by PRD Section 4.8.
    """
    category = clip.get("category", "Highlights")
    title = clip.get("title", "Viral Moment")
    hook = clip.get("hook", "")
    transcript = clip.get("transcript", "")
    
    tags = HASHTAG_MAP.get(category, ["#Shorts", "#Viral", "#Trending"])
    tag_str = " ".join(tags)

    # 1. YouTube Shorts Kit
    yt_title = f"{title} 😱 #Shorts"
    if len(yt_title) > 95:
        yt_title = f"{title[:80]}... #Shorts"
    yt_description = (
        f"{hook}\n\n"
        f"From the episode: {project_title}\n\n"
        f"Subscribe for more daily highlights!\n\n"
        f"{tag_str} #YouTubeShorts #ViralVideo"
    )

    # 2. TikTok Kit
    tt_caption = f"{hook} Wait for the end... 👀 {tag_str} #fyp #viral #foryoupage"

    # 3. Instagram Reels Kit
    ig_caption = (
        f"{title}\n\n"
        f"\"{hook}\"\n\n"
        f"Drop your thoughts below 👇 Did you expect that?\n\n"
        f"Save and share with someone who needs to see this! 🔥\n\n"
        f"{tag_str} #reels #explorepage #viralreels"
    )

    # 4. On-Screen Headlines
    clean_hook = hook.strip('"').strip("'")
    on_screen_headline = clean_hook if len(clean_hook) < 40 else title

    return {
        "clip_id": clip.get("id"),
        "title": title,
        "on_screen_headline": on_screen_headline,
        "hook": hook,
        "category": category,
        "hashtags": tags,
        "platforms": {
            "youtube": {
                "title": yt_title,
                "description": yt_description,
                "tags": [t.replace("#", "") for t in tags] + ["Shorts", "Viral"]
            },
            "tiktok": {
                "caption": tt_caption
            },
            "instagram": {
                "caption": ig_caption
            }
        }
    }
