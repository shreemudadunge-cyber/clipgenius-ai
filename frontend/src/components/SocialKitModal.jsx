import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Sparkles, Share2, Hash, Video } from 'lucide-react';

export default function SocialKitModal({ isOpen, onClose, clip }) {
  const [socialData, setSocialData] = useState(null);
  const [activePlatform, setActivePlatform] = useState('youtube');
  const [copiedKey, setCopiedKey] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (clip && isOpen) {
      setLoading(true);
      fetch(`/api/v1/clips/${clip.id}/social-kit`)
        .then(res => res.json())
        .then(data => {
          setSocialData(data);
          setLoading(false);
        })
        .catch(err => {
          console.error('Error fetching social kit:', err);
          setLoading(false);
        });
    }
  }, [clip, isOpen]);

  if (!isOpen || !clip) return null;

  const copyToClipboard = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-studio-900 border border-studio-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-studio-800 bg-studio-950/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-500 to-violet-600 flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-white text-base sm:text-lg">AI Viral Hook & Social Kit</h2>
              <p className="text-xs text-slate-400">One-click copy tailored metadata for all social platforms</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-studio-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {loading || !socialData ? (
            <div className="py-12 text-center text-slate-400 text-sm animate-pulse">
              Generating viral titles & hashtags with AI...
            </div>
          ) : (
            <>
              {/* On-Screen Hook Banner */}
              <div className="p-4 rounded-2xl bg-violet-600/10 border border-violet-500/30 flex items-start justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-violet-400 tracking-wider">Opening Viral Hook</span>
                  <p className="text-sm font-extrabold text-white mt-1 italic">&quot;{socialData.hook}&quot;</p>
                </div>
                <button
                  onClick={() => copyToClipboard(socialData.hook, 'hook')}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold"
                >
                  {copiedKey === 'hook' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'hook' ? 'Copied' : 'Copy Hook'}</span>
                </button>
              </div>

              {/* Platform Selector Tabs */}
              <div className="flex space-x-2 border-b border-studio-800 pb-2">
                <button
                  onClick={() => setActivePlatform('youtube')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activePlatform === 'youtube'
                      ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
                      : 'text-slate-400 hover:text-white hover:bg-studio-800'
                  }`}
                >
                  <span>YouTube Shorts</span>
                </button>

                <button
                  onClick={() => setActivePlatform('tiktok')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activePlatform === 'tiktok'
                      ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/20'
                      : 'text-slate-400 hover:text-white hover:bg-studio-800'
                  }`}
                >
                  <span>TikTok</span>
                </button>

                <button
                  onClick={() => setActivePlatform('instagram')}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activePlatform === 'instagram'
                      ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-lg shadow-pink-600/20'
                      : 'text-slate-400 hover:text-white hover:bg-studio-800'
                  }`}
                >
                  <span>Instagram Reels</span>
                </button>
              </div>

              {/* Platform Content Card */}
              {activePlatform === 'youtube' && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="font-semibold text-slate-300">YouTube Shorts Title</span>
                      <button
                        onClick={() => copyToClipboard(socialData.platforms.youtube.title, 'yt_title')}
                        className="text-violet-400 hover:text-violet-300 flex items-center space-x-1"
                      >
                        {copiedKey === 'yt_title' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'yt_title' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <div className="p-3 rounded-xl bg-studio-950 border border-studio-800 text-white text-xs font-semibold">
                      {socialData.platforms.youtube.title}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="font-semibold text-slate-300">Description & Tags</span>
                      <button
                        onClick={() => copyToClipboard(socialData.platforms.youtube.description, 'yt_desc')}
                        className="text-violet-400 hover:text-violet-300 flex items-center space-x-1"
                      >
                        {copiedKey === 'yt_desc' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'yt_desc' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={5}
                      value={socialData.platforms.youtube.description}
                      className="w-full p-3 rounded-xl bg-studio-950 border border-studio-800 text-slate-300 text-xs font-mono resize-none focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {activePlatform === 'tiktok' && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="font-semibold text-slate-300">TikTok Caption & Hashtags</span>
                      <button
                        onClick={() => copyToClipboard(socialData.platforms.tiktok.caption, 'tt_cap')}
                        className="text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
                      >
                        {copiedKey === 'tt_cap' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'tt_cap' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={4}
                      value={socialData.platforms.tiktok.caption}
                      className="w-full p-3 rounded-xl bg-studio-950 border border-studio-800 text-slate-200 text-xs font-mono resize-none focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {activePlatform === 'instagram' && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span className="font-semibold text-slate-300">Reels Caption with Call-to-Action</span>
                      <button
                        onClick={() => copyToClipboard(socialData.platforms.instagram.caption, 'ig_cap')}
                        className="text-pink-400 hover:text-pink-300 flex items-center space-x-1"
                      >
                        {copiedKey === 'ig_cap' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedKey === 'ig_cap' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={6}
                      value={socialData.platforms.instagram.caption}
                      className="w-full p-3 rounded-xl bg-studio-950 border border-studio-800 text-slate-200 text-xs font-mono resize-none focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Subtitles SRT Direct Download Link */}
              <div className="pt-4 border-t border-studio-800 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Need separate subtitle file?</span>
                <a
                  href={`/api/v1/clips/${clip.id}/subtitles.srt`}
                  download={`Clip_${clip.id}_subtitles.srt`}
                  className="px-4 py-2 rounded-xl bg-studio-800 hover:bg-studio-700 text-white text-xs font-bold border border-studio-700 transition-all"
                >
                  Download .SRT Subtitles
                </a>
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
}
