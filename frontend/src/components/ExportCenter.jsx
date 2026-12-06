import React, { useState, useEffect } from 'react';
import { Download, Film, CheckCircle, Clock, AlertCircle, FileArchive, ArrowRight } from 'lucide-react';

export default function ExportCenter({ clips, onRefresh }) {
  const [exportsList, setExportsList] = useState([]);
  const [renderedClips, setRenderedClips] = useState([]);

  useEffect(() => {
    // Filter completed clips from current project
    const ready = clips.filter(c => c.render_status === 'completed' && c.output_path);
    setRenderedClips(ready);
  }, [clips]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="bg-studio-900/60 p-6 rounded-3xl border border-studio-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-400"></span>
            <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Delivery Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
            Export Center & Downloads
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Publish-ready 9:16 MP4 vertical videos with hardcoded kinetic captions.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-400 bg-studio-950 px-4 py-2 rounded-2xl border border-studio-800">
          <span>Retention Policy: Media auto-cleaned after 48 hours</span>
        </div>
      </div>

      {/* Rendered MP4s Grid */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center space-x-2">
          <Film className="w-5 h-5 text-emerald-400" />
          <span>Rendered 9:16 Shorts ({renderedClips.length})</span>
        </h2>

        {renderedClips.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-studio-900/40 border border-studio-800">
            <Film className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">No rendered shorts yet</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Go to the Shorts Showcase or Studio and click &quot;Render 9:16 Video&quot; to burn captions and vertical framing.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {renderedClips.map((c) => (
              <div
                key={c.id}
                className="p-5 rounded-2xl bg-studio-900 border border-studio-800 flex flex-col justify-between space-y-4 glow-card"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Ready to Publish
                    </span>
                    <span className="text-xs font-mono text-violet-400 font-bold">{c.engagement_score}/100</span>
                  </div>

                  <h3 className="font-bold text-sm text-white mt-2.5 line-clamp-2">
                    {c.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1 italic">
                    {c.hook || c.transcript}
                  </p>

                  <div className="mt-3 flex items-center space-x-2 text-xs font-mono text-slate-500">
                    <span>{c.duration}s</span>
                    <span>•</span>
                    <span>720x1280 9:16</span>
                    <span>•</span>
                    <span className="capitalize">{c.crop_preset?.replace('_', ' ')}</span>
                  </div>
                </div>

                <a
                  href={`/api/v1/media/clip/${c.id}`}
                  download={`ClipGenius_${c.id}.mp4`}
                  className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg shadow-violet-600/20 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download MP4</span>
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
