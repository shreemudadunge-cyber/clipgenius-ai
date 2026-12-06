import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, Sliders, Type, Film, Download, Check, Save, ArrowLeft, RefreshCw, Volume2 } from 'lucide-react';

export default function VideoStudio({ clip, project, onBack, onSaveClip, onRenderClip }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(clip.start_seconds);
  const [startSec, setStartSec] = useState(clip.start_seconds);
  const [endSec, setEndSec] = useState(clip.end_seconds);
  const [title, setTitle] = useState(clip.title);
  const [hook, setHook] = useState(clip.hook || '');
  const [cropPreset, setCropPreset] = useState(clip.crop_preset || 'blurred_fill');
  const [subtitles, setSubtitles] = useState(clip.subtitles_data || []);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const videoRef = useRef(null);

  const duration = Math.max(0.5, endSec - startSec);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = startSec;
    }
  }, [clip]);

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const cur = videoRef.current.currentTime;
    setCurrentTime(cur);
    if (cur >= endSec) {
      videoRef.current.pause();
      setIsPlaying(false);
      videoRef.current.currentTime = startSec;
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      if (videoRef.current.currentTime < startSec || videoRef.current.currentTime >= endSec) {
        videoRef.current.currentTime = startSec;
      }
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveClip(clip.id, {
        title,
        hook,
        start_seconds: Number(startSec),
        end_seconds: Number(endSec),
        crop_preset: cropPreset,
        subtitles_data: subtitles
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (e) {
      alert('Failed to save changes: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleWordChange = (index, newWord) => {
    const updated = [...subtitles];
    updated[index].word = newWord;
    setSubtitles(updated);
  };

  const toggleWordHighlight = (index) => {
    const updated = [...subtitles];
    updated[index].highlight = !updated[index].highlight;
    setSubtitles(updated);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      
      {/* Studio Header */}
      <div className="flex items-center justify-between bg-studio-900/60 p-5 rounded-3xl border border-studio-800">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-studio-800 hover:bg-studio-700 text-slate-300 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs uppercase font-bold text-violet-400 font-mono tracking-wider">Studio Editor</span>
              <span className="text-slate-600">•</span>
              <span className="text-xs text-slate-400">{project?.title}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-0.5 line-clamp-1">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            disabled={isSaving}
            onClick={handleSave}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-studio-800 hover:bg-studio-700 text-white border border-studio-700 transition-all"
          >
            {saveSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400">Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-violet-400" />
                <span>Save Changes</span>
              </>
            )}
          </button>

          <button
            onClick={() => onRenderClip(clip.id, cropPreset)}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-600/30 transition-all"
          >
            <Film className="w-4 h-4" />
            <span>Render 9:16 Video</span>
          </button>
        </div>
      </div>

      {/* Main Studio Work Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: 9:16 Visual Canvas (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 rounded-3xl bg-studio-900 border border-studio-800">
          <div className="relative aspect-[9/16] w-full max-w-[320px] rounded-2xl overflow-hidden bg-black shadow-2xl border border-studio-700 flex items-center justify-center">
            
            {/* Background Blur Simulation */}
            {cropPreset === 'blurred_fill' && (
              <video
                src={clip.render_status === 'completed' && clip.output_path ? `/api/v1/media/clip/${clip.id}` : `/api/v1/media/video/${project?.id}`}
                className="absolute inset-0 w-full h-full object-cover blur-md opacity-40 scale-125"
                muted
              />
            )}

            {/* Video Player */}
            <video
              ref={videoRef}
              src={clip.render_status === 'completed' && clip.output_path ? `/api/v1/media/clip/${clip.id}` : `/api/v1/media/video/${project?.id}`}
              onTimeUpdate={handleTimeUpdate}
              className={`relative z-10 w-full ${cropPreset === 'center_crop' ? 'h-full object-cover' : 'h-auto object-contain'}`}
              playsInline
            />

            {/* Simulated Dynamic Subtitles Overlay */}
            <div className="absolute bottom-12 inset-x-4 z-20 pointer-events-none text-center">
              <div className="inline-block px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-sm border border-black/40">
                <span className="font-extrabold text-xs sm:text-sm text-yellow-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] uppercase tracking-wide">
                  {subtitles.slice(0, 4).map(s => s.word).join(' ') || clip.hook}
                </span>
              </div>
            </div>

            {/* Play/Pause Center Button Overlay */}
            <button
              onClick={togglePlay}
              className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center z-30 transition-all opacity-0 hover:opacity-100"
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
            </button>
          </div>

          {/* Quick Playback Bar */}
          <div className="w-full max-w-[320px] mt-4 flex items-center justify-between text-xs font-mono text-slate-400">
            <button
              onClick={togglePlay}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-studio-800 hover:bg-studio-700 text-white font-semibold"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <span>{currentTime.toFixed(1)}s / {endSec.toFixed(1)}s</span>
          </div>
        </div>

        {/* Right Column: Controls, Timeline & Caption Editor (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Timeline Trimmer Card */}
          <div className="p-6 rounded-3xl bg-studio-900 border border-studio-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Sliders className="w-4 h-4 text-violet-400" />
                <span>Timeline Trimming & Duration</span>
              </h3>
              <span className="px-2.5 py-1 rounded-lg bg-violet-600/20 text-violet-300 font-mono text-xs font-bold">
                {duration.toFixed(1)} Seconds
              </span>
            </div>

            {/* Interactive sliders */}
            <div className="space-y-4 pt-2">
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Start Timestamp</span>
                  <span className="font-mono text-white font-bold">{Number(startSec).toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max={Math.max(1, endSec - 1)}
                  step="0.1"
                  value={startSec}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setStartSec(val);
                    if (videoRef.current) videoRef.current.currentTime = val;
                  }}
                  className="w-full accent-violet-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>End Timestamp</span>
                  <span className="font-mono text-white font-bold">{Number(endSec).toFixed(1)}s</span>
                </div>
                <input
                  type="range"
                  min={startSec + 1}
                  max={Math.max(endSec, project?.duration_seconds || endSec + 30)}
                  step="0.1"
                  value={endSec}
                  onChange={(e) => setEndSec(parseFloat(e.target.value))}
                  className="w-full accent-violet-500 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Aspect Ratio & Reframing Mode */}
          <div className="p-6 rounded-3xl bg-studio-900 border border-studio-800 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Film className="w-4 h-4 text-cyan-400" />
              <span>Smart 9:16 Vertical Reframing</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCropPreset('blurred_fill')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  cropPreset === 'blurred_fill'
                    ? 'bg-violet-600/20 border-violet-500 text-white'
                    : 'bg-studio-950 border-studio-800 text-slate-400 hover:border-studio-700'
                }`}
              >
                <div className="font-bold text-xs text-white">Dual-Layer Blurred Fill</div>
                <p className="text-[11px] text-slate-400 mt-1">Preserves full 16:9 view with blurred matching top/bottom fill.</p>
              </button>

              <button
                type="button"
                onClick={() => setCropPreset('center_crop')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  cropPreset === 'center_crop'
                    ? 'bg-violet-600/20 border-violet-500 text-white'
                    : 'bg-studio-950 border-studio-800 text-slate-400 hover:border-studio-700'
                }`}
              >
                <div className="font-bold text-xs text-white">Full Screen Center Crop</div>
                <p className="text-[11px] text-slate-400 mt-1">Fills 100% vertical viewport, centering on primary speaker.</p>
              </button>
            </div>
          </div>

          {/* Dynamic Captions & Text Editor */}
          <div className="p-6 rounded-3xl bg-studio-900 border border-studio-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Type className="w-4 h-4 text-amber-400" />
                <span>Word-Level Subtitles & Highlight Editor</span>
              </h3>
              <span className="text-[11px] text-slate-400">Click word to toggle highlight</span>
            </div>

            <div className="max-h-48 overflow-y-auto p-3 rounded-2xl bg-studio-950 border border-studio-800 flex flex-wrap gap-1.5">
              {subtitles.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No word-level captions detected for this slice.</p>
              ) : (
                subtitles.map((item, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center space-x-1 bg-studio-900 px-2 py-1 rounded-lg border border-studio-800"
                  >
                    <input
                      type="text"
                      value={item.word}
                      onChange={(e) => handleWordChange(idx, e.target.value)}
                      className={`text-xs font-semibold bg-transparent border-none focus:outline-none w-16 ${
                        item.highlight ? 'text-amber-300 font-bold' : 'text-slate-200'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => toggleWordHighlight(idx)}
                      className={`text-[9px] px-1 py-0.5 rounded font-mono ${
                        item.highlight ? 'bg-amber-400 text-black font-bold' : 'bg-studio-800 text-slate-500'
                      }`}
                      title="Toggle viral highlight"
                    >
                      ★
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Clip Meta fields */}
          <div className="p-6 rounded-3xl bg-studio-900 border border-studio-800 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Clip Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-studio-950 border border-studio-800 text-white text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Opening Hook Headline</label>
              <input
                type="text"
                value={hook}
                onChange={(e) => setHook(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-studio-950 border border-studio-800 text-white text-xs"
              />
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
