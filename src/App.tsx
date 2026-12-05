import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Music2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { AccountSetupView } from './components/AccountSetupView';
import { AuditView } from './components/AuditView';
import { MusicStudioView } from './components/MusicStudioView';
import { OverviewView } from './components/OverviewView';
import { RoadmapView } from './components/RoadmapView';
import { createDemoWorkspaceAccount, createEmptyWorkspaceAccount } from './data/demoAccount';
import type {
  AccountSetup,
  ActiveTab,
  AuditReport,
  WorkspaceAccount,
} from './types';
import {
  AMBIENT_PRESETS,
  ambientAudioEngine,
  type AmbientPresetId,
} from './utils/ambientAudio';
import type { GeneratedMusicTrack } from './utils/api';
import { calculateAccountMetrics } from './utils/metrics';
import {
  loadActiveAccountId,
  loadStoredAccounts,
  loadStoredTheme,
  saveActiveAccountId,
  saveStoredAccounts,
  saveStoredTheme,
} from './utils/storage';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'setup', label: '1. Account Setup', icon: UserCheck },
  { id: 'audit', label: '2. Audit Report', icon: BarChart3 },
  { id: 'music', label: 'Background Music', icon: Music2 },
  { id: 'roadmap', label: 'Modules 4–7 Schema', icon: Layers },
];

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadStoredTheme());
  const [accounts, setAccounts] = useState<WorkspaceAccount[]>(() => {
    const stored = loadStoredAccounts();
    return stored.length > 0 ? stored : [createEmptyWorkspaceAccount()];
  });
  const [activeId, setActiveId] = useState<string>(() => {
    const storedAccounts = loadStoredAccounts();
    const savedId = loadActiveAccountId();
    if (savedId && storedAccounts.some((a) => a.id === savedId)) {
      return savedId;
    }
    return storedAccounts[0]?.id ?? '';
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [autoRunAudit, setAutoRunAudit] = useState(false);

  // Background Music state
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicSource, setMusicSource] = useState<'ambient' | 'lyria'>('ambient');
  const [ambientPreset, setAmbientPreset] = useState<AmbientPresetId>('sunset-lofi');
  const [musicVolume, setMusicVolume] = useState(0.35);
  const [lyriaTrack, setLyriaTrack] = useState<GeneratedMusicTrack | null>(null);
  const lyriaAudioRef = useRef<HTMLAudioElement>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveStoredTheme(theme);
  }, [theme]);

  // Persist accounts & activeId
  useEffect(() => {
    saveStoredAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    if (activeId) {
      saveActiveAccountId(activeId);
    }
  }, [activeId]);

  // Sync audio playback state
  useEffect(() => {
    ambientAudioEngine.setVolume(musicVolume);
    if (lyriaAudioRef.current) {
      lyriaAudioRef.current.volume = musicVolume;
    }
  }, [musicVolume]);

  useEffect(() => {
    const audioEl = lyriaAudioRef.current;
    if (!musicPlaying) {
      ambientAudioEngine.stop();
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
      return;
    }

    if (musicSource === 'ambient') {
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
      void ambientAudioEngine.start(ambientPreset);
    } else if (musicSource === 'lyria' && lyriaTrack && audioEl) {
      ambientAudioEngine.stop();
      if (audioEl.src !== lyriaTrack.audioDataUrl) {
        audioEl.src = lyriaTrack.audioDataUrl;
      }
      void audioEl.play().catch(() => {
        setMusicPlaying(false);
      });
    }
  }, [musicPlaying, musicSource, ambientPreset, lyriaTrack]);

  useEffect(() => {
    return () => {
      ambientAudioEngine.stop();
    };
  }, []);

  const handleToggleMusic = () => {
    if (musicSource === 'lyria' && !lyriaTrack) {
      setMusicSource('ambient');
    }
    setMusicPlaying((prev) => !prev);
  };

  const handleSelectAmbientPreset = (preset: AmbientPresetId) => {
    setAmbientPreset(preset);
    ambientAudioEngine.setPreset(preset);
    setMusicSource('ambient');
    setMusicPlaying(true);
  };

  const handleLyriaTrackGenerated = (
    track: GeneratedMusicTrack,
    autoplayAsBackground: boolean
  ) => {
    setLyriaTrack(track);
    if (autoplayAsBackground) {
      setMusicSource('lyria');
      setMusicPlaying(true);
    }
  };

  const handleSwitchMusicSource = (source: 'ambient' | 'lyria') => {
    if (source === 'lyria' && !lyriaTrack) return;
    setMusicSource(source);
    setMusicPlaying(true);
  };

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeId) ?? accounts[0],
    [accounts, activeId]
  );

  useEffect(() => {
    if (activeAccount && activeAccount.id !== activeId) {
      setActiveId(activeAccount.id);
    }
  }, [activeAccount, activeId]);

  const metrics = useMemo(
    () => calculateAccountMetrics(activeAccount?.posts ?? []),
    [activeAccount?.posts]
  );

  const updateActiveAccount = (updater: (prev: WorkspaceAccount) => WorkspaceAccount) => {
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === activeAccount.id
          ? { ...updater(acc), updatedAt: new Date().toISOString() }
          : acc
      )
    );
  };

  const handleCreateAccount = () => {
    const created = createEmptyWorkspaceAccount();
    setAccounts((prev) => [created, ...prev]);
    setActiveId(created.id);
    setActiveTab('setup');
    setMobileNavOpen(false);
  };

  const handleLoadDemoData = () => {
    const existingDemo = accounts.find((a) => a.isDemo);
    if (existingDemo) {
      const freshDemo = createDemoWorkspaceAccount();
      setAccounts((prev) =>
        prev.map((a) => (a.id === existingDemo.id ? freshDemo : a))
      );
      setActiveId(freshDemo.id);
    } else {
      const demo = createDemoWorkspaceAccount();
      setAccounts((prev) => [demo, ...prev]);
      setActiveId(demo.id);
    }
    setActiveTab('overview');
    setMobileNavOpen(false);
  };

  const handleDeleteCurrentAccount = () => {
    if (accounts.length <= 1) {
      const fresh = createEmptyWorkspaceAccount();
      setAccounts([fresh]);
      setActiveId(fresh.id);
      return;
    }
    const remaining = accounts.filter((a) => a.id !== activeAccount.id);
    setAccounts(remaining);
    setActiveId(remaining[0].id);
  };

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Overview';

  const accountLabel =
    activeAccount.setup.handle.trim() ||
    activeAccount.setup.instagramUrl?.trim() ||
    activeAccount.setup.displayName.trim() ||
    'Untitled Account';

  const currentPresetLabel =
    AMBIENT_PRESETS.find((p) => p.id === ambientPreset)?.label ?? 'Sunset Lo-Fi';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#130d20] border-r border-slate-200 dark:border-[#2a1f42]">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-[#2a1f42] shrink-0">
        <div className="flex items-center gap-2.5">
          <span
            className="w-6 h-6 rounded-md bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] shrink-0 shadow-sm"
            aria-hidden="true"
          />
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            InstaAudit Planner
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="md:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1f1633]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Account Switcher */}
      <div className="p-4 border-b border-slate-200 dark:border-[#2a1f42] space-y-2.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="account-switcher"
            className="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Active Account
          </label>
          <button
            type="button"
            onClick={handleDeleteCurrentAccount}
            title="Reset or remove active account"
            aria-label="Remove active account"
            className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
        <select
          id="account-switcher"
          value={activeAccount.id}
          onChange={(e) => setActiveId(e.target.value)}
          className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#32254d] bg-slate-50 dark:bg-[#0d0817] text-slate-900 dark:text-slate-100 truncate"
        >
          {accounts.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.setup.handle.trim() ||
                acc.setup.instagramUrl?.trim() ||
                acc.setup.displayName.trim() ||
                'Untitled Account'}
              {acc.isDemo ? ' (Demo)' : ''}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleCreateAccount}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 dark:border-[#405de6]/50 text-indigo-700 dark:text-indigo-300 bg-indigo-50/50 dark:bg-[#405de6]/15 hover:bg-indigo-100/70 dark:hover:bg-[#405de6]/25 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleLoadDemoData}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-amber-200 dark:border-[#f77737]/50 text-amber-800 dark:text-amber-300 bg-amber-50/60 dark:bg-[#f77737]/15 hover:bg-amber-100/70 dark:hover:bg-[#f77737]/25 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Demo
          </motion.button>
        </div>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Workspace modules">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`relative w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'text-indigo-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1e1532] hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="activeSidebarNavBg"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-lg bg-gradient-to-r from-indigo-50 via-rose-50 to-amber-50/80 dark:from-[#833ab4]/35 dark:via-[#e1306c]/30 dark:to-[#f77737]/25 border border-rose-200/70 dark:border-[#e1306c]/40"
                />
              )}
              <Icon
                className={`relative z-10 w-4 h-4 shrink-0 ${
                  active ? 'text-[#e1306c] dark:text-[#f77737]' : ''
                }`}
              />
              <span className="relative z-10 truncate">{item.label}</span>
            </motion.button>
          );
        })}
      </nav>

      {/* Compact Background Music Widget + Theme Toggle */}
      <div className="p-4 border-t border-slate-200 dark:border-[#2a1f42] space-y-3 shrink-0">
        <div className="rounded-xl border border-slate-200 dark:border-[#32244d] bg-slate-50/80 dark:bg-[#0e0919] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('music');
                setMobileNavOpen(false);
              }}
              className="text-left min-w-0"
            >
              <p className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                {musicSource === 'lyria' && lyriaTrack
                  ? 'Lyria Track'
                  : currentPresetLabel}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {musicPlaying ? 'Playing background audio' : 'Background music paused'}
              </p>
            </button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleToggleMusic}
              aria-label={musicPlaying ? 'Pause background music' : 'Play background music'}
              className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#833ab4] via-[#e1306c] to-[#f77737] text-white flex items-center justify-center shrink-0 shadow-sm"
            >
              {musicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </motion.button>
          </div>
          <div className="flex items-center gap-2">
            <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="range"
              aria-label="Background music volume"
              min={0}
              max={1}
              step={0.02}
              value={musicVolume}
              onChange={(e) => setMusicVolume(Number(e.target.value))}
              className="w-full accent-[#e1306c] h-1.5"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2f2347] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1e1532] transition-colors"
        >
          <span>{theme === 'dark' ? 'Instagram Dark Theme' : 'Light Theme'}</span>
          {theme === 'dark' ? (
            <Moon className="w-4 h-4 text-[#f77737]" />
          ) : (
            <Sun className="w-4 h-4 text-amber-500" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex bg-slate-50 dark:bg-[#0a0612] text-slate-900 dark:text-slate-100 relative overflow-x-hidden">
        {/* Subtle Instagram Twilight Ambient Background Wash in Dark Mode */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 hidden dark:block opacity-60"
          style={{
            background:
              'radial-gradient(circle at 12% 10%, rgba(131, 58, 180, 0.22), transparent 40%), radial-gradient(circle at 88% 18%, rgba(225, 48, 108, 0.18), transparent 42%), radial-gradient(circle at 75% 88%, rgba(247, 119, 55, 0.14), transparent 45%)',
          }}
        />

        {/* Hidden continuous audio element for Lyria MP3 background playback */}
        <audio ref={lyriaAudioRef} loop className="hidden" />

        {/* Desktop Sidebar */}
        <aside className="hidden md:block w-64 shrink-0 sticky top-0 h-screen z-20">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] h-full z-10">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 flex flex-col relative z-10">
          {/* Top Bar */}
          <header className="h-16 px-4 md:px-8 border-b border-slate-200 dark:border-[#2a1f42] bg-white/90 dark:bg-[#130d20]/85 backdrop-blur-md flex items-center justify-between gap-4 sticky top-0 z-30">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1e1532]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate max-w-[160px] sm:max-w-xs">
                  {accountLabel}
                </span>
                <span className="text-slate-300 dark:text-[#3b2d59]" aria-hidden="true">
                  /
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {currentNavLabel}
                </span>
              </div>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab('audit')}
              className="cinema-cta px-3.5 py-2 text-xs font-medium rounded-lg bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] text-white transition-all shadow-sm whitespace-nowrap shrink-0"
            >
              {activeAccount.audit ? 'View Audit Score' : 'Open Audit'}
            </motion.button>
          </header>

          {/* Viewport Container */}
          <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'overview' && (
                  <OverviewView
                    account={activeAccount}
                    metrics={metrics}
                    onNavigate={setActiveTab}
                    onRunAudit={() => {
                      setAutoRunAudit(true);
                      setActiveTab('audit');
                    }}
                    onLoadDemo={handleLoadDemoData}
                  />
                )}

                {activeTab === 'setup' && (
                  <AccountSetupView
                    setup={activeAccount.setup}
                    onChange={(updated: AccountSetup) =>
                      updateActiveAccount((acc) => ({ ...acc, setup: updated }))
                    }
                    onRunAudit={() => {
                      setAutoRunAudit(true);
                      setActiveTab('audit');
                    }}
                  />
                )}

                {activeTab === 'audit' && (
                  <AuditView
                    setup={activeAccount.setup}
                    profile={activeAccount.profile}
                    metrics={metrics}
                    audit={activeAccount.audit}
                    autoTriggerAudit={autoRunAudit}
                    onAutoTriggerConsumed={() => setAutoRunAudit(false)}
                    onAuditGenerated={(report: AuditReport) =>
                      updateActiveAccount((acc) => ({ ...acc, audit: report }))
                    }
                    onGoToSetup={() => setActiveTab('setup')}
                  />
                )}

                {activeTab === 'music' && (
                  <MusicStudioView
                    isPlaying={musicPlaying}
                    musicSource={musicSource}
                    ambientPreset={ambientPreset}
                    volume={musicVolume}
                    lyriaTrack={lyriaTrack}
                    onTogglePlay={handleToggleMusic}
                    onSelectAmbientPreset={handleSelectAmbientPreset}
                    onVolumeChange={setMusicVolume}
                    onLyriaTrackGenerated={handleLyriaTrackGenerated}
                    onSwitchSource={handleSwitchMusicSource}
                  />
                )}

                {activeTab === 'roadmap' && (
                  <RoadmapView account={activeAccount} onNavigate={setActiveTab} />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
