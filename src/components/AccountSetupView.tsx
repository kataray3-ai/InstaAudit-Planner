import React, { useState } from 'react';
import { ArrowRight, AtSign, CheckCircle2, Link2, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { AccountSetup } from '../types';

interface AccountSetupViewProps {
  setup: AccountSetup;
  onChange: (updated: AccountSetup) => void;
  onRunAudit: () => void;
}

function extractHandleFromUrl(urlOrHandle: string): string {
  const trimmed = urlOrHandle.trim();
  if (!trimmed) return '';
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    if (parsed.hostname.toLowerCase().includes('instagram.com')) {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      if (seg && !['p', 'reel', 'reels', 'stories', 'explore'].includes(seg.toLowerCase())) {
        return `@${seg.replace(/^@/, '')}`;
      }
    }
  } catch {
    // Fall back to handle normalization below
  }
  const clean = trimmed.replace(/^@+/, '').split(/[/?#\s]/)[0] ?? '';
  return clean ? `@${clean}` : '';
}

function buildCanonicalUrl(handle: string): string {
  const clean = handle.trim().replace(/^@+/, '');
  return clean ? `https://www.instagram.com/${clean}/` : '';
}

export const AccountSetupView: React.FC<AccountSetupViewProps> = ({
  setup,
  onChange,
  onRunAudit,
}) => {
  const [inputMode, setInputMode] = useState<'handle' | 'url'>(
    setup.instagramUrl && !setup.handle ? 'url' : 'handle'
  );

  const handleHandleChange = (raw: string) => {
    const clean = raw.trim().replace(/^@+/, '');
    const normalizedHandle = clean ? `@${clean}` : '';
    onChange({
      ...setup,
      handle: raw,
      instagramUrl: normalizedHandle ? buildCanonicalUrl(normalizedHandle) : '',
    });
  };

  const handleUrlChange = (rawUrl: string) => {
    const derivedHandle = extractHandleFromUrl(rawUrl);
    onChange({
      ...setup,
      instagramUrl: rawUrl,
      handle: derivedHandle || setup.handle,
    });
  };

  const resolvedHandle =
    setup.handle.trim()
      ? `@${setup.handle.trim().replace(/^@+/, '')}`
      : extractHandleFromUrl(setup.instagramUrl ?? '');
  const resolvedUrl =
    setup.instagramUrl?.trim() || buildCanonicalUrl(resolvedHandle);
  const isReady = Boolean(resolvedHandle || resolvedUrl);

  return (
    <motion.form
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      onSubmit={(e) => {
        e.preventDefault();
        if (isReady) {
          onRunAudit();
        }
      }}
      className="space-y-8 max-w-3xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            01. Account Setup
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Enter your Instagram handle or profile URL to run an instant audit. No password or login required.
          </p>
        </div>

        <AnimatePresence>
          {isReady && (
            <motion.button
              type="submit"
              initial={{ opacity: 0, scale: 0.92, y: 4 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 4 }}
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="cinema-cta inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] rounded-lg shadow-md transition-all whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              <span>Run Audit</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-xl border border-indigo-200/80 dark:border-[#2e2247] bg-gradient-to-br from-white via-indigo-50/25 to-rose-50/35 dark:from-[#140e21] dark:via-[#181029] dark:to-[#221126] p-6 md:p-8 space-y-6"
      >
        {/* Mode Switcher */}
        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#0d0817] border border-transparent dark:border-[#2a1f42]">
          {(
            [
              { id: 'handle', label: 'Instagram Handle / Username', icon: AtSign },
              { id: 'url', label: 'Instagram Profile URL', icon: Link2 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = inputMode === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setInputMode(tab.id)}
                className={`relative px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="setupInputModePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-white dark:bg-[#22183a] shadow-sm"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5 text-indigo-600 dark:text-[#f77737]" />
                <span className="relative z-10">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Focused Single Input based on mode */}
        {inputMode === 'handle' ? (
          <motion.div
            key="handle-field"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22 }}
            className="space-y-2"
          >
            <label
              htmlFor="ig-handle-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Instagram Handle or Username
            </label>
            <div className="relative">
              <AtSign className="w-4 h-4 text-indigo-500 dark:text-[#e1306c] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="ig-handle-input"
                type="text"
                value={setup.handle}
                onChange={(e) => handleHandleChange(e.target.value)}
                placeholder="yourbrand or @yourbrand"
                className="w-full pl-10 pr-4 py-3 text-sm rounded-lg border border-slate-300 dark:border-[#2e2247] bg-white dark:bg-[#0d0817] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#e1306c] font-mono transition-shadow"
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Example: <span className="font-mono">@solstice.roastery.demo</span>
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="url-field"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22 }}
            className="space-y-2"
          >
            <label
              htmlFor="ig-url-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Instagram Profile URL
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-rose-500 dark:text-[#f77737] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="ig-url-input"
                type="url"
                value={setup.instagramUrl ?? ''}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder="https://www.instagram.com/yourbrand/"
                className="w-full pl-10 pr-4 py-3 text-sm rounded-lg border border-slate-300 dark:border-[#2e2247] bg-white dark:bg-[#0d0817] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#e1306c] font-mono transition-shadow"
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Example: <span className="font-mono">https://www.instagram.com/solstice.roastery.demo/</span>
            </p>
          </motion.div>
        )}

        {/* Resolved Preview + Direct Run Audit Button */}
        <AnimatePresence>
          {isReady && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-slate-100 font-mono truncate">
                    {resolvedHandle || 'Profile linked'}
                  </p>
                  {resolvedUrl && (
                    <p className="text-slate-600 dark:text-slate-400 font-mono break-all">
                      {resolvedUrl}
                    </p>
                  )}
                </div>
              </div>
              <motion.button
                type="submit"
                whileHover={{ scale: 1.03, y: -1 }}
                whileTap={{ scale: 0.96 }}
                className="cinema-cta inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] text-white shadow-md shrink-0 whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>Run Audit</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
    </motion.form>
  );
};
