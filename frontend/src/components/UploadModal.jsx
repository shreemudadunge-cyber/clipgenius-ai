import React, { useState, useRef } from 'react';
import { X, UploadCloud, Link as LinkIcon, Film, Check, Settings, Sparkles, AlertCircle } from 'lucide-react';

const CATEGORIES = [
  { id: 'Comedy', label: 'Comedy', desc: 'Jokes, funny punchlines, laughter', icon: '😂' },
  { id: 'Interesting', label: 'Interesting Facts', desc: 'Surprising revelations, statistics', icon: '🧠' },
  { id: 'Reactions', label: 'Shock & Reactions', desc: 'Unexpected responses, exclamations', icon: '😱' },
  { id: 'Motivation', label: 'Motivation', desc: 'Inspiring quotes, mindset, discipline', icon: '🔥' },
  { id: 'Education', label: 'Education / How-To', desc: 'Step-by-step clarity, tips', icon: '💡' },
  { id: 'Debate', label: 'Debate & Arguments', desc: 'Strong opinions, contrasting views', icon: '⚖️' },
  { id: 'Storytelling', label: 'Storytelling', desc: 'Suspense, narrative reveals', icon: '📖' },
  { id: 'Emotional', label: 'Emotional Moments', desc: 'Heartfelt, touching conversations', icon: '❤️' },
  { id: 'Gaming', label: 'Gaming Highlights', desc: 'Epic clutch moments, funny fails', icon: '🎮' },
  { id: 'Highlights', label: 'Key Highlights', desc: 'Top overall anchor moments', icon: '⭐' }
];

