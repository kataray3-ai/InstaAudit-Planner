export type AccountType = 'Business' | 'Creator';

export type BusinessGoal = 'awareness' | 'followers' | 'leads' | 'sales';

export type PostFormat = 'Reel' | 'Carousel' | 'Image' | 'Story';

export type PriorityLevel = 'High' | 'Medium' | 'Low';
export type EffortLevel = 'Low' | 'Medium' | 'High';

// Module 1: Account Setup
export interface CompetitorEntry {
  id: string;
  handle: string;
  positioning: string;
  followers: number | null;
  postingFrequencyPerWeek: number | null;
  avgEngagementNote: string;
  strengths: string;
}

export interface AccountSetup {
  handle: string;
  instagramUrl?: string;
  displayName: string;
  accountType: AccountType;
  industry: string;
  location: string;
  language: string;
  businessGoal: BusinessGoal;
  targetAudience: string;
  productsServices: string;
  brandVoice: string;
  weeklyCapacity: number;
  competitors: CompetitorEntry[];
}

// Module 2: Data Input (Profile snapshot + Posts + Screenshots)
export interface ProfileSnapshot {
  username: string;
  nameField: string;
  categoryLabel: string;
  bio: string;
  externalLink: string;
  ctaButtons: string;
  highlightsCount: number | null;
  highlightTopics: string;
  followersCount: number | null;
  followingCount: number | null;
  postsCount: number | null;
  insightsPeriodDays: number | null;
  insightsAccountsReached: number | null;
  insightsAccountsEngaged: number | null;
  insightsProfileVisits: number | null;
  visualGridNotes: string;
  dataSource: 'manual' | 'screenshot' | 'mixed' | 'demo';
}

export interface PostRecord {
  id: string;
  date: string; // YYYY-MM-DD or YYYY-MM-DDTHH:mm
  time: string; // HH:mm or ''
  format: PostFormat;
  caption: string;
  hashtags: string; // comma or space separated
  reach: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  saves: number | null;
  shares: number | null;
  follows: number | null;
  source: 'csv' | 'manual' | 'screenshot' | 'demo';
}

export interface UploadedScreenshot {
  id: string;
  kind: 'profile' | 'grid' | 'insights';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  extractionSummary?: string;
}

// Deterministic metrics computed in code (never by AI)
export interface PostWithMetrics extends PostRecord {
  engagementRateByReach: number | null; // (likes + comments + saves + shares) / reach * 100
  totalInteractions: number | null;
  hashtagCount: number;
  captionLength: number;
  dayOfWeek: string | null;
  hourBucket: string | null;
}

export interface FormatPerformance {
  format: PostFormat;
  count: number;
  sharePct: number;
  avgReach: number | null;
  avgViews: number | null;
  avgEngagementRate: number | null;
  avgSaves: number | null;
}

export interface DayPerformance {
  day: string;
  postCount: number;
  avgReach: number | null;
  avgEngagementRate: number | null;
}

export interface TimeBucketPerformance {
  bucket: string;
  postCount: number;
  avgReach: number | null;
  avgEngagementRate: number | null;
}

export interface CalculatedMetrics {
  postCount: number;
  postsWithReachCount: number;
  avgReach: number | null;
  avgViews: number | null;
  avgEngagementRateByReach: number | null;
  medianEngagementRateByReach: number | null;
  totalLikes: number | null;
  totalComments: number | null;
  totalSaves: number | null;
  totalShares: number | null;
  totalFollowsGained: number | null;
  saveRateByReach: number | null;
  shareRateByReach: number | null;
  avgCaptionLength: number | null;
  avgHashtagCount: number | null;
  postsWithCtaPct: number | null;
  actualPostsPerWeek: number | null;
  dateRangeLabel: string;
  topPosts: PostWithMetrics[];
  bottomPosts: PostWithMetrics[];
  formatBreakdown: FormatPerformance[];
  dayBreakdown: DayPerformance[];
  timeBreakdown: TimeBucketPerformance[];
  postsWithMetrics: PostWithMetrics[];
}

// Module 3: Audit Report
export type AuditCategoryKey =
  | 'profile_optimization'
  | 'content_strategy'
  | 'engagement_performance'
  | 'consistency_timing'
  | 'seo_captions_hashtags'
  | 'visual_branding';

export interface AuditCategoryScore {
  key: AuditCategoryKey;
  label: string;
  weight: number;
  score: number; // 0 to weight
  evidence: string;
  problem: string;
  fix: string;
  priority: PriorityLevel;
  effort: EffortLevel;
}

export interface BioOption {
  angle: string;
  bioText: string;
  ctaLine: string;
}

export interface PlanPhase {
  phase: '30-Day' | '60-Day' | '90-Day';
  focus: string;
  actions: string[];
  targetOutcome: string;
}

export interface CompetitorComparisonItem {
  handle: string;
  summary: string;
  gapOrAdvantage: string;
  missingDataNote: string;
}

export interface AuditReport {
  generatedAt: string;
  modelUsed: string;
  overallScore: number; // Sum of category scores (0-100)
  executiveSummary: string;
  dataCoverageNote: string;
  categories: AuditCategoryScore[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  bioOptions: BioOption[];
  actionPlan: PlanPhase[];
  competitorComparison: CompetitorComparisonItem[];
}

// Ready for Modules 4-7
export interface ContentPillar {
  id: string;
  name: string;
  mixPercentage: number;
  description: string;
  exampleTopics: string[];
}

export interface AudiencePersona {
  id: string;
  name: string;
  roleOrSegment: string;
  painPoints: string[];
  desiredOutcomes: string[];
}

export interface StrategyPlan {
  pillars: ContentPillar[];
  personas: AudiencePersona[];
  monthlyGoals: string[];
  kpis: { metric: string; target: string }[];
}

export type CalendarStatus =
  | 'Idea'
  | 'Draft'
  | 'Design'
  | 'Review'
  | 'Scheduled'
  | 'Published';

export interface CalendarChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface PostOutcomeResults {
  reach: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  saves: number | null;
  shares: number | null;
  follows: number | null;
  learnings: string;
}

export interface CalendarItem {
  id: string;
  date: string;
  time: string;
  pillar: string;
  format: PostFormat;
  topic: string;
  hook: string;
  outline: string;
  caption: string;
  cta: string;
  hashtags: string;
  visualDirection: string;
  targetKpi: string;
  status: CalendarStatus;
  owner: string;
  dueDate: string;
  notes: string;
  checklist: CalendarChecklistItem[];
  festivalTag?: string;
  results?: PostOutcomeResults;
}

export interface WorkspaceAccount {
  id: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  setup: AccountSetup;
  profile: ProfileSnapshot;
  posts: PostRecord[];
  screenshots: UploadedScreenshot[];
  audit: AuditReport | null;
  // Module 4-7 scaffolding
  strategy: StrategyPlan | null;
  calendarMonth: string | null;
  calendarRegion: string | null;
  calendarItems: CalendarItem[];
}

export type ActiveTab = 'overview' | 'setup' | 'audit' | 'music' | 'roadmap';
