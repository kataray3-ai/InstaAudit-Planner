import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Bookmark,
  CalendarClock,
  Check,
  Copy,
  Download,
  Eye,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AccountSetup,
  AuditCategoryKey,
  AuditReport,
  CalculatedMetrics,
  PostFormat,
  ProfileSnapshot,
} from '../types';
import { runAuditViaApi } from '../utils/api';
import { formatNum, formatPct } from '../utils/metrics';
import { ScoreGauge } from './ScoreGauge';

interface AuditViewProps {
  setup: AccountSetup;
  profile: ProfileSnapshot;
  metrics: CalculatedMetrics;
  audit: AuditReport | null;
  autoTriggerAudit?: boolean;
  onAutoTriggerConsumed?: () => void;
  onAuditGenerated: (report: AuditReport) => void;
  onGoToSetup: () => void;
}

const FORMAT_COLORS: Record<PostFormat, string> = {
  Reel: '#e11d48', // rose-600
  Carousel: '#4f46e5', // indigo-600
  Image: '#d97706', // amber-600
  Story: '#0d9488', // teal-600
};

const CATEGORY_ACCENTS: Record<
  AuditCategoryKey,
  { bar: string; scoreText: string; surface: string }
> = {
  profile_optimization: {
    bar: 'bg-indigo-600 dark:bg-indigo-400',
    scoreText: 'text-indigo-700 dark:text-indigo-300',
    surface: 'border-indigo-200/80 dark:border-indigo-900/50',
  },
  content_strategy: {
    bar: 'bg-rose-600 dark:bg-rose-400',
    scoreText: 'text-rose-700 dark:text-rose-300',
    surface: 'border-rose-200/80 dark:border-rose-900/50',
  },
  engagement_performance: {
    bar: 'bg-emerald-600 dark:bg-emerald-400',
    scoreText: 'text-emerald-700 dark:text-emerald-300',
    surface: 'border-emerald-200/80 dark:border-emerald-900/50',
  },
  consistency_timing: {
    bar: 'bg-amber-500 dark:bg-amber-400',
    scoreText: 'text-amber-700 dark:text-amber-300',
    surface: 'border-amber-200/80 dark:border-amber-900/50',
  },
  seo_captions_hashtags: {
    bar: 'bg-teal-600 dark:bg-teal-400',
    scoreText: 'text-teal-700 dark:text-teal-300',
    surface: 'border-teal-200/80 dark:border-teal-900/50',
  },
  visual_branding: {
    bar: 'bg-violet-600 dark:bg-violet-400',
    scoreText: 'text-violet-700 dark:text-violet-300',
    surface: 'border-violet-200/80 dark:border-violet-900/50',
  },
};