export default function UploadModal({ isOpen, onClose, onStartAnalysis }) {
  const [tab, setTab] = useState('file'); // 'file' or 'url'
  const [step, setStep] = useState(1); // 1: Upload, 2: Preferences
  const [selectedFile, setSelectedFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Preferences
  const [selectedCats, setSelectedCats] = useState(['Comedy', 'Interesting', 'Reactions']);
  const [durationPreset, setDurationPreset] = useState('30-45');
  const [language, setLanguage] = useState('auto');
  const [captionStyle, setCaptionStyle] = useState('kinetic_yellow');
  const [maxClips, setMaxClips] = useState(5);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleFileDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    setErrorMsg('');
    const files = e.dataTransfer?.files;
    if (files && files[0]) {
      validateAndSetFile(files[0]);
    }
  };

  const handleFileSelect = (e) => {
    setErrorMsg('');
    const files = e.target.files;
    if (files && files[0]) {
      validateAndSetFile(files[0]);
    }
  };

  const validateAndSetFile = (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['mp4', 'mov', 'webm', 'mkv'].includes(ext)) {
      setErrorMsg('Unsupported format. Please select an MP4, MOV, or WebM file.');
      return;
    }
    setSelectedFile(file);
    if (!projectTitle) {
      setProjectTitle(file.name.replace(/\.[^/.]+$/, ""));
    }
  };

  const toggleCategory = (catId) => {
    if (selectedCats.includes(catId)) {
      if (selectedCats.length > 1) {
        setSelectedCats(selectedCats.filter(c => c !== catId));
      }
    } else {
      setSelectedCats([...selectedCats, catId]);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile && !videoUrl) {
      setErrorMsg('Please select a video file or enter a valid URL.');
      return;
    }
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      await onStartAnalysis({
        file: selectedFile,
        videoUrl: videoUrl,
        title: projectTitle || 'Viral Video Project',
        categories: selectedCats,
        durationPreset,
        language,
        captionStyle,
        maxClips
      });
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to initialize project.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-studio-900 border border-studio-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-studio-800 bg-studio-950/50">
          <div className="flex items-center space-x-2">
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-violet-600/20 text-violet-400">
              <Sparkles className="w-4 h-4" />
            </span>
            <h2 className="font-bold text-white text-base sm:text-lg">
              {step === 1 ? 'Upload Source Video' : 'AI Analysis Settings'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-studio-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center border-b border-studio-800 bg-studio-950/30 px-6 py-2.5">
          <div className="flex items-center space-x-2 text-xs">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
              step === 1 ? 'bg-violet-600 text-white' : 'bg-emerald-500 text-white'
            }`}>
              1
            </span>
            <span className={step === 1 ? 'text-white font-medium' : 'text-slate-400'}>Select Video</span>
            <span className="text-slate-600">→</span>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
              step === 2 ? 'bg-violet-600 text-white' : 'bg-studio-800 text-slate-400'
            }`}>
              2
            </span>
            <span className={step === 2 ? 'text-white font-medium' : 'text-slate-400'}>Moment Preferences</span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {errorMsg && (
            <div className="flex items-center space-x-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-5">
              {/* Tabs */}
              <div className="flex space-x-1 p-1 bg-studio-950 rounded-xl border border-studio-800">
                <button
                  type="button"
                  onClick={() => setTab('file')}
                  className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                    tab === 'file' ? 'bg-studio-800 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload File (MP4, MOV, WebM)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('url')}
                  className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                    tab === 'url' ? 'bg-studio-800 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LinkIcon className="w-4 h-4" />
                  <span>Import Video URL</span>
                </button>
              </div>

              {tab === 'file' ? (
                <div>
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleFileDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative cursor-pointer flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed transition-all ${
                      isDragging
                        ? 'border-violet-500 bg-violet-500/10'
                        : selectedFile
                        ? 'border-emerald-500/50 bg-emerald-500/5'
                        : 'border-studio-700 hover:border-violet-500/50 bg-studio-950/50'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="video/mp4,video/mov,video/webm,video/quicktime"
                      className="hidden"
                      onChange={handleFileSelect}
                    />

                    {selectedFile ? (
                      <div className="text-center">
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center mb-3">
                          <Check className="w-6 h-6" />
                        </div>
                        <p className="font-bold text-white text-sm">{selectedFile.name}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB • Click or drag to replace
                        </p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="w-12 h-12 rounded-xl bg-violet-600/20 text-violet-400 mx-auto flex items-center justify-center mb-3">
                          <UploadCloud className="w-6 h-6" />
                        </div>
                        <p className="font-bold text-white text-sm">Drag and drop your long video here</p>
                        <p className="text-xs text-slate-400 mt-1">or click to browse from device</p>
                        <p className="text-[11px] text-slate-500 mt-3 font-mono">Supports MP4, MOV, WebM up to 2GB</p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-300">
                    Video URL (YouTube, Vimeo, Podcast direct link)
                  </label>
                  <input
                    type="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={videoUrl}
                    onChange={(e) => {
                      setVideoUrl(e.target.value);
                      if (!projectTitle) setProjectTitle('Online Video Clip');
                    }}
                    className="w-full px-4 py-3 rounded-xl bg-studio-950 border border-studio-800 text-white text-sm focus:outline-none focus:border-violet-500"
                  />
                  <p className="text-[11px] text-slate-500">Only authorized public videos will be downloaded for processing.</p>
                </div>
              )}

              {/* Title input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">Project Title</label>
                <input
                  type="text"
                  placeholder="e.g. Nikhil Kamath Podcast Ep 4"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-studio-950 border border-studio-800 text-white text-sm focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
          ) : (
            /* Step 2: Preferences */
            <div className="space-y-6">
              
              {/* Category Pills */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  What moments should AI prioritize? (Select 1 or more)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {CATEGORIES.map((cat) => {
                    const isSelected = selectedCats.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className={`flex items-start space-x-2.5 p-2.5 rounded-xl text-left border transition-all ${
                          isSelected
                            ? 'bg-violet-600/20 border-violet-500/60 text-white'
                            : 'bg-studio-950 border-studio-800 text-slate-400 hover:border-studio-700'
                        }`}
                      >
                        <span className="text-lg">{cat.icon}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold truncate text-white">{cat.label}</p>
                          <p className="text-[10px] text-slate-400 line-clamp-1">{cat.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Duration Preset & Language */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Target Short Duration</label>
                  <select
                    value={durationPreset}
                    onChange={(e) => setDurationPreset(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-studio-950 border border-studio-800 text-white text-xs focus:outline-none focus:border-violet-500"
                  >
                    <option value="15-30">15 – 30 Seconds (Quick Hooks)</option>
                    <option value="30-45">30 – 45 Seconds (Recommended)</option>
                    <option value="45-60">45 – 60 Seconds (Detailed Stories)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Spoken Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-studio-950 border border-studio-800 text-white text-xs focus:outline-none focus:border-violet-500"
                  >
                    <option value="auto">Auto-Detect Language</option>
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिंदी)</option>
                    <option value="mr">Marathi (मराठी)</option>
                    <option value="es">Spanish</option>
                  </select>
                </div>
              </div>

              {/* Caption Styles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Subtitles Theme</label>
                  <select
                    value={captionStyle}
                    onChange={(e) => setCaptionStyle(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-studio-950 border border-studio-800 text-white text-xs focus:outline-none focus:border-violet-500"
                  >
                    <option value="kinetic_yellow">Kinetic Yellow Highlights (MrBeast style)</option>
                    <option value="neon_cyan">Neon Cyan Glow</option>
                    <option value="hot_red">Hot Red Accent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Max Candidate Shorts</label>
                  <select
                    value={maxClips}
                    onChange={(e) => setMaxClips(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-studio-950 border border-studio-800 text-white text-xs focus:outline-none focus:border-violet-500"
                  >
                    <option value={3}>3 Top Shorts</option>
                    <option value={5}>5 Top Shorts (Recommended)</option>
                    <option value={8}>8 Shorts</option>
                    <option value={10}>10 Shorts</option>
                  </select>
                </div>
              </div>

            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-studio-800 bg-studio-950">
          {step === 2 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
            >
              ← Back to File
            </button>
          ) : (
            <div></div>
          )}

          {step === 1 ? (
            <button
              type="button"
              disabled={!selectedFile && !videoUrl}
              onClick={() => {
                if (!selectedFile && !videoUrl) {
                  setErrorMsg('Please select a video file or enter URL.');
                  return;
                }
                setStep(2);
              }}
              className="px-6 py-2.5 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white transition-all shadow-lg shadow-violet-600/20"
            >
              Next: Moment Settings →
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="flex items-center space-x-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white transition-all shadow-lg shadow-violet-600/30"
            >
              {isSubmitting ? (
                <span>Uploading & Starting...</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Start AI Video Analysis</span>
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
