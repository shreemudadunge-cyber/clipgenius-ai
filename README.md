# ClipGenius AI (v1.0) 🎬⚡
**AI Long Video to Viral Shorts Generator**

ClipGenius AI automatically analyzes long-form videos (podcasts, talks, gameplay, interviews) and converts them into high-retention, ready-to-publish 9:16 vertical shorts with automated word-highlighted captions.

---

## 🌟 Key Features

1. **AI Video Understanding & Speech Recognition**:
   - High-performance local Whisper engine (`/usr/bin/whisper-cli`) generating token-level and word-level timestamps.
   - Zero cloud reliance for transcription — runs fast on ARM64 / CPU.

2. **Smart Moment Mining (10 Categories)**:
   - Detects moments across: **Comedy**, **Interesting Facts**, **Reactions**, **Motivation**, **Education**, **Debate**, **Storytelling**, **Emotional**, **Gaming**, and **Key Highlights**.
   - Context-aware boundary selection ensuring punchlines have full setups and no cut-off words.

3. **Viral Potential Scoring (0–100)**:
   - Algorithmic engagement rating based on PRD Section 4.5:
     - Hook Strength ($25\%$)
     - Content Clarity ($20\%$)
     - Emotional / Comedy Impact ($20\%$)
     - Standalone Context ($15\%$)
     - Pacing & Retention ($10\%$)
     - Audio & Visual Quality ($10\%$)

4. **Smart 9:16 Vertical Reframing**:
   - **Dual-Layer Blurred Background Fill**: Scaled & blurred backdrop with sharp original centered.
   - **Full View Center Crop**: 100% viewport crop focused on the primary speaker.

5. **Kinetic Animated Captions**:
   - MrBeast / TikTok style animated caption cards with yellow/cyan highlights on high-impact keywords.
   - Real-time subtitle correction and word editor in the Studio.

6. **The 7 PRD Views**:
   - **Dashboard**: High-level telemetry, project status, recent videos.
   - **Upload Studio**: Drag & drop MP4/MOV/WebM upload with validation.
   - **Analysis Settings**: Duration presets (15–30s, 30–45s, 45–60s), language selector, category pills.
   - **AI Processing**: Live pipeline tracker displaying step-by-step progress.
   - **Shorts Showcase**: Card grid with viral score badges, category tags, preview player, and multi-select.
   - **Video Studio**: Timeline scrubber, trim handles, 9:16 crop selector, inline subtitle editor.
   - **Export Center**: Individual MP4 downloads and one-click batch ZIP bundles.

---

## 🚀 Quick Start

### 1. Prerequisites
- Python 3.10+, Node.js 18+, `ffmpeg`, `curl`, and `yt-dlp` (for URL imports)
- Local `whisper-cli` binary (configurable via `WHISPER_CLI`) and Whisper GGML model (e.g., `backend/models/ggml-tiny.bin`, configurable via `WHISPER_MODEL_PATH`)

### 2. Configure & Launch
```bash
cd clipgenius-ai
cp .env.example .env
./start.sh
```
The unified application is served at: **`http://localhost:8000`** (and Vite dev server at `http://localhost:5173`).

### 3. Frontend Development & Production Build
```bash
cd frontend
npm install
npm run dev     # Start Vite dev server
npm run build   # Build production bundle to frontend/dist
```

### 4. Access the Interactive API Docs
Open your browser at: **`http://localhost:8000/docs`**

---

## 📂 Architecture & Directory Structure

```
clipgenius-ai/
├── start.sh                      # One-click startup script
├── backend/
│   ├── models/
│   │   └── ggml-tiny.bin        # Offline Whisper AI model
│   ├── data/
│   │   ├── clipgenius.db         # SQLite database (Users, Projects, Clips, Jobs, Exports)
│   │   ├── uploads/              # Source video files & extracted 16kHz audio
│   │   ├── clips/                # Rendered 9:16 MP4 shorts & ASS subtitle scripts
│   │   └── exports/              # Batch ZIP export packages
│   └── app/
│       ├── main.py               # FastAPI application with static SPA mounting
│       ├── database.py           # SQLite connection & schema migrations
│       ├── schemas.py            # Pydantic data schemas
│       ├── api/
│       │   ├── projects.py       # /api/v1/projects endpoints
│       │   ├── clips.py          # /api/v1/clips endpoints & rendering
│       │   └── exports.py        # /api/v1/exports endpoints & ZIP bundling
│       └── services/
│           ├── media_processor.py# FFmpeg probe, 16kHz extraction, 9:16 vertical render
│           ├── transcriber.py    # Whisper-cli integration & ASS subtitle generation
│           ├── moment_detector.py# 10-category semantic sliding window moment miner
│           ├── viral_scorer.py   # PRD 0-100 composite viral potential scorer
│           └── pipeline_worker.py# Background queue & step-by-step pipeline tracker
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx               # Master application controller
        └── components/
            ├── Navbar.jsx        # Navigation & system status
            ├── Dashboard.jsx     # Page 1: Metrics & project grid
            ├── UploadModal.jsx   # Pages 2 & 3: File upload & AI settings
            ├── PipelineProgress.jsx # Page 4: Real-time pipeline tracker
            ├── ShortsShowcase.jsx# Page 5: Candidate shorts showcase
            ├── VideoStudio.jsx   # Page 6: Timeline trimmer & subtitle editor
            └── ExportCenter.jsx  # Page 7: Rendered MP4 & batch ZIP downloads
```