export const AuditView: React.FC<AuditViewProps> = ({
  setup,
  profile,
  metrics,
  audit,
  autoTriggerAudit,
  onAutoTriggerConsumed,
  onAuditGenerated,
  onGoToSetup,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedBioIdx, setCopiedBioIdx] = useState<number | null>(null);

  const canAudit = Boolean(
    setup.handle.trim() || setup.instagramUrl?.trim() || profile.username.trim()
  );

  const handleRunAudit = async () => {
    if (!canAudit) {
      setError('Please enter an Instagram handle or profile URL in Account Setup before running the audit.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const report = await runAuditViaApi(setup, profile, metrics);
      onAuditGenerated(report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate audit report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (autoTriggerAudit) {
      onAutoTriggerConsumed?.();
      if (!loading) {
        void handleRunAudit();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerAudit]);

  const handleCopyBio = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBioIdx(idx);
      setTimeout(() => setCopiedBioIdx(null), 1800);
    } catch {
      // Clipboard fallback not needed
    }
  };

  const handleExportJson = () => {
    if (!audit) return;
    const blob = new Blob(
      [JSON.stringify({ setup, profile, metrics, audit }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `instaaudit_${(setup.handle || 'account').replace(/[^a-zA-Z0-9_-]/g, '')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatChartData = metrics.formatBreakdown.map((item) => ({
    format: item.format,
    er: item.avgEngagementRate !== null ? Number(item.avgEngagementRate.toFixed(2)) : 0,
    avgReach: item.avgReach !== null ? Math.round(item.avgReach) : 0,
    count: item.count,
  }));

  const dayChartData = metrics.dayBreakdown.map((item) => ({
    day: item.day,
    er: item.avgEngagementRate !== null ? Number(item.avgEngagementRate.toFixed(2)) : 0,
    avgReach: item.avgReach !== null ? Math.round(item.avgReach) : 0,
    count: item.postCount,
  }));

  const maxDayEr = Math.max(...dayChartData.map((d) => d.er), 0);

  const priorityTextClass = (level: 'High' | 'Medium' | 'Low') => {
    if (level === 'High') return 'text-rose-700 dark:text-rose-400 font-semibold';
    if (level === 'Medium') return 'text-amber-700 dark:text-amber-400 font-semibold';
    return 'text-slate-600 dark:text-slate-400 font-medium';
  };

  return (
    <div className="space-y-8">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            02. Account Audit &amp; Performance Diagnostics
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Engagement rate by reach and ranking tables are calculated deterministically in code; category diagnostics, SWOT, bio rewrites, and 30/60/90 plans are AI-assisted.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {audit && (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Export PDF
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
            </>
          )}
          <motion.button
            type="button"
            disabled={loading}
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleRunAudit}
            className="cinema-cta inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-gradient-to-r from-indigo-600 to-rose-600 text-white hover:from-indigo-700 hover:to-rose-700 disabled:opacity-60 transition-all shadow-sm whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Auditing Account...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{audit ? 'Re-run Audit' : 'Run Audit'}</span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300 no-print">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!canAudit && (
              <button
                type="button"
                onClick={onGoToSetup}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-red-300 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/40"
              >
                Go to Setup
              </button>
            )}
            <button
              type="button"
              onClick={handleRunAudit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Audit
            </button>
          </div>
        </div>
      )}

      {/* Deterministic KPI Strip (color-coded) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-rose-200/70 dark:border-rose-900/50 bg-gradient-to-b from-rose-50/50 to-white dark:from-rose-950/20 dark:to-[#140e21] p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Engagement Rate by Reach
            </p>
            <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-rose-950 dark:text-rose-100 tabular-nums">
            {formatPct(metrics.avgEngagementRateByReach)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Median: {formatPct(metrics.medianEngagementRateByReach)}
          </p>
        </div>

        <div className="rounded-xl border border-teal-200/70 dark:border-teal-900/50 bg-gradient-to-b from-teal-50/50 to-white dark:from-teal-950/20 dark:to-[#140e21] p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Save &amp; Share Rates by Reach
            </p>
            <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-950/70 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Bookmark className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-teal-950 dark:text-teal-100 tabular-nums">
            {formatPct(metrics.saveRateByReach)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Share rate: {formatPct(metrics.shareRateByReach)}
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200/70 dark:border-indigo-900/50 bg-gradient-to-b from-indigo-50/50 to-white dark:from-indigo-950/20 dark:to-[#140e21] p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Avg Reach · Avg Views
            </p>
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-indigo-950 dark:text-indigo-100 tabular-nums">
            {formatNum(metrics.avgReach)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Views avg: {formatNum(metrics.avgViews)}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200/70 dark:border-amber-900/50 bg-gradient-to-b from-amber-50/50 to-white dark:from-amber-950/20 dark:to-[#140e21] p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Posting Cadence · Captions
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
            Avg hashtags: {metrics.avgHashtagCount !== null ? metrics.avgHashtagCount.toFixed(1) : 'Insufficient data'}
          </p>
        </div>
      </section>

      {/* Loading Skeleton */}
      {loading && (
        <section className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-white dark:bg-[#140e21] p-8 space-y-4">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600 dark:text-indigo-400" />
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Scoring 6 weighted categories and preparing evidence-backed fixes...
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/60"
              />
            ))}
          </div>
        </section>
      )}

      {/* Empty State before Audit is Generated */}
      {!audit && !loading && (
        <section className="rounded-xl border border-dashed border-indigo-300 dark:border-indigo-800 bg-gradient-to-br from-indigo-50/40 via-white to-rose-50/40 dark:from-indigo-950/20 dark:via-[#140e21] dark:to-rose-950/20 p-8 text-center space-y-4">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Ready to score {setup.handle || 'your account'} out of 100
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            The rubric scores Profile Optimization (20), Content Strategy (20), Engagement &amp;
            Performance (20), Consistency &amp; Timing (15), SEO, Captions &amp; Hashtags (15), and
            Visual Branding (10).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRunAudit}
              className="cinema-cta inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-gradient-to-r from-[#833ab4] via-[#e1306c] to-[#f77737] text-white shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              Run Audit
            </button>
            <button
              type="button"
              onClick={onGoToSetup}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-[#2e2247] bg-white dark:bg-[#140e21] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1f1633]"
            >
              Edit Handle / URL
            </button>
          </div>
        </section>
      )}

      {/* Populated Audit Report */}
      {audit && !loading && (
        <div className="space-y-8">
          {/* Score Overview & Executive Summary */}
          <section className="rounded-xl border border-indigo-200/80 dark:border-indigo-900/50 bg-gradient-to-br from-white via-indigo-50/30 to-rose-50/30 dark:from-slate-900 dark:via-indigo-950/15 dark:to-rose-950/15 p-6 md:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center gap-8">
              <div className="shrink-0 flex justify-center">
                <ScoreGauge score={audit.overallScore} maxScore={100} label="Weighted Audit Score" />
              </div>
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-medium text-indigo-700 dark:text-indigo-300">
                    {setup.handle || profile.username}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Generated {new Date(audit.generatedAt).toLocaleString()}</span>
                  <span aria-hidden="true">·</span>
                  <span>AI-assisted evaluation</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Executive Summary
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {audit.executiveSummary}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                  Data Coverage: {audit.dataCoverageNote}
                </p>
              </div>
            </div>
          </section>

          {/* 6 Weighted Category Breakdown */}
          <section className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Weighted Category Breakdown (100 Points)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Scores, evidence, diagnosed problems, and prioritized fixes across all six dimensions.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {audit.categories.map((cat, idx) => {
                const ratio = cat.weight > 0 ? (cat.score / cat.weight) * 100 : 0;
                const accent = CATEGORY_ACCENTS[cat.key];

                return (
                  <motion.article
                    key={cat.key}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.05 }}
                    whileHover={{ y: -2 }}
                    className={`rounded-xl border ${accent.surface} bg-white dark:bg-[#140e21] p-5 space-y-4 transition-shadow hover:shadow-md`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {cat.label}
                        </h4>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span className={priorityTextClass(cat.priority)}>
                            Priority: {cat.priority}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Effort: {cat.effort}</span>
                        </div>
                      </div>
                      <span
                        className={`font-mono text-lg font-semibold tabular-nums shrink-0 ${accent.scoreText}`}
                      >
                        {cat.score}/{cat.weight}
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <motion.div
                        className={`h-full ${accent.bar} origin-left`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: ratio / 100 }}
                        transition={{ duration: 0.65, delay: 0.1 + idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>

                    <div className="space-y-2.5 text-xs leading-relaxed pt-1 border-t border-slate-100 dark:border-[#2a1f42]">
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Evidence:{' '}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">{cat.evidence}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Problem:{' '}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">{cat.problem}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                          Recommended Fix:{' '}
                        </span>
                        <span className="text-slate-700 dark:text-slate-200">{cat.fix}</span>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Charts: Best Formats + Best Days & Times */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-[#2a1f42] bg-white dark:bg-[#140e21] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Format Performance (Code-Calculated)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Average engagement rate by reach (%) across Reel, Carousel, Image, and Story posts.
              </p>
            </div>
          </div>
          {formatChartData.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-12 text-center">
              Insufficient data — no post-level format and reach data available.
            </p>
          ) : (
            <>
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={formatChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="format" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} unit="%" />
                    <Tooltip
                      formatter={(value: unknown, name: unknown) => [
                        name === 'er' ? `${value}%` : Number(value).toLocaleString(),
                        name === 'er' ? 'Avg ER by Reach' : 'Avg Reach',
                      ]}
                    />
                    <Bar dataKey="er" radius={[6, 6, 0, 0]}>
                      {formatChartData.map((entry) => (
                        <Cell
                          key={entry.format}
                          fill={FORMAT_COLORS[entry.format] ?? '#4f46e5'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto border-t border-slate-200 dark:border-[#2a1f42] pt-3">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="text-slate-500 dark:text-slate-400">
                      <th className="py-1 font-medium">Format</th>
                      <th className="py-1 font-medium text-right">Posts</th>
                      <th className="py-1 font-medium text-right">Avg Reach</th>
                      <th className="py-1 font-medium text-right">Avg ER%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {metrics.formatBreakdown.map((f) => (
                      <tr key={f.format}>
                        <td className="py-1.5 font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: FORMAT_COLORS[f.format] }}
                            aria-hidden="true"
                          />
                          <span>{f.format}</span>
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums">{f.count}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums">
                          {formatNum(f.avgReach)}
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums font-semibold">
                          {formatPct(f.avgEngagementRate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#2a1f42] bg-white dark:bg-[#140e21] p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Best Days &amp; Times (Code-Calculated)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Average engagement rate by reach (%) by day of week (peak day highlighted in rose).
            </p>
          </div>
          {metrics.postsWithReachCount === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-12 text-center">
              Insufficient data — no post-level date, time, and reach data available.
            </p>
          ) : (
            <>
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dayChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} unit="%" />
                    <Tooltip
                      formatter={(value: unknown) => [`${value}%`, 'Avg ER by Reach']}
                    />
                    <Bar dataKey="er" radius={[6, 6, 0, 0]}>
                      {dayChartData.map((entry) => (
                        <Cell
                          key={entry.day}
                          fill={entry.er > 0 && entry.er === maxDayEr ? '#e11d48' : '#0d9488'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto border-t border-slate-200 dark:border-[#2a1f42] pt-3">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="text-slate-500 dark:text-slate-400">
                      <th className="py-1 font-medium">Time Window</th>
                      <th className="py-1 font-medium text-right">Posts</th>
                      <th className="py-1 font-medium text-right">Avg Reach</th>
                      <th className="py-1 font-medium text-right">Avg ER%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {metrics.timeBreakdown.map((t) => (
                      <tr key={t.bucket}>
                        <td className="py-1.5 font-medium text-slate-900 dark:text-slate-100">
                          {t.bucket}
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums">{t.postCount}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums">
                          {t.postCount > 0 ? formatNum(t.avgReach) : 'Insufficient data'}
                        </td>
                        <td className="py-1.5 text-right font-mono tabular-nums font-semibold">
                          {t.postCount > 0 ? formatPct(t.avgEngagementRate) : 'Insufficient data'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Top 5 & Bottom 5 Posts (Code-Calculated) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 bg-white dark:bg-[#140e21] p-6 space-y-3">
          <h3 className="text-base font-semibold text-emerald-800 dark:text-emerald-300">
            Top 5 Posts by ER% (Reach)
          </h3>
          {metrics.topPosts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6">
              Insufficient data — add posts with reach and interaction counts.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#2a1f42] text-slate-500">
                    <th className="py-2 font-medium">Post</th>
                    <th className="py-2 font-medium text-right">Reach</th>
                    <th className="py-2 font-medium text-right">Saves</th>
                    <th className="py-2 font-medium text-right">ER%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {metrics.topPosts.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                          {p.caption || '(No caption)'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {p.date || 'No date'} · {p.format}
                        </p>
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {formatNum(p.reach)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {formatNum(p.saves)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatPct(p.engagementRateByReach)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-rose-200/70 dark:border-rose-900/50 bg-white dark:bg-[#140e21] p-6 space-y-3">
          <h3 className="text-base font-semibold text-rose-800 dark:text-rose-300">
            Bottom 5 Posts by ER% (Reach)
          </h3>
          {metrics.bottomPosts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6">
              Insufficient data — add at least 2 posts with reach and interaction counts.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#2a1f42] text-slate-500">
                    <th className="py-2 font-medium">Post</th>
                    <th className="py-2 font-medium text-right">Reach</th>
                    <th className="py-2 font-medium text-right">Saves</th>
                    <th className="py-2 font-medium text-right">ER%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {metrics.bottomPosts.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                          {p.caption || '(No caption)'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {p.date || 'No date'} · {p.format}
                        </p>
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {formatNum(p.reach)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {formatNum(p.saves)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-rose-700 dark:text-rose-400">
                        {formatPct(p.engagementRateByReach)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* AI-Generated Sections when Audit is present */}
      {audit && !loading && (
        <>
          {/* SWOT Analysis */}
          <section className="rounded-xl border border-slate-200 dark:border-[#2a1f42] bg-white dark:bg-[#140e21] p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                SWOT Analysis (AI-Suggested)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Synthesized from your profile snapshot, post metrics, and competitor notes.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  {
                    title: 'Strengths',
                    items: audit.swot.strengths,
                    tone: 'text-emerald-800 dark:text-emerald-300',
                    box: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20',
                  },
                  {
                    title: 'Weaknesses',
                    items: audit.swot.weaknesses,
                    tone: 'text-rose-800 dark:text-rose-300',
                    box: 'border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20',
                  },
                  {
                    title: 'Opportunities',
                    items: audit.swot.opportunities,
                    tone: 'text-indigo-800 dark:text-indigo-300',
                    box: 'border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20',
                  },
                  {
                    title: 'Threats',
                    items: audit.swot.threats,
                    tone: 'text-amber-800 dark:text-amber-300',
                    box: 'border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20',
                  },
                ] as const
              ).map((quad) => (
                <div key={quad.title} className={`p-4 rounded-lg border ${quad.box} space-y-2`}>
                  <h4 className={`text-xs font-semibold ${quad.tone}`}>{quad.title}</h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {quad.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Rewritten Bio Options */}
          <section className="rounded-xl border border-slate-200 dark:border-[#2a1f42] bg-white dark:bg-[#140e21] p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Rewritten Bio Options (AI-Suggested)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tailored to your account profile, content themes, and audience signals.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {audit.bioOptions.map((opt, idx) => (
                <motion.div
                  key={idx}
                  whileHover={{ y: -2 }}
                  className="p-4 rounded-lg border border-indigo-200/70 dark:border-indigo-900/50 bg-indigo-50/20 dark:bg-indigo-950/15 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                      Option 0{idx + 1} · {opt.angle}
                    </p>
                    <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                      {opt.bioText}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      CTA: {opt.ctaLine}
                    </p>
                  </div>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleCopyBio(`${opt.bioText}\n${opt.ctaLine}`, idx)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-[#140e21] text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 no-print"
                  >
                    {copiedBioIdx === idx ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Bio
                      </>
                    )}
                  </motion.button>
                </motion.div>
              ))}
            </div>
          </section>

          {/* 30 / 60 / 90-Day Plan */}
          <section className="rounded-xl border border-slate-200 dark:border-[#2a1f42] bg-white dark:bg-[#140e21] p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                30 / 60 / 90-Day Action Plan (AI-Suggested)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Phased execution roadmap based on your current posting cadence and audit findings.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {audit.actionPlan.map((phase) => {
                const phaseStyle =
                  phase.phase === '30-Day'
                    ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/15'
                    : phase.phase === '60-Day'
                      ? 'border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/15'
                      : 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/15';
                const phaseLabel =
                  phase.phase === '30-Day'
                    ? 'text-rose-700 dark:text-rose-400'
                    : phase.phase === '60-Day'
                      ? 'text-indigo-700 dark:text-indigo-400'
                      : 'text-emerald-700 dark:text-emerald-400';
                return (
                  <div
                    key={phase.phase}
                    className={`p-4 rounded-lg border ${phaseStyle} space-y-3`}
                  >
                    <div>
                      <p className={`font-mono text-xs font-semibold ${phaseLabel}`}>
                        {phase.phase}
                      </p>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {phase.focus}
                      </h4>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {phase.actions.map((act, i) => (
                        <li key={i}>{act}</li>
                      ))}
                    </ul>
                    <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-[#2a1f42]">
                      Target outcome: {phase.targetOutcome}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Competitor Comparison (Strictly User-Provided Data) */}
          <section className="rounded-xl border border-slate-200 dark:border-[#2a1f42] bg-white dark:bg-[#140e21] p-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Competitor Comparison (User-Provided Data Only)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Reflects solely the competitor handles, follower counts, and observations entered in Module 1.
              </p>
            </div>
            {audit.competitorComparison.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Insufficient data — add competitors in Module 1 Account Setup to include competitor comparisons.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {audit.competitorComparison.map((comp, idx) => (
                  <div key={idx} className="py-4 first:pt-1 last:pb-0 space-y-1.5 text-xs">
                    <p className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                      {comp.handle}
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">{comp.summary}</p>
                    <p className="text-teal-700 dark:text-teal-400">
                      Gap / Advantage: {comp.gapOrAdvantage}
                    </p>
                    {comp.missingDataNote && (
                      <p className="text-slate-500 dark:text-slate-400">
                        Data note: {comp.missingDataNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
