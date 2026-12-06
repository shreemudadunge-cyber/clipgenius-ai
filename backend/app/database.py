import sqlite3
import os
import json
from pathlib import Path
from typing import Any, Dict, List, Optional

DB_DIR = Path(__file__).resolve().parent.parent / "data"
DB_PATH = DB_DIR / "clipgenius.db"

def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    DB_DIR.mkdir(parents=True, exist_ok=True)
    conn = get_db_connection()
    with conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT,
            plan TEXT DEFAULT 'free',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY,
            user_id TEXT DEFAULT 'default_user',
            title TEXT NOT NULL,
            original_video_path TEXT,
            duration_seconds REAL DEFAULT 0,
            resolution TEXT DEFAULT '1920x1080',
            file_size_bytes INTEGER DEFAULT 0,
            language TEXT DEFAULT 'auto',
            target_duration TEXT DEFAULT '30-45',
            categories TEXT DEFAULT '[]',
            status TEXT DEFAULT 'pending', -- pending, processing, completed, failed
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS clips (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            start_seconds REAL NOT NULL,
            end_seconds REAL NOT NULL,
            category TEXT NOT NULL,
            transcript TEXT NOT NULL,
            title TEXT NOT NULL,
            hook TEXT,
            engagement_score INTEGER DEFAULT 80,
            confidence_score INTEGER DEFAULT 85,
            explanation TEXT,
            render_status TEXT DEFAULT 'pending', -- pending, rendering, completed, failed
            output_path TEXT,
            crop_preset TEXT DEFAULT 'blurred_fill', -- blurred_fill, center_crop
            subtitles_data TEXT DEFAULT '[]',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS jobs (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            job_type TEXT NOT NULL, -- analysis, rendering, export
            progress INTEGER DEFAULT 0,
            step_label TEXT DEFAULT 'Queued',
            status TEXT DEFAULT 'pending', -- pending, running, completed, failed
            error_message TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS exports (
            id TEXT PRIMARY KEY,
            project_id TEXT NOT NULL,
            selected_clip_ids TEXT NOT NULL, -- JSON array of clip IDs
            status TEXT DEFAULT 'pending', -- pending, processing, completed, failed
            output_path TEXT,
            zip_filename TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            expires_at TIMESTAMP,
            FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );

        -- Insert default user if not exists
        INSERT OR IGNORE INTO users (id, email, plan) VALUES ('default_user', 'creator@clipgenius.ai', 'pro');
        """)
    conn.close()

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully at", DB_PATH)
