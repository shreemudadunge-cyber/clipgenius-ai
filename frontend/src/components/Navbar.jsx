import React from 'react';
import { Sparkles, Video, Film, Sliders, Download, PlusCircle, Activity } from 'lucide-react';

export default function Navbar({ activePage, setActivePage, onOpenUpload, activeProject }) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-studio-800/80 bg-studio-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActivePage('dashboard')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-slate-400">
                ClipGenius<span className="text-violet-400">.AI</span>
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">
                v1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">Long Video to Viral Shorts Generator</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center space-x-1 bg-studio-900/60 p-1 rounded-xl border border-studio-800">
          <button
            onClick={() => setActivePage('dashboard')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activePage === 'dashboard'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-studio-800/60'
            }`}
          >
            Dashboard
          </button>

          {activeProject && (
            <>
              <button
                onClick={() => setActivePage('pipeline')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activePage === 'pipeline'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-studio-800/60'
                }`}
              >
                <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                <span>AI Pipeline</span>
              </button>

              <button
                onClick={() => setActivePage('shorts')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activePage === 'shorts'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-studio-800/60'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Shorts</span>
              </button>

              <button
                onClick={() => setActivePage('studio')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activePage === 'studio'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-studio-800/60'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Studio</span>
              </button>
            </>
          )}

          <button
            onClick={() => setActivePage('exports')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activePage === 'exports'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-studio-800/60'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Center</span>
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center space-x-3">
          <div className="hidden lg:flex items-center space-x-2 text-xs font-mono text-slate-400 bg-studio-900/80 px-2.5 py-1 rounded-lg border border-studio-800">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span>Whisper + FFmpeg Ready</span>
          </div>

          <button
            onClick={onOpenUpload}
            className="flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-lg shadow-violet-600/20 active:scale-95 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Video</span>
          </button>
        </div>

      </div>
    </header>
  );
}
