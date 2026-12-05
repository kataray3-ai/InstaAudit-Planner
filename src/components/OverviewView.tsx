import React from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Circle,
  Eye,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ActiveTab, CalculatedMetrics, WorkspaceAccount } from '../types';
import { formatNum, formatPct } from '../utils/metrics';
import { ScoreGauge } from './ScoreGauge';

interface OverviewViewProps {
  account: WorkspaceAccount;
  metrics: CalculatedMetrics;
  onNavigate: (tab: ActiveTab) => void;
  onRunAudit: () => void;
  onLoadDemo: () => void;
}

const cardEnter = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

export const OverviewView: React.FC<OverviewViewProps> = ({
  account,
  metrics,
  onNavigate,
  onRunAudit,
  onLoadDemo,
}) => {
  const setupReady = Boolean(
    account.setup.handle.trim() || account.setup.instagramUrl?.trim()
  );
  const auditReady = Boolean(account.audit);

  const completedSteps = [setupReady, auditReady].filter(Boolean).length;
  const accountTitle =
    account.setup.handle.trim() ||
    account.setup.instagramUrl?.trim() ||
    'Set up your Instagram account';

  return (
    <div className="space-y-8">
      {/* Cinematic Workspace Hero */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-br from-rose-50/80 via-white to-indigo-50/85 dark:from-rose-950/30 dark:via-[#140e21] dark:to-indigo-950/35 p-6 md:p-8"
      >
        {/* Ambient GPU-composited cinematic glow */}
        <motion.div
          aria-hidden="true"
          animate={{ x: [0, 18, 0], y: [0, -10, 0], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gradient-to-br from-rose-400/25 via-indigo-400/20 to-amber-300/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium text-indigo-700 dark:text-indigo-300">
                Instagram Audit Workspace
              </span>
              {account.setup.instagramUrl && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono truncate max-w-xs">
                    {account.setup.instagramUrl}
                  </span>
                </>
              )}
              {account.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-700 dark:text-amber-400">
                    Fictional Demo Dataset
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              {setupReady ? `${accountTitle} Audit Workspace` : accountTitle}
            </h2>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Enter your Instagram handle or profile URL and generate a weighted 100-point diagnostic audit with SWOT, bio options, and a 30/60/90-day plan.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  if (!setupReady) {
                    onNavigate('setup');
                  } else if (auditReady) {
                    onNavigate('audit');
                  } else {
                    onRunAudit();
                  }
                }}
                className="cinema-cta inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] rounded-lg transition-colors shadow-sm whitespace-nowrap"
              >
                <span>
                  {!setupReady
                    ? 'Start Account Setup'
                    : auditReady
                      ? 'View Audit Report'
                      : 'Run Audit'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white/90 hover:bg-white dark:bg-[#1e1532] dark:hover:bg-[#2a1d44] border border-slate-200 dark:border-[#342552] rounded-lg transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Load demo data</span>
              </motion.button>
            </div>
          </div>

          <div className="shrink-0 flex items-center justify-center lg:border-l lg:border-indigo-200/70 dark:lg:border-[#2a1f42] lg:pl-8">
            {account.audit ? (
              <ScoreGauge score={account.audit.overallScore} label="Latest Audit Score" />
            ) : (
              <div className="w-44 text-center space-y-1.5 py-4">
                <p className="font-mono text-2xl font-semibold text-indigo-600 dark:text-[#f77737] tabular-nums">
                  {completedSteps}/2
                </p>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  Workflow Steps Ready
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enter an Instagram handle or URL to run your 100-point audit.
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* 4-Column Interactive KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <motion.div
          {...cardEnter}
          transition={{ duration: 0.35, delay: 0.05 }}
          whileHover={{ y: -3, transition: { duration: 0.16 } }}
          onClick={() => onNavigate('setup')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('setup')}
          className="cursor-pointer rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 bg-gradient-to-b from-indigo-50/50 to-white dark:from-indigo-950/20 dark:to-[#140e21] p-5 transition-shadow hover:shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">Followers</p>
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-indigo-950 dark:text-indigo-100 tabular-nums">
            {formatNum(account.profile.followersCount)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {account.profile.insightsAccountsReached !== null
              ? `${formatNum(account.profile.insightsAccountsReached)} reached (${account.profile.insightsPeriodDays ?? 30}d)`
              : 'Account snapshot'}
          </p>
        </motion.div>

        <motion.div
          {...cardEnter}
          transition={{ duration: 0.35, delay: 0.1 }}
          whileHover={{ y: -3, transition: { duration: 0.16 } }}
          onClick={() => onNavigate('audit')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('audit')}
          className="cursor-pointer rounded-xl border border-rose-200/70 dark:border-rose-900/50 bg-gradient-to-b from-rose-50/50 to-white dark:from-rose-950/20 dark:to-[#140e21] p-5 transition-shadow hover:shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Avg Engagement Rate by Reach
            </p>
            <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-rose-950 dark:text-rose-100 tabular-nums">
            {formatPct(metrics.avgEngagementRateByReach)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            (Likes + Comments + Saves + Shares) / Reach
          </p>
        </motion.div>

        <motion.div
          {...cardEnter}
          transition={{ duration: 0.35, delay: 0.15 }}
          whileHover={{ y: -3, transition: { duration: 0.16 } }}
          onClick={() => onNavigate('audit')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('audit')}
          className="cursor-pointer rounded-xl border border-teal-200/70 dark:border-teal-900/50 bg-gradient-to-b from-teal-50/50 to-white dark:from-teal-950/20 dark:to-[#140e21] p-5 transition-shadow hover:shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Average Post Reach
            </p>
            <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-teal-950 dark:text-teal-100 tabular-nums">
            {formatNum(metrics.avgReach)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Across {metrics.postsWithReachCount} posts with reach
          </p>
        </motion.div>

        <motion.div
          {...cardEnter}
          transition={{ duration: 0.35, delay: 0.2 }}
          whileHover={{ y: -3, transition: { duration: 0.16 } }}
          onClick={() => onNavigate('audit')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && onNavigate('audit')}
          className="cursor-pointer rounded-xl border border-amber-200/70 dark:border-amber-900/50 bg-gradient-to-b from-amber-50/50 to-white dark:from-amber-950/20 dark:to-[#140e21] p-5 transition-shadow hover:shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Observed Weekly Cadence
            </p>
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-950 dark:text-amber-100 tabular-nums">
            {metrics.actualPostsPerWeek !== null
              ? `${metrics.actualPostsPerWeek.toFixed(1)} / wk`
              : 'Insufficient data'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {metrics.postCount} logged posts
          </p>
        </motion.div>
      </section>

      {/* Active Audit Pipeline (2 streamlined steps) */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.22 }}
        className="rounded-xl border border-slate-200 dark:border-[#2a1f42] bg-white dark:bg-[#140e21] divide-y divide-slate-200 dark:divide-[#2a1f42]"
      >
        <div className="p-5 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              01–02. Active Audit Pipeline
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              No Instagram login or scraping required. Enter a handle or URL and run your audit directly.
            </p>
          </div>
        </div>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {setupReady ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Step 1: Account Setup</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {setupReady
                  ? `Connected account: ${account.setup.handle || account.setup.instagramUrl}`
                  : 'Enter your Instagram handle or profile URL to unlock Run Audit.'}
              </p>
            </div>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => onNavigate('setup')}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/30 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 transition-colors shrink-0 whitespace-nowrap"
          >
            {setupReady ? 'Edit Handle / URL' : 'Add Handle / URL'}
          </motion.button>
        </div>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {auditReady ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>Step 2: Weighted Audit &amp; Diagnostics</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {auditReady
                  ? `Last generated ${new Date(account.audit!.generatedAt).toLocaleString()} · Score ${account.audit!.overallScore}/100`
                  : '100-point rubric, SWOT, bio rewrites, and 30/60/90-day action plan.'}
              </p>
            </div>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => (auditReady ? onNavigate('audit') : setupReady ? onRunAudit() : onNavigate('setup'))}
            className="cinema-cta px-3.5 py-2 text-xs font-medium rounded-lg bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] text-white transition-colors shrink-0 whitespace-nowrap"
          >
            {auditReady ? 'Open Report' : setupReady ? 'Run Audit' : 'Add Account First'}
          </motion.button>
        </div>
      </motion.section>
    </div>
  );
};
