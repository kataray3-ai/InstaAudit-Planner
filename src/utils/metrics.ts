import type {
  CalculatedMetrics,
  DayPerformance,
  FormatPerformance,
  PostFormat,
  PostRecord,
  PostWithMetrics,
  TimeBucketPerformance,
} from '../types';

const DAYS_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const JS_DAY_TO_LABEL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const TIME_BUCKETS = [
  'Morning (06-11)',
  'Midday (11-15)',
  'Afternoon (15-18)',
  'Evening (18-22)',
  'Late Night (22-06)',
];

function getTimeBucket(timeStr: string): string | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hour = Number(match[1]);
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return null;
  if (hour >= 6 && hour < 11) return 'Morning (06-11)';
  if (hour >= 11 && hour < 15) return 'Midday (11-15)';
  if (hour >= 15 && hour < 18) return 'Afternoon (15-18)';
  if (hour >= 18 && hour < 22) return 'Evening (18-22)';
  return 'Late Night (22-06)';
}

function getDayOfWeek(dateStr: string): string | null {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(dt.getTime())) return null;
  return JS_DAY_TO_LABEL[dt.getDay()] ?? null;
}

export function countHashtags(hashtags: string, caption: string): number {
  const combined = `${hashtags} ${caption}`.trim();
  const explicitTags = combined.match(/#[a-zA-Z0-9_]+/g);
  if (explicitTags && explicitTags.length > 0) {
    return new Set(explicitTags.map((t) => t.toLowerCase())).size;
  }
  if (!hashtags.trim()) return 0;
  return hashtags
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean).length;
}

export function hasCtaSignal(caption: string): boolean {
  const lower = caption.toLowerCase();
  const phrases = [
    'link in bio',
    'comment ',
    'dm ',
    'save this',
    'share this',
    'tag a',
    'tap ',
    'click ',
    'book ',
    'shop ',
    'order ',
    'tell us',
    'let us know',
    'which one',
    'drop a',
    'follow ',
    'grab ',
    'sign up',
    '?',
  ];
  return phrases.some((p) => lower.includes(p));
}

function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return nums.reduce((acc, v) => acc + v, 0) / nums.length;
}

function sumOrNull(nums: (number | null)[]): number | null {
  const valid = nums.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((acc, v) => acc + v, 0);
}

