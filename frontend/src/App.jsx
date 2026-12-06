import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import UploadModal from './components/UploadModal';
import PipelineProgress from './components/PipelineProgress';
import ShortsShowcase from './components/ShortsShowcase';
import VideoStudio from './components/VideoStudio';
import ExportCenter from './components/ExportCenter';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [clips, setClips] = useState([]);
  const [activeStudioClip, setActiveStudioClip] = useState(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/v1/projects');
      if (res.ok) {
        const data = await res.json();
        setProjects(data);
        if (data.length > 0 && !activeProject) {
          setActiveProject(data[0]);
        }
      }
    } catch (e) {
      console.error('Error fetching projects:', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchClips = async (projectId) => {
    if (!projectId) return;
    try {
      const res = await fetch(`/api/v1/projects/${projectId}/clips`);
      if (res.ok) {
        const data = await res.json();
        setClips(data);
      }
    } catch (e) {
      console.error('Error fetching clips:', e);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (activeProject) {
      fetchClips(activeProject.id);
    }
  }, [activeProject]);

  const handleStartAnalysis = async (config) => {
    // 1. Create project
    const createRes = await fetch('/api/v1/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: config.title,
        language: config.language,
        target_duration: config.durationPreset,
        categories: config.categories
      })
    });
    if (!createRes.ok) throw new Error('Failed to create project');
    const newProj = await createRes.json();

    // 2. Upload file if file selected, or import from URL
    if (config.file) {
      const formData = new FormData();
      formData.append('file', config.file);
      const uploadRes = await fetch(`/api/v1/projects/${newProj.id}/upload`, {
        method: 'POST',
        body: formData
      });
      if (!uploadRes.ok) throw new Error('Failed to upload video');
    } else if (config.videoUrl) {
      const importRes = await fetch(`/api/v1/projects/${newProj.id}/import-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: config.videoUrl })
      });
      if (!importRes.ok) {
        const errData = await importRes.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to download and import video from URL link');
      }
    }

    // 3. Start analysis
    const analyzeRes = await fetch(`/api/v1/projects/${newProj.id}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: config.language,
        target_duration: config.durationPreset,
        categories: config.categories,
        caption_style: config.captionStyle,
        max_clips: config.maxClips
      })
    });
    if (!analyzeRes.ok) throw new Error('Failed to start AI analysis');

    setActiveProject(newProj);
    await fetchProjects();
    setActivePage('pipeline');
  };

  const handleRenderClip = async (clipId, cropPreset = 'blurred_fill') => {
    try {
      const res = await fetch(`/api/v1/clips/${clipId}/render`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop_preset: cropPreset,
          burn_subtitles: true
        })
      });
      if (res.ok) {
        // Poll or update clips status
        fetchClips(activeProject.id);
      }
    } catch (e) {
      console.error('Failed to trigger render:', e);
    }
  };

  const handleSaveClip = async (clipId, updateData) => {
    const res = await fetch(`/api/v1/clips/${clipId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData)
    });
    if (!res.ok) throw new Error('Failed to save clip');
    fetchClips(activeProject.id);
  };

  const handleExportBatch = async (clipIds) => {
    if (!activeProject) return;
    try {
      const res = await fetch(`/api/v1/projects/${activeProject.id}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selected_clip_ids: clipIds })
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Export batch started (ID: ${data.export_id}). Rendering selected clips into a ZIP bundle...`);
        setActivePage('exports');
      }
    } catch (e) {
      alert('Failed to start export: ' + e.message);
    }
  };

  const handleDeleteProject = async (projectId) => {
    try {
      await fetch(`/api/v1/projects/${projectId}`, { method: 'DELETE' });
      if (activeProject?.id === projectId) {
        setActiveProject(null);
        setClips([]);
      }
      fetchProjects();
    } catch (e) {
      console.error('Error deleting project:', e);
    }
  };

  return (
    <div className="min-h-screen bg-studio-950 text-slate-100 flex flex-col">
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        onOpenUpload={() => setIsUploadOpen(true)}
        activeProject={activeProject}
      />

      <main className="flex-1">
        {activePage === 'dashboard' && (
          <Dashboard
            projects={projects}
            onSelectProject={(proj) => {
              setActiveProject(proj);
              setActivePage('shorts');
            }}
            onOpenPipeline={(proj) => {
              setActiveProject(proj);
              setActivePage('pipeline');
            }}
            onOpenUpload={() => setIsUploadOpen(true)}
            onDeleteProject={handleDeleteProject}
          />
        )}

        {activePage === 'pipeline' && (
          <PipelineProgress
            project={activeProject}
            onComplete={() => {
              fetchClips(activeProject.id);
              setActivePage('shorts');
            }}
            onBackToDashboard={() => setActivePage('dashboard')}
          />
        )}

        {activePage === 'shorts' && (
          <ShortsShowcase
            project={activeProject}
            clips={clips}
            onOpenStudio={(clip) => {
              setActiveStudioClip(clip);
              setActivePage('studio');
            }}
            onRenderClip={(clipId) => handleRenderClip(clipId)}
            onExportBatch={handleExportBatch}
            onRefreshClips={() => fetchClips(activeProject.id)}
          />
        )}

        {activePage === 'studio' && activeStudioClip && (
          <VideoStudio
            clip={activeStudioClip}
            project={activeProject}
            onBack={() => setActivePage('shorts')}
            onSaveClip={handleSaveClip}
            onRenderClip={handleRenderClip}
          />
        )}

        {activePage === 'exports' && (
          <ExportCenter
            clips={clips}
            onRefresh={() => fetchClips(activeProject?.id)}
          />
        )}
      </main>

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onStartAnalysis={handleStartAnalysis}
      />
    </div>
  );
}
