import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle, AlertTriangle, Sparkles, Film, ArrowRight } from 'lucide-react';

const PIPELINE_STEPS = [
  { threshold: 15, title: 'Probing & Media Validation', desc: 'Analyzing resolution, codec, duration, and audio stream integrity.' },
  { threshold: 30, title: 'Audio Waveform Extraction', desc: 'Demuxing high-fidelity 16kHz mono audio PCM stream via FFmpeg.' },
  { threshold: 50, title: 'Whisper AI Speech Recognition', desc: 'Generating multilingual token-level and word-level timestamps.' },
  { threshold: 75, title: 'AI Moment Mining & Classification', desc: 'Detecting punchlines, shock cues, and natural conversational boundaries.' },
  { threshold: 90, title: 'Viral Potential Scoring', desc: 'Evaluating hook strength (25%), pacing (10%), clarity, and emotional impact.' },
  { threshold: 100, title: 'Candidate Shorts Ready', desc: 'Vertical reframing profiles and dynamic caption data prepared.' }
];

export default function PipelineProgress({ project, onComplete, onBackToDashboard }) {
  const [jobStatus, setJobStatus] = useState({
    progress: 5,
    step_label: 'Initializing pipeline...',
    status: 'running',
    error_message: null
  });

  useEffect(() => {
    if (!project) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/v1/projects/${project.id}/status`);
        if (res.ok) {
          const data = await res.json();
          setJobStatus(data);

          if (data.status === 'completed') {
            clearInterval(interval);
            setTimeout(() => {
              onComplete();
            }, 1200);
          } else if (data.status === 'failed') {
            clearInterval(interval);
          }
        }
      } catch (err) {
        console.error('Error polling status:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [project, onComplete]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-semibold uppercase tracking-wider">
          <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span>Automated AI Pipeline</span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">
          Analyzing &quot;<span className="text-violet-400">{project?.title}</span>&quot;
        </h1>
        <p className="text-sm text-slate-400">
          ClipGenius AI is scanning acoustic energy, dialogue density, and viral narrative structures.
        </p>
      </div>

      {/* Main Progress Card */}
      <div className="p-8 rounded-3xl bg-studio-900/90 border border-studio-800 shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div className="space-y-0.5">
            <span className="text-xs uppercase font-bold text-slate-500 tracking-wider">Current Pipeline Stage</span>
            <h3 className="text-lg font-bold text-white flex items-center space-x-2">
              <span>{jobStatus.step_label}</span>
              {jobStatus.status === 'running' && (
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              )}
            </h3>
          </div>
          <div className="text-right">
            <span className="text-3xl font-black font-mono text-violet-400">{jobStatus.progress}%</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-3 rounded-full bg-studio-950 overflow-hidden p-0.5 border border-studio-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-400 transition-all duration-500 shadow-lg shadow-violet-500/50"
            style={{ width: `${Math.max(5, jobStatus.progress)}%` }}
          ></div>
        </div>

        {/* Error notification if failed */}
        {jobStatus.status === 'failed' && (
          <div className="mt-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400 mt-0.5" />
            <div className="flex-1 text-xs">
              <p className="font-bold">Pipeline encountered an issue:</p>
              <p className="mt-1 text-slate-400">{jobStatus.error_message || 'Video processing failed. Please check video format.'}</p>
              <button
                onClick={onBackToDashboard}
                className="mt-3 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        )}

        {/* Success button */}
        {jobStatus.status === 'completed' && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center justify-between">
            <div className="flex items-center space-x-3 text-xs font-semibold">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
              <span>All viral candidate moments successfully extracted!</span>
            </div>
            <button
              onClick={onComplete}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition-all shadow-lg shadow-emerald-500/20"
            >
              <span>View Generated Shorts</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Pipeline Step Checklist */}
        <div className="mt-8 pt-8 border-t border-studio-800/80 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Processing Stages</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PIPELINE_STEPS.map((s, idx) => {
              const isPast = jobStatus.progress >= s.threshold;
              const isCurrent = jobStatus.progress < s.threshold && (idx === 0 || jobStatus.progress >= PIPELINE_STEPS[idx-1].threshold);

              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isPast
                      ? 'bg-studio-950/60 border-emerald-500/30 text-white'
                      : isCurrent
                      ? 'bg-violet-600/10 border-violet-500/50 text-white glow-violet'
                      : 'bg-studio-950/20 border-studio-800/40 text-slate-500'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold ${
                      isPast
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : isCurrent
                        ? 'bg-violet-600 text-white animate-pulse'
                        : 'bg-studio-800 text-slate-500'
                    }`}>
                      {isPast ? '✓' : idx + 1}
                    </span>
                    <span className="font-bold text-xs">{s.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 pl-8 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
