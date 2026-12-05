import React, { useState } from 'react';
import {
  AlertCircle,
  Download,
  Loader2,
  Music2,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  AMBIENT_PRESETS,
  type AmbientPresetId,
} from '../utils/ambientAudio';
import {
  generateMusicViaApi,
  type GeneratedMusicTrack,
  type LyriaModelId,
} from '../utils/api';

interface MusicStudioViewProps {
  isPlaying: boolean;
  musicSource: 'ambient' | 'lyria';
  ambientPreset: AmbientPresetId;
  volume: number;
  lyriaTrack: GeneratedMusicTrack | null;
  onTogglePlay: () => void;
  onSelectAmbientPreset: (preset: AmbientPresetId) => void;
  onVolumeChange: (v: number) => void;
  onLyriaTrackGenerated: (track: GeneratedMusicTrack, autoplayAsBackground: boolean) => void;
  onSwitchSource: (source: 'ambient' | 'lyria') => void;
}

const PROMPT_IDEAS = [
  'Chill lo-fi Rhodes chords with warm vinyl texture and soft brush drums for Instagram studio focus',
  'Upbeat sun-drenched indie electronic groove with crisp claps for a 30-second Instagram Reel',
  'Dreamy midnight synthwave pad with warm analog bass and gentle arpeggios, instrumental only',
];

export const MusicStudioView: React.FC<MusicStudioViewProps> = ({
  isPlaying,
  musicSource,
  ambientPreset,
  volume,
  lyriaTrack,
  onTogglePlay,
  onSelectAmbientPreset,
  onVolumeChange,
  onLyriaTrackGenerated,
  onSwitchSource,
}) => {
  const [prompt, setPrompt] = useState(PROMPT_IDEAS[0]);
  const [model, setModel] = useState<LyriaModelId>('lyria-3-clip-preview');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const track = await generateMusicViaApi(prompt, model);
      onLyriaTrackGenerated(track, true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate music track. Please retry.'
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          Background Music &amp; Lyria Audio Studio
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Play built-in ambient background music while auditing, or generate custom Reel and workspace tracks using Lyria 3.
        </p>
      </div>

      {/* Built-In Ambient Background Synth */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-[#e1306c]/30 dark:border-[#e1306c]/35 bg-gradient-to-br from-rose-50/60 via-white to-purple-50/60 dark:from-[#1b102c] dark:via-[#140e21] dark:to-[#1f0f24] p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#833ab4] via-[#e1306c] to-[#f77737] text-white flex items-center justify-center shadow-sm shrink-0">
              <Music2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Built-In Ambient Background Music
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Plays continuously across all workspace tabs using the Web Audio harmonic synthesizer.
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              if (musicSource !== 'ambient') {
                onSwitchSource('ambient');
              } else {
                onTogglePlay();
              }
            }}
            className="cinema-cta inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] text-white shadow-sm whitespace-nowrap shrink-0"
          >
            {isPlaying && musicSource === 'ambient' ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Pause Ambient</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Play Ambient</span>
              </>
            )}
          </motion.button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {AMBIENT_PRESETS.map((preset) => {
            const selected = ambientPreset === preset.id;
            return (
              <motion.button
                key={preset.id}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectAmbientPreset(preset.id)}
                className={`text-left p-4 rounded-xl border transition-all ${
                  selected
                    ? 'border-[#e1306c] bg-rose-50/70 dark:bg-[#231438] shadow-sm'
                    : 'border-slate-200 dark:border-[#2a1f42] bg-white/80 dark:bg-[#110b1c] hover:border-[#833ab4]/60'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {preset.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
                  {preset.bpmLabel}
                </p>
              </motion.button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <Volume2 className="w-4 h-4 text-[#e1306c] shrink-0" />
          <label htmlFor="studio-volume" className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
            Background Volume
          </label>
          <input
            id="studio-volume"
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="flex-1 max-w-xs accent-[#e1306c]"
          />
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums w-10 text-right">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </motion.section>

      {/* Lyria 3 AI Track Generator */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06 }}
        className="rounded-xl border border-slate-200 dark:border-[#2a1f42] bg-white dark:bg-[#140e21] p-6 space-y-5"
      >
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Generate Custom Track with Lyria 3
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create MP3 audio via <span className="font-mono">lyria-3-clip-preview</span> (up to 30s clips) or{' '}
            <span className="font-mono">lyria-3-pro-preview</span> (full-length tracks). Requires a billing-enabled API key.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: 'lyria-3-clip-preview' as const,
                  title: 'Lyria 3 Clip (Up to 30s)',
                  desc: 'Fast MP3 loops for Reels, Stories, or short workspace loops.',
                },
                {
                  id: 'lyria-3-pro-preview' as const,
                  title: 'Lyria 3 Pro (Full Track)',
                  desc: 'Full-length instrumental or vocal arrangement.',
                },
              ]
            ).map((opt) => {
              const active = model === opt.id;
              return (
                <motion.button
                  key={opt.id}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setModel(opt.id)}
                  className={`text-left p-4 rounded-xl border transition-all ${
                    active
                      ? 'border-[#f77737] bg-amber-50/50 dark:bg-[#23152e]'
                      : 'border-slate-200 dark:border-[#2a1f42] hover:border-slate-300 dark:hover:border-[#44316b]'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {opt.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{opt.desc}</p>
                </motion.button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="lyria-prompt"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Music Prompt (mood, instruments, tempo, style)
            </label>
            <textarea
              id="lyria-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the background music or Reel track you want to generate..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-[#2e2247] bg-white dark:bg-[#0d0817] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#e1306c]"
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {PROMPT_IDEAS.map((idea, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrompt(idea)}
                  className="text-left text-[11px] px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#2a1f42] text-slate-600 dark:text-slate-300 hover:border-[#e1306c]/60 transition-colors"
                >
                  Preset {idx + 1}: {idea.slice(0, 44)}...
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              type="submit"
              disabled={generating}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="cinema-cta inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-gradient-to-r from-[#405de6] via-[#c13584] to-[#f77737] text-white disabled:opacity-60 shadow-sm"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Composing Track...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate with {model === 'lyria-3-pro-preview' ? 'Lyria Pro' : 'Lyria Clip'}</span>
                </>
              )}
            </motion.button>
          </div>
        </form>

        {error && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={handleGenerate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 text-white hover:bg-red-700 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        )}

        {lyriaTrack && (
          <div className="rounded-xl border border-[#833ab4]/40 bg-slate-50 dark:bg-[#0d0817] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Generated Track Ready
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {lyriaTrack.modelUsed} · {lyriaTrack.mimeType}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchSource('lyria')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[#e1306c] text-white hover:bg-[#c13584]"
                >
                  {isPlaying && musicSource === 'lyria' ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Playing in Background
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Loop as Background
                    </>
                  )}
                </button>
                <a
                  href={lyriaTrack.audioDataUrl}
                  download={`instaaudit_${lyriaTrack.modelUsed}.mp3`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#2e2247] text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-[#191129]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download MP3
                </a>
              </div>
            </div>

            <audio controls src={lyriaTrack.audioDataUrl} className="w-full" />

            {lyriaTrack.lyrics && (
              <div className="pt-2 border-t border-slate-200 dark:border-[#2a1f42]">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Track Notes / Lyrics
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line">
                  {lyriaTrack.lyrics}
                </p>
              </div>
            )}
          </div>
        )}
      </motion.section>
    </div>
  );
};
