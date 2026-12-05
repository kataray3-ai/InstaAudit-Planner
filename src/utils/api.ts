import type {
  AccountSetup,
  AuditReport,
  CalculatedMetrics,
  PostFormat,
  PostRecord,
  ProfileSnapshot,
} from '../types';

export interface ScreenshotUploadPayload {
  kind: 'profile' | 'grid' | 'insights';
  fileName: string;
  mimeType: string;
  dataBase64: string;
}

export interface ScreenshotExtractionResponse {
  profile: Partial<ProfileSnapshot>;
  posts: Array<{
    date: string | null;
    time: string | null;
    format: string | null;
    caption: string | null;
    hashtags: string | null;
    reach: number | null;
    views: number | null;
    likes: number | null;
    comments: number | null;
    saves: number | null;
    shares: number | null;
    follows: number | null;
  }>;
  extractionNotes: string;
  modelUsed: string;
}

function normalizePostFormat(raw: string | null | undefined): PostFormat {
  const val = (raw ?? '').toLowerCase();
  if (val.includes('reel') || val.includes('video')) return 'Reel';
  if (val.includes('carousel')) return 'Carousel';
  if (val.includes('story')) return 'Story';
  return 'Image';
}

export async function extractScreenshotsViaApi(
  screenshots: ScreenshotUploadPayload[]
): Promise<{
  profilePatch: Partial<ProfileSnapshot>;
  extractedPosts: PostRecord[];
  extractionNotes: string;
}> {
  const res = await fetch('/api/extract-screenshots', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ screenshots }),
  });

  const data = (await res.json()) as ScreenshotExtractionResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Extraction failed (${res.status})`);
  }

  const profilePatch: Partial<ProfileSnapshot> = {};
  const p = data.profile || {};
  if (typeof p.username === 'string' && p.username) profilePatch.username = p.username;
  if (typeof p.nameField === 'string' && p.nameField) profilePatch.nameField = p.nameField;
  if (typeof p.categoryLabel === 'string' && p.categoryLabel) profilePatch.categoryLabel = p.categoryLabel;
  if (typeof p.bio === 'string' && p.bio) profilePatch.bio = p.bio;
  if (typeof p.externalLink === 'string' && p.externalLink) profilePatch.externalLink = p.externalLink;
  if (typeof p.ctaButtons === 'string' && p.ctaButtons) profilePatch.ctaButtons = p.ctaButtons;
  if (typeof p.highlightsCount === 'number') profilePatch.highlightsCount = p.highlightsCount;
  if (typeof p.highlightTopics === 'string' && p.highlightTopics) profilePatch.highlightTopics = p.highlightTopics;
  if (typeof p.followersCount === 'number') profilePatch.followersCount = p.followersCount;
  if (typeof p.followingCount === 'number') profilePatch.followingCount = p.followingCount;
  if (typeof p.postsCount === 'number') profilePatch.postsCount = p.postsCount;
  if (typeof p.insightsPeriodDays === 'number') profilePatch.insightsPeriodDays = p.insightsPeriodDays;
  if (typeof p.insightsAccountsReached === 'number') {
    profilePatch.insightsAccountsReached = p.insightsAccountsReached;
  }
  if (typeof p.insightsAccountsEngaged === 'number') {
    profilePatch.insightsAccountsEngaged = p.insightsAccountsEngaged;
  }
  if (typeof p.insightsProfileVisits === 'number') {
    profilePatch.insightsProfileVisits = p.insightsProfileVisits;
  }
  if (typeof p.visualGridNotes === 'string' && p.visualGridNotes) {
    profilePatch.visualGridNotes = p.visualGridNotes;
  }

  const extractedPosts: PostRecord[] = (data.posts || []).map((row, idx) => ({
    id: `shot_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    date: row.date ?? '',
    time: row.time ?? '',
    format: normalizePostFormat(row.format),
    caption: row.caption ?? '',
    hashtags: row.hashtags ?? '',
    reach: typeof row.reach === 'number' ? row.reach : null,
    views: typeof row.views === 'number' ? row.views : null,
    likes: typeof row.likes === 'number' ? row.likes : null,
    comments: typeof row.comments === 'number' ? row.comments : null,
    saves: typeof row.saves === 'number' ? row.saves : null,
    shares: typeof row.shares === 'number' ? row.shares : null,
    follows: typeof row.follows === 'number' ? row.follows : null,
    source: 'screenshot',
  }));

  return {
    profilePatch,
    extractedPosts,
    extractionNotes: data.extractionNotes,
  };
}

export async function runAuditViaApi(
  setup: AccountSetup,
  profile: ProfileSnapshot,
  metrics: CalculatedMetrics
): Promise<AuditReport> {
  const res = await fetch('/api/run-audit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ setup, profile, metrics }),
  });

  const data = (await res.json()) as { report?: AuditReport; error?: string };
  if (!res.ok || !data.report) {
    throw new Error(data.error || `Audit failed (${res.status})`);
  }
  return data.report;
}

export type LyriaModelId = 'lyria-3-clip-preview' | 'lyria-3-pro-preview';

export interface GeneratedMusicTrack {
  audioDataUrl: string;
  mimeType: string;
  lyrics: string;
  modelUsed: LyriaModelId;
}

export async function generateMusicViaApi(
  prompt: string,
  model: LyriaModelId
): Promise<GeneratedMusicTrack> {
  const res = await fetch('/api/generate-music', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, model }),
  });

  const data = (await res.json()) as Partial<GeneratedMusicTrack> & { error?: string };
  if (!res.ok || !data.audioDataUrl) {
    throw new Error(data.error || `Music generation failed (${res.status})`);
  }

  return {
    audioDataUrl: data.audioDataUrl,
    mimeType: data.mimeType || 'audio/mpeg',
    lyrics: data.lyrics || '',
    modelUsed: data.modelUsed || model,
  };
}
