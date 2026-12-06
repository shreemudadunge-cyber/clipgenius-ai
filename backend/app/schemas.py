from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict

class ProjectCreate(BaseModel):
    title: str = "My Viral Video Project"
    language: Optional[str] = "auto"
    target_duration: Optional[str] = "30-45"
    categories: Optional[List[str]] = Field(default_factory=lambda: ["Comedy", "Interesting", "Reactions"])

class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    language: Optional[str] = None
    target_duration: Optional[str] = None
    categories: Optional[List[str]] = None

class UrlImportRequest(BaseModel):
    url: str

class AnalysisStartRequest(BaseModel):
    language: Optional[str] = "auto"
    target_duration: Optional[str] = "30-45"
    categories: Optional[List[str]] = None
    caption_style: Optional[str] = "kinetic_yellow"
    max_clips: Optional[int] = 5

class SubtitleWord(BaseModel):
    word: str
    start: float
    end: float
    highlight: Optional[bool] = False

class ClipUpdate(BaseModel):
    title: Optional[str] = None
    hook: Optional[str] = None
    start_seconds: Optional[float] = None
    end_seconds: Optional[float] = None
    category: Optional[str] = None
    crop_preset: Optional[str] = None
    transcript: Optional[str] = None
    subtitles_data: Optional[List[Dict[str, Any]]] = None

class ClipRenderRequest(BaseModel):
    crop_preset: Optional[str] = "blurred_fill" # blurred_fill, center_crop
    burn_subtitles: Optional[bool] = True
    caption_style: Optional[str] = "kinetic_yellow"

class ExportRequest(BaseModel):
    selected_clip_ids: List[str]
    format: Optional[str] = "mp4"

class ProjectResponse(BaseModel):
    id: str
    user_id: str
    title: str
    original_video_path: Optional[str]
    duration_seconds: float
    resolution: str
    file_size_bytes: int
    language: str
    target_duration: str
    categories: List[str]
    status: str
    created_at: str
    clips_count: Optional[int] = 0

class ClipResponse(BaseModel):
    id: str
    project_id: str
    start_seconds: float
    end_seconds: float
    duration: float
    category: str
    transcript: str
    title: str
    hook: Optional[str]
    engagement_score: int
    confidence_score: int
    explanation: Optional[str]
    render_status: str
    output_path: Optional[str]
    crop_preset: str
    subtitles_data: List[Dict[str, Any]]
    created_at: str

class JobStatusResponse(BaseModel):
    id: str
    project_id: str
    job_type: str
    progress: int
    step_label: str
    status: str
    error_message: Optional[str]
    updated_at: str
