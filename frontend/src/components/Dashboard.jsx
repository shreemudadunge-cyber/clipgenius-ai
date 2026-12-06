import React from 'react';
import { Video, Film, Sparkles, TrendingUp, Clock, AlertCircle, ArrowRight, Trash2, Play } from 'lucide-react';

export default function Dashboard({ projects, onSelectProject, onOpenUpload, onDeleteProject, onOpenPipeline }) {
  const totalProjects = projects.length;
  const processingCount = projects.filter(p => p.status === 'processing').length;
  const completedCount = projects.filter(p => p.status === 'completed').length;
  const totalClips = projects.reduce((acc, p) => acc + (p.clips_count || 0), 0);

  const formatDuration = (sec) => {
    if (!sec) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Hero Welcome & Metrics */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-studio-900 via-studio-850 to-studio-900 p-8 border border-studio-800 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Video Repurposing Suite</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Turn 1 Long Video Into <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 via-fuchsia-400 to-amber-300">10+ Viral Shorts</span>
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-2xl">
              Automatic speech transcription, comedy & hook detection, vertical 9:16 smart reframing, and word-level animated subtitles.
            </p>
          </div>

          <button
            onClick={onOpenUpload}
            className="flex-shrink-0 flex items-center justify-center space-x-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-violet-600/30 hover:scale-[1.02] active:scale-95 transition-all"
          >
            <Video className="w-4 h-4" />
            <span>Upload Long Video</span>
          </button>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-8 pt-8 border-t border-studio-800/80">
          <div className="bg-studio-900/60 backdrop-blur-sm p-4 rounded-2xl border border-studio-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Total Projects</span>
              <Video className="w-4 h-4 text-violet-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-white">{totalProjects}</div>
          </div>

          <div className="bg-studio-900/60 backdrop-blur-sm p-4 rounded-2xl border border-studio-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Processing Jobs</span>
              <span className={`w-2.5 h-2.5 rounded-full ${processingCount > 0 ? 'bg-amber-400 animate-ping' : 'bg-slate-600'}`}></span>
            </div>
            <div className="mt-2 text-2xl font-black text-amber-400">{processingCount}</div>
          </div>

          <div className="bg-studio-900/60 backdrop-blur-sm p-4 rounded-2xl border border-studio-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Completed Videos</span>
              <TrendingUp className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-emerald-400">{completedCount}</div>
          </div>

          <div className="bg-studio-900/60 backdrop-blur-sm p-4 rounded-2xl border border-studio-800/80">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Generated Shorts</span>
              <Film className="w-4 h-4 text-fuchsia-400" />
            </div>
            <div className="mt-2 text-2xl font-black text-fuchsia-400">{totalClips}</div>
          </div>
        </div>
      </div>

      {/* Projects List Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Recent Projects</h2>
            <p className="text-xs text-slate-400">All uploaded source videos and AI processing states</p>
          </div>
          <button
            onClick={onOpenUpload}
            className="text-xs font-semibold text-violet-400 hover:text-violet-300 flex items-center space-x-1"
          >
            <span>+ New Project</span>
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl bg-studio-900/40 border border-dashed border-studio-800">
            <div className="w-16 h-16 rounded-2xl bg-studio-850 flex items-center justify-center text-slate-500 mb-4">
              <Video className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white">No videos uploaded yet</h3>
            <p className="text-xs text-slate-400 max-w-sm mt-1">
              Upload an MP4 podcast, interview, or talk to automatically generate viral short clips with captions.
            </p>
            <button
              onClick={onOpenUpload}
              className="mt-5 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-xs shadow-lg shadow-violet-600/20"
            >
              Upload Your First Video
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="group relative flex flex-col justify-between p-5 rounded-2xl bg-studio-900/80 border border-studio-800 hover:border-violet-500/50 transition-all glow-card"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      proj.status === 'completed'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : proj.status === 'processing'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {proj.status}
                    </span>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete project "${proj.title}"?`)) onDeleteProject(proj.id);
                      }}
                      className="text-slate-500 hover:text-rose-400 p-1 rounded-lg transition-colors"
                      title="Delete project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 className="mt-3 font-bold text-base text-white group-hover:text-violet-300 transition-colors line-clamp-1">
                    {proj.title}
                  </h3>

                  <div className="mt-3 flex items-center space-x-3 text-xs text-slate-400">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatDuration(proj.duration_seconds)}</span>
                    </div>
                    <span>•</span>
                    <span>{proj.resolution}</span>
                    <span>•</span>
                    <span className="font-semibold text-violet-400">{proj.clips_count || 0} Shorts</span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {(proj.categories || []).slice(0, 3).map((cat, idx) => (
                      <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-studio-800 text-slate-300">
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-studio-800/80 flex items-center justify-between">
                  {proj.status === 'processing' ? (
                    <button
                      onClick={() => onOpenPipeline(proj)}
                      className="w-full flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold text-xs border border-amber-500/20 transition-all"
                    >
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                      <span>View Live AI Progress</span>
                    </button>
                  ) : proj.status === 'completed' ? (
                    <button
                      onClick={() => onSelectProject(proj)}
                      className="w-full flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 font-semibold text-xs border border-violet-500/30 group-hover:bg-violet-600 group-hover:text-white transition-all"
                    >
                      <span>Explore Generated Shorts ({proj.clips_count || 0})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => onOpenPipeline(proj)}
                      className="w-full flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-studio-800 hover:bg-studio-700 text-slate-300 font-semibold text-xs transition-all"
                    >
                      <span>Start AI Analysis</span>
                    </button>
                  )}
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