function median(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function calculateAccountMetrics(posts: PostRecord[]): CalculatedMetrics {
  const postsWithMetrics: PostWithMetrics[] = posts.map((post) => {
    const hasAnyInteraction =
      post.likes !== null ||
      post.comments !== null ||
      post.saves !== null ||
      post.shares !== null;

    const totalInteractions = hasAnyInteraction
      ? (post.likes ?? 0) +
        (post.comments ?? 0) +
        (post.saves ?? 0) +
        (post.shares ?? 0)
      : null;

    const engagementRateByReach =
      post.reach !== null && post.reach > 0 && totalInteractions !== null
        ? (totalInteractions / post.reach) * 100
        : null;

    return {
      ...post,
      engagementRateByReach,
      totalInteractions,
      hashtagCount: countHashtags(post.hashtags, post.caption),
      captionLength: post.caption.trim().length,
      dayOfWeek: getDayOfWeek(post.date),
      hourBucket: getTimeBucket(post.time),
    };
  });

  const reachValues = postsWithMetrics
    .map((p) => p.reach)
    .filter((v): v is number => v !== null && v > 0);
  const viewValues = postsWithMetrics
    .map((p) => p.views)
    .filter((v): v is number => v !== null && v >= 0);
  const erValues = postsWithMetrics
    .map((p) => p.engagementRateByReach)
    .filter((v): v is number => v !== null);

  const saveRates = postsWithMetrics
    .filter((p) => p.reach !== null && p.reach > 0 && p.saves !== null)
    .map((p) => ((p.saves as number) / (p.reach as number)) * 100);

  const shareRates = postsWithMetrics
    .filter((p) => p.reach !== null && p.reach > 0 && p.shares !== null)
    .map((p) => ((p.shares as number) / (p.reach as number)) * 100);

  const captionLengths = postsWithMetrics
    .filter((p) => p.caption.trim().length > 0)
    .map((p) => p.captionLength);

  const hashtagCounts = postsWithMetrics.map((p) => p.hashtagCount);

  const postsWithCaptions = postsWithMetrics.filter((p) => p.caption.trim().length > 0);
  const ctaMatches = postsWithCaptions.filter((p) => hasCtaSignal(p.caption)).length;
  const postsWithCtaPct =
    postsWithCaptions.length > 0
      ? (ctaMatches / postsWithCaptions.length) * 100
      : null;

  // Date span & posting cadence
  const validDates = postsWithMetrics
    .map((p) => {
      const m = p.date.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (!m) return null;
      return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
    })
    .filter((t): t is number => t !== null && !Number.isNaN(t))
    .sort((a, b) => a - b);

  let actualPostsPerWeek: number | null = null;
  let dateRangeLabel = 'Insufficient date data';
  if (validDates.length >= 2) {
    const minMs = validDates[0];
    const maxMs = validDates[validDates.length - 1];
    const spanDays = Math.max(1, (maxMs - minMs) / (1000 * 60 * 60 * 24) + 1);
    const weeks = Math.max(1, spanDays / 7);
    actualPostsPerWeek = validDates.length / weeks;
    const fmt = (ms: number) => new Date(ms).toISOString().slice(0, 10);
    dateRangeLabel = `${fmt(minMs)} to ${fmt(maxMs)} (${Math.round(spanDays)} days)`;
  } else if (validDates.length === 1) {
    dateRangeLabel = `${new Date(validDates[0]).toISOString().slice(0, 10)} (single date)`;
  }

  // Top & Bottom 5 posts ranked strictly by Engagement Rate by Reach
  const rankedByEr = postsWithMetrics
    .filter((p) => p.engagementRateByReach !== null)
    .sort((a, b) => (b.engagementRateByReach ?? 0) - (a.engagementRateByReach ?? 0));

  const topPosts = rankedByEr.slice(0, 5);
  const bottomPosts =
    rankedByEr.length > 1
      ? [...rankedByEr].reverse().slice(0, Math.min(5, rankedByEr.length))
      : [];

  // Format breakdown
  const formats: PostFormat[] = ['Reel', 'Carousel', 'Image', 'Story'];
  const formatBreakdown: FormatPerformance[] = formats
    .map((format) => {
      const subset = postsWithMetrics.filter((p) => p.format === format);
      if (subset.length === 0) return null;
      const fReach = subset.map((p) => p.reach).filter((v): v is number => v !== null && v > 0);
      const fViews = subset.map((p) => p.views).filter((v): v is number => v !== null && v >= 0);
      const fEr = subset
        .map((p) => p.engagementRateByReach)
        .filter((v): v is number => v !== null);
      const fSaves = subset.map((p) => p.saves).filter((v): v is number => v !== null);

      return {
        format,
        count: subset.length,
        sharePct: postsWithMetrics.length > 0 ? (subset.length / postsWithMetrics.length) * 100 : 0,
        avgReach: average(fReach),
        avgViews: average(fViews),
        avgEngagementRate: average(fEr),
        avgSaves: average(fSaves),
      };
    })
    .filter((item): item is FormatPerformance => item !== null)
    .sort((a, b) => (b.avgEngagementRate ?? -1) - (a.avgEngagementRate ?? -1));

  // Day breakdown
  const dayBreakdown: DayPerformance[] = DAYS_ORDER.map((day) => {
    const subset = postsWithMetrics.filter((p) => p.dayOfWeek === day);
    const dReach = subset.map((p) => p.reach).filter((v): v is number => v !== null && v > 0);
    const dEr = subset
      .map((p) => p.engagementRateByReach)
      .filter((v): v is number => v !== null);
    return {
      day,
      postCount: subset.length,
      avgReach: average(dReach),
      avgEngagementRate: average(dEr),
    };
  });

  // Time breakdown
  const timeBreakdown: TimeBucketPerformance[] = TIME_BUCKETS.map((bucket) => {
    const subset = postsWithMetrics.filter((p) => p.hourBucket === bucket);
    const tReach = subset.map((p) => p.reach).filter((v): v is number => v !== null && v > 0);
    const tEr = subset
      .map((p) => p.engagementRateByReach)
      .filter((v): v is number => v !== null);
    return {
      bucket,
      postCount: subset.length,
      avgReach: average(tReach),
      avgEngagementRate: average(tEr),
    };
  });

  return {
    postCount: postsWithMetrics.length,
    postsWithReachCount: reachValues.length,
    avgReach: average(reachValues),
    avgViews: average(viewValues),
    avgEngagementRateByReach: average(erValues),
    medianEngagementRateByReach: median(erValues),
    totalLikes: sumOrNull(postsWithMetrics.map((p) => p.likes)),
    totalComments: sumOrNull(postsWithMetrics.map((p) => p.comments)),
    totalSaves: sumOrNull(postsWithMetrics.map((p) => p.saves)),
    totalShares: sumOrNull(postsWithMetrics.map((p) => p.shares)),
    totalFollowsGained: sumOrNull(postsWithMetrics.map((p) => p.follows)),
    saveRateByReach: average(saveRates),
    shareRateByReach: average(shareRates),
    avgCaptionLength: average(captionLengths),
    avgHashtagCount: postsWithMetrics.length > 0 ? average(hashtagCounts) : null,
    postsWithCtaPct,
    actualPostsPerWeek,
    dateRangeLabel,
    topPosts,
    bottomPosts,
    formatBreakdown,
    dayBreakdown,
    timeBreakdown,
    postsWithMetrics,
  };
}

export function formatNum(val: number | null | undefined, digits = 0): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return 'Insufficient data';
  }
  return val.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatPct(val: number | null | undefined, digits = 2): string {
  if (val === null || val === undefined || !Number.isFinite(val)) {
    return 'Insufficient data';
  }
  return `${val.toFixed(digits)}%`;
}
