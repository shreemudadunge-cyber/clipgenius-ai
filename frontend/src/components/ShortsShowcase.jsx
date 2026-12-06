import React, { useState } from 'react';
import { Film, Play, Sliders, Download, Check, Sparkles, Clock, CheckSquare, Square, RefreshCw, Share2, FileText } from 'lucide-react';
import SocialKitModal from './SocialKitModal';

const CATEGORY_COLORS = {
  Comedy: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  Interesting: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  Reactions: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  Motivation: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Education: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  Debate: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  Storytelling: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  Emotional: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  Gaming: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  Highlights: 'bg-violet-500/10 text-violet-400 border-violet-500/20'
};

export default function ShortsShowcase({
  project,
  clips,
  onOpenStudio,
  onRenderClip,
  onExportBatch,
  onRefreshClips
}) {
  const [selectedClipIds, setSelectedClipIds] = useState([]);
  const [activePreviewClip, setActivePreviewClip] = useState(null);
  const [socialModalClip, setSocialModalClip] = useState(null);

  const toggleSelectClip = (id) => {
    if (selectedClipIds.includes(id)) {
      setSelectedClipIds(selectedClipIds.filter(c => c !== id));
    } else {
      setSelectedClipIds([...selectedClipIds, id]);
    }
  };

  const selectAll = () => {
    if (selectedClipIds.length === clips.length) {
      setSelectedClipIds([]);
    } else {
      setSelectedClipIds(clips.map(c => c.id));
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Header & Batch Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-studio-900/60 p-6 rounded-3xl border border-studio-800">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Candidate Moments Mined</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
            Generated Viral Shorts <span className="text-violet-400">({clips.length})</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Source: <span className="text-slate-300 font-semibold">{project?.title}</span>
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={selectAll}
            className="flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-studio-800 hover:bg-studio-700 text-slate-200 border border-studio-700 transition-all"
          >
            {selectedClipIds.length === clips.length && clips.length > 0 ? (
              <>
                <CheckSquare className="w-4 h-4 text-violet-400" />
                <span>Deselect All</span>
              </>
            ) : (
              <>
                <Square className="w-4 h-4" />
                <span>Select All ({clips.length})</span>
              </>
            )}
          </button>

          <button
            disabled={selectedClipIds.length === 0}
            onClick={() => onExportBatch(selectedClipIds)}
            className="flex items-center space-x-2 px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 text-white shadow-lg shadow-violet-600/20 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Batch Export ZIP ({selectedClipIds.length})</span>
          </button>

          <button
            onClick={onRefreshClips}
            className="p-2 rounded-xl bg-studio-800 text-slate-400 hover:text-white border border-studio-700"
            title="Refresh status"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Shorts Cards Grid */}
      {clips.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-studio-900/40 border border-studio-800">
          <Film className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No candidate clips available yet</h3>
          <p className="text-xs text-slate-400 mt-1">Run AI analysis on this project to generate shorts.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {clips.map((clip, index) => {
            const isSelected = selectedClipIds.includes(clip.id);
            const catClass = CATEGORY_COLORS[clip.category] || 'bg-studio-800 text-slate-300 border-studio-700';

            return (
              <div
                key={clip.id}
                className={`relative flex flex-col justify-between rounded-3xl bg-studio-900 border transition-all overflow-hidden ${
                  isSelected ? 'border-violet-500 ring-1 ring-violet-500/50' : 'border-studio-800 hover:border-studio-700'
                } glow-card`}
              >
                {/* 9:16 Preview Box */}
                <div className="relative aspect-[9/16] max-h-[340px] w-full bg-studio-950 flex items-center justify-center overflow-hidden group">
                  {clip.render_status === 'completed' && clip.output_path ? (
                    <video
                      src={`/api/v1/media/clip/${clip.id}`}
                      controls
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="relative w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-studio-900/80 to-studio-950">
                      <div className="w-14 h-14 rounded-2xl bg-violet-600/20 text-violet-400 flex items-center justify-center mb-3">
                        <Film className="w-7 h-7" />
                      </div>
                      <p className="text-xs font-semibold text-slate-300 max-w-[200px] line-clamp-3 italic">
                        {clip.hook || clip.title}
                      </p>
                      <span className="mt-3 text-[10px] text-slate-500 uppercase tracking-wider font-mono">
                        9:16 Vertical Cut
                      </span>
                    </div>
                  )}

                  {/* Checkbox overlay */}
                  <button
                    onClick={() => toggleSelectClip(clip.id)}
                    className="absolute top-3 left-3 p-1.5 rounded-xl bg-studio-950/80 backdrop-blur-md border border-studio-700 text-white z-10 hover:scale-105 transition-all"
                  >
                    {isSelected ? (
                      <Check className="w-4 h-4 text-violet-400" />
                    ) : (
                      <div className="w-4 h-4 rounded border border-slate-500"></div>
                    )}
                  </button>

                  {/* Viral Score Pill */}
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-studio-950/90 backdrop-blur-md border border-studio-700 flex items-center space-x-1.5 shadow-lg z-10">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span className="font-mono font-black text-xs text-white">{clip.engagement_score}</span>
                    <span className="text-[10px] text-slate-400">/100</span>
                  </div>

                  {/* Duration pill */}
                  <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg bg-studio-950/80 backdrop-blur-md text-[10px] font-mono text-slate-300 border border-studio-800 z-10">
                    {formatTime(clip.start_seconds)} - {formatTime(clip.end_seconds)} ({clip.duration}s)
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${catClass}`}>
                        {clip.category}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">Clip #{index + 1}</span>
                    </div>

                    <h3 className="font-bold text-sm sm:text-base text-white mt-2 line-clamp-2 leading-snug">
                      {clip.title}
                    </h3>

                    {/* AI explanation */}
                    <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed bg-studio-950/50 p-2.5 rounded-xl border border-studio-800/60">
                      💡 {clip.explanation}
                    </p>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-studio-800/80 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => onOpenStudio(clip)}
                        className="flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-studio-800 hover:bg-studio-700 text-slate-200 text-xs font-semibold border border-studio-700 transition-all"
                      >
                        <Sliders className="w-3.5 h-3.5 text-violet-400" />
                        <span>Studio Edit</span>
                      </button>

                      {clip.render_status === 'completed' ? (
                        <a
                          href={`/api/v1/media/clip/${clip.id}`}
                          download={`ClipGenius_${clip.id}.mp4`}
                          className="flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download MP4</span>
                        </a>
                      ) : clip.render_status === 'rendering' ? (
                        <button
                          disabled
                          className="flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-semibold border border-amber-500/30 animate-pulse"
                        >
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Rendering 9:16...</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => onRenderClip(clip.id)}
                          className="flex-1 flex items-center justify-center space-x-1.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-lg shadow-violet-600/20 transition-all"
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>Render 9:16</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setSocialModalClip(clip)}
                        className="flex-1 flex items-center justify-center space-x-1 py-1.5 rounded-lg bg-pink-500/10 hover:bg-pink-500/20 text-pink-400 text-[11px] font-semibold border border-pink-500/20 transition-all"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>Viral Hook & Social Kit</span>
                      </button>

                      <a
                        href={`/api/v1/clips/${clip.id}/subtitles.srt`}
                        download={`Clip_${clip.id}.srt`}
                        className="px-2.5 py-1.5 rounded-lg bg-studio-800 hover:bg-studio-700 text-slate-300 text-[11px] font-mono border border-studio-700 transition-all"
                        title="Download Subtitles (.srt)"
                      >
                        .SRT
                      </a>
                    </div>
                  </div>

                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Social Kit Modal */}
      <SocialKitModal
        isOpen={!!socialModalClip}
        onClose={() => setSocialModalClip(null)}
        clip={socialModalClip}
      />

    </div>
  );
}
