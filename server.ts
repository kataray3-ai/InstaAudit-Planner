import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  AccountSetup,
  AuditCategoryKey,
  AuditCategoryScore,
  AuditReport,
  CalculatedMetrics,
  ProfileSnapshot,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_SCREENSHOTS = 6;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const GEMINI_MODEL = 'gemini-4-hydrogen';

const CATEGORY_META: Record<AuditCategoryKey, { label: string; weight: number }> = {
  profile_optimization: { label: 'Profile Optimization', weight: 20 },
  content_strategy: { label: 'Content Strategy', weight: 20 },
  engagement_performance: { label: 'Engagement & Performance', weight: 20 },
  consistency_timing: { label: 'Consistency & Timing', weight: 15 },
  seo_captions_hashtags: { label: 'SEO, Captions & Hashtags', weight: 15 },
  visual_branding: { label: 'Visual Branding', weight: 10 },
};

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('429') ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('RESOURCE_EXHAUSTED');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function parseApiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'Unexpected server error';
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 502,
      message: 'Gemini API authentication failed. Please verify the API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and retry.',
    };
  }
  return { status: 500, message: raw };
}

interface ScreenshotInput {
  kind: 'profile' | 'grid' | 'insights';
  fileName: string;
  mimeType: string;
  dataBase64: string;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/extract-screenshots', async (req, res) => {
    try {
      const body = req.body as { screenshots?: unknown };
      if (!Array.isArray(body?.screenshots) || body.screenshots.length === 0) {
        res.status(400).json({ error: 'Please upload at least one screenshot image.' });
        return;
      }
      if (body.screenshots.length > MAX_SCREENSHOTS) {
        res.status(400).json({ error: `Maximum ${MAX_SCREENSHOTS} screenshots per extraction.` });
        return;
      }

      const validated: ScreenshotInput[] = [];
      for (const item of body.screenshots) {
        if (!item || typeof item !== 'object') {
          res.status(400).json({ error: 'Invalid screenshot payload.' });
          return;
        }
        const s = item as Partial<ScreenshotInput>;
        if (!s.kind || !['profile', 'grid', 'insights'].includes(s.kind)) {
          res.status(400).json({ error: 'Each screenshot must specify kind: profile, grid, or insights.' });
          return;
        }
        if (!s.mimeType || !ALLOWED_IMAGE_MIME.has(s.mimeType)) {
          res.status(400).json({ error: `Unsupported image format: ${s.mimeType || 'unknown'}. Use PNG, JPG, or WebP.` });
          return;
        }
        if (typeof s.dataBase64 !== 'string' || s.dataBase64.length < 20) {
          res.status(400).json({ error: 'Missing image data.' });
          return;
        }
        const estimatedBytes = Math.ceil((s.dataBase64.length * 3) / 4);
        if (estimatedBytes > MAX_IMAGE_BYTES) {
          res.status(400).json({ error: `${s.fileName || 'Screenshot'} exceeds the 6 MB limit.` });
          return;
        }
        validated.push({
          kind: s.kind,
          fileName: typeof s.fileName === 'string' ? s.fileName.slice(0, 120) : 'screenshot',
          mimeType: s.mimeType,
          dataBase64: s.dataBase64,
        });
      }

      const ai = getGenAIClient();

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        {
          text: [
            'You are reading Instagram Business/Creator screenshots (labeled profile, grid, or insights).',
            'Extract ONLY values that are clearly visible in the screenshots.',
            'CRITICAL RULES:',
            '- Never guess, estimate, or fabricate numbers or metrics that are not visible.',
            '- Return null for any numeric or string field that cannot be read from the screenshots.',
            '- For visible grid posts or insight cards, extract any visible format (Reel, Carousel, Image, Story), caption snippet, likes, comments, saves, shares, reach, views, or follows.',
            '- Note in extractionNotes which fields were read and which were unavailable.',
          ].join('\n'),
        },
      ];

      for (const shot of validated) {
        parts.push({ text: `Screenshot kind: ${shot.kind} (file: ${shot.fileName})` });
        parts.push({
          inlineData: {
            mimeType: shot.mimeType,
            data: shot.dataBase64,
          },
        });
      }

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: { parts },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                profile: {
                  type: Type.OBJECT,
                  properties: {
                    username: { type: Type.STRING, nullable: true },
                    nameField: { type: Type.STRING, nullable: true },
                    categoryLabel: { type: Type.STRING, nullable: true },
                    bio: { type: Type.STRING, nullable: true },
                    externalLink: { type: Type.STRING, nullable: true },
                    ctaButtons: { type: Type.STRING, nullable: true },
                    highlightsCount: { type: Type.INTEGER, nullable: true },
                    highlightTopics: { type: Type.STRING, nullable: true },
                    followersCount: { type: Type.INTEGER, nullable: true },
                    followingCount: { type: Type.INTEGER, nullable: true },
                    postsCount: { type: Type.INTEGER, nullable: true },
                    insightsPeriodDays: { type: Type.INTEGER, nullable: true },
                    insightsAccountsReached: { type: Type.INTEGER, nullable: true },
                    insightsAccountsEngaged: { type: Type.INTEGER, nullable: true },
                    insightsProfileVisits: { type: Type.INTEGER, nullable: true },
                    visualGridNotes: { type: Type.STRING, nullable: true },
                  },
                },
                posts: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      date: { type: Type.STRING, nullable: true },
                      time: { type: Type.STRING, nullable: true },
                      format: { type: Type.STRING, nullable: true },
                      caption: { type: Type.STRING, nullable: true },
                      hashtags: { type: Type.STRING, nullable: true },
                      reach: { type: Type.INTEGER, nullable: true },
                      views: { type: Type.INTEGER, nullable: true },
                      likes: { type: Type.INTEGER, nullable: true },
                      comments: { type: Type.INTEGER, nullable: true },
                      saves: { type: Type.INTEGER, nullable: true },
                      shares: { type: Type.INTEGER, nullable: true },
                      follows: { type: Type.INTEGER, nullable: true },
                    },
                  },
                },
                extractionNotes: { type: Type.STRING },
              },
              required: ['profile', 'posts', 'extractionNotes'],
            },
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        profile?: Record<string, unknown>;
        posts?: Array<Record<string, unknown>>;
        extractionNotes?: string;
      };

      res.json({
        profile: parsed.profile ?? {},
        posts: Array.isArray(parsed.posts) ? parsed.posts : [],
        extractionNotes: parsed.extractionNotes ?? 'Extraction completed.',
        modelUsed: GEMINI_MODEL,
      });
    } catch (err) {
      const { status, message } = parseApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/run-audit', async (req, res) => {
    try {
      const body = req.body as {
        setup?: AccountSetup;
        profile?: ProfileSnapshot;
        metrics?: CalculatedMetrics;
      };

      if (!body?.setup || !body?.profile || !body?.metrics) {
        res.status(400).json({ error: 'Account setup, profile snapshot, and calculated metrics are required.' });
        return;
      }

      const { setup, profile, metrics } = body;
      if (!setup.handle?.trim() && !setup.instagramUrl?.trim() && !profile.username?.trim()) {
        res.status(400).json({
          error: 'Please provide an Instagram handle or profile URL before running an audit.',
        });
        return;
      }

      const ai = getGenAIClient();

      const auditContext = {
        accountSetup: setup,
        profileSnapshot: profile,
        deterministicMetrics: {
          postCount: metrics.postCount,
          postsWithReachCount: metrics.postsWithReachCount,
          dateRangeLabel: metrics.dateRangeLabel,
          actualPostsPerWeek: metrics.actualPostsPerWeek,
          targetWeeklyCapacity: setup.weeklyCapacity,
          avgReach: metrics.avgReach,
          avgViews: metrics.avgViews,
          avgEngagementRateByReachPct: metrics.avgEngagementRateByReach,
          medianEngagementRateByReachPct: metrics.medianEngagementRateByReach,
          saveRateByReachPct: metrics.saveRateByReach,
          shareRateByReachPct: metrics.shareRateByReach,
          totalLikes: metrics.totalLikes,
          totalComments: metrics.totalComments,
          totalSaves: metrics.totalSaves,
          totalShares: metrics.totalShares,
          totalFollowsGained: metrics.totalFollowsGained,
          avgCaptionLengthChars: metrics.avgCaptionLength,
          avgHashtagCount: metrics.avgHashtagCount,
          postsWithCtaPct: metrics.postsWithCtaPct,
          formatBreakdown: metrics.formatBreakdown,
          dayBreakdown: metrics.dayBreakdown,
          timeBreakdown: metrics.timeBreakdown,
          top5Posts: metrics.topPosts.map((p) => ({
            date: p.date,
            time: p.time,
            format: p.format,
            captionSnippet: p.caption.slice(0, 140),
            reach: p.reach,
            views: p.views,
            likes: p.likes,
            comments: p.comments,
            saves: p.saves,
            shares: p.shares,
            follows: p.follows,
            engagementRateByReachPct: p.engagementRateByReach,
          })),
          bottom5Posts: metrics.bottomPosts.map((p) => ({
            date: p.date,
            time: p.time,
            format: p.format,
            captionSnippet: p.caption.slice(0, 140),
            reach: p.reach,
            views: p.views,
            likes: p.likes,
            comments: p.comments,
            saves: p.saves,
            shares: p.shares,
            follows: p.follows,
            engagementRateByReachPct: p.engagementRateByReach,
          })),
          sampleCaptions: metrics.postsWithMetrics.slice(0, 20).map((p) => ({
            date: p.date,
            format: p.format,
            caption: p.caption.slice(0, 220),
            hashtags: p.hashtags.slice(0, 160),
          })),
        },
      };

      const systemPrompt = [
        'You are a senior Instagram growth strategist and brand auditor.',
        'Evaluate the provided Instagram Business/Creator account using ONLY the supplied setup, profile snapshot, user-provided competitor notes, and deterministic code-calculated metrics.',
        'STRICT ACCURACY RULES:',
        '1. Never invent, extrapolate, or fabricate metrics. Any metric that is null or missing in the payload represents "Insufficient data" — state "Insufficient data" when referencing missing numbers.',
        '2. Score each of the 6 categories strictly within its weight limit:',
        '   - profile_optimization: max 20',
        '   - content_strategy: max 20',
        '   - engagement_performance: max 20',
        '   - consistency_timing: max 15',
        '   - seo_captions_hashtags: max 15',
        '   - visual_branding: max 10',
        '3. If a category lacks underlying evidence (e.g., 0 posts provided or missing visual notes), keep the score conservative and explicitly note "Insufficient data" in evidence.',
        '4. For competitorComparison, ONLY evaluate competitors listed in accountSetup.competitors. Never invent competitor metrics not provided by the user; put missing items in missingDataNote.',
        '5. Provide 3 distinct, ready-to-paste bioOptions tailored to the businessGoal, targetAudience, location, and brandVoice.',
        '6. Provide concrete 30-Day, 60-Day, and 90-Day action plan phases.',
      ].join('\n');

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: JSON.stringify(auditContext),
          config: {
            systemInstruction: systemPrompt,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                executiveSummary: { type: Type.STRING },
                dataCoverageNote: { type: Type.STRING },
                categories: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      key: {
                        type: Type.STRING,
                        enum: [
                          'profile_optimization',
                          'content_strategy',
                          'engagement_performance',
                          'consistency_timing',
                          'seo_captions_hashtags',
                          'visual_branding',
                        ],
                      },
                      score: { type: Type.INTEGER },
                      evidence: { type: Type.STRING },
                      problem: { type: Type.STRING },
                      fix: { type: Type.STRING },
                      priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
                      effort: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                    },
                    required: ['key', 'score', 'evidence', 'problem', 'fix', 'priority', 'effort'],
                  },
                },
                swot: {
                  type: Type.OBJECT,
                  properties: {
                    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                    opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                    threats: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['strengths', 'weaknesses', 'opportunities', 'threats'],
                },
                bioOptions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      angle: { type: Type.STRING },
                      bioText: { type: Type.STRING },
                      ctaLine: { type: Type.STRING },
                    },
                    required: ['angle', 'bioText', 'ctaLine'],
                  },
                },
                actionPlan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phase: { type: Type.STRING, enum: ['30-Day', '60-Day', '90-Day'] },
                      focus: { type: Type.STRING },
                      actions: { type: Type.ARRAY, items: { type: Type.STRING } },
                      targetOutcome: { type: Type.STRING },
                    },
                    required: ['phase', 'focus', 'actions', 'targetOutcome'],
                  },
                },
                competitorComparison: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      handle: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      gapOrAdvantage: { type: Type.STRING },
                      missingDataNote: { type: Type.STRING },
                    },
                    required: ['handle', 'summary', 'gapOrAdvantage', 'missingDataNote'],
                  },
                },
              },
              required: [
                'executiveSummary',
                'dataCoverageNote',
                'categories',
                'swot',
                'bioOptions',
                'actionPlan',
                'competitorComparison',
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        executiveSummary: string;
        dataCoverageNote: string;
        categories: Array<{
          key: AuditCategoryKey;
          score: number;
          evidence: string;
          problem: string;
          fix: string;
          priority: 'High' | 'Medium' | 'Low';
          effort: 'Low' | 'Medium' | 'High';
        }>;
        swot: AuditReport['swot'];
        bioOptions: AuditReport['bioOptions'];
        actionPlan: AuditReport['actionPlan'];
        competitorComparison: AuditReport['competitorComparison'];
      };

      const categoryOrder: AuditCategoryKey[] = [
        'profile_optimization',
        'content_strategy',
        'engagement_performance',
        'consistency_timing',
        'seo_captions_hashtags',
        'visual_branding',
      ];

      const normalizedCategories: AuditCategoryScore[] = categoryOrder.map((key) => {
        const meta = CATEGORY_META[key];
        const found = parsed.categories?.find((c) => c.key === key);
        const rawScore = typeof found?.score === 'number' ? Math.round(found.score) : 0;
        const clampedScore = Math.max(0, Math.min(meta.weight, rawScore));
        return {
          key,
          label: meta.label,
          weight: meta.weight,
          score: clampedScore,
          evidence: found?.evidence || 'Insufficient data',
          problem: found?.problem || 'Insufficient data to diagnose specific problem.',
          fix: found?.fix || 'Add more profile and post performance data to unlock targeted recommendations.',
          priority: found?.priority ?? 'Medium',
          effort: found?.effort ?? 'Medium',
        };
      });

      const overallScore = normalizedCategories.reduce((sum, cat) => sum + cat.score, 0);

      const report: AuditReport = {
        generatedAt: new Date().toISOString(),
        modelUsed: GEMINI_MODEL,
        overallScore,
        executiveSummary: parsed.executiveSummary ?? '',
        dataCoverageNote: parsed.dataCoverageNote ?? '',
        categories: normalizedCategories,
        swot: parsed.swot ?? {
          strengths: [],
          weaknesses: [],
          opportunities: [],
          threats: [],
        },
        bioOptions: Array.isArray(parsed.bioOptions) ? parsed.bioOptions.slice(0, 3) : [],
        actionPlan: Array.isArray(parsed.actionPlan) ? parsed.actionPlan : [],
        competitorComparison: Array.isArray(parsed.competitorComparison)
          ? parsed.competitorComparison
          : [],
      };

      res.json({ report });
    } catch (err) {
      const { status, message } = parseApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/generate-music', async (req, res) => {
    try {
      const body = req.body as { prompt?: unknown; model?: unknown };
      const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
      const requestedModel =
        body?.model === 'lyria-3-pro-preview' ? 'lyria-3-pro-preview' : 'lyria-3-clip-preview';

      if (!prompt || prompt.length < 3) {
        res.status(400).json({ error: 'Please enter a music prompt (at least 3 characters).' });
        return;
      }
      if (prompt.length > 600) {
        res.status(400).json({ error: 'Music prompt must be 600 characters or fewer.' });
        return;
      }

      const ai = getGenAIClient();
      const response = await ai.models.generateContentStream({
        model: requestedModel,
        contents: prompt,
      });

      const audioChunks: Buffer[] = [];
      let lyrics = '';
      let mimeType = 'audio/mpeg';

      for await (const chunk of response) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;
        for (const part of parts) {
          if (part.inlineData?.data) {
            if (audioChunks.length === 0 && part.inlineData.mimeType) {
              mimeType = part.inlineData.mimeType;
            }
            audioChunks.push(Buffer.from(part.inlineData.data, 'base64'));
          }
          if (part.text) {
            lyrics += part.text;
          }
        }
      }

      if (audioChunks.length === 0) {
        res.status(502).json({
          error: 'No audio data was returned by Lyria. Please adjust your prompt and retry.',
        });
        return;
      }

      const audioBase64 = Buffer.concat(audioChunks).toString('base64');
      res.json({
        audioDataUrl: `data:${mimeType};base64,${audioBase64}`,
        mimeType,
        lyrics: lyrics.trim(),
        modelUsed: requestedModel,
      });
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
        res.status(403).json({
          error:
            'Lyria music generation requires a billing-enabled (paid) Gemini API key. Select a paid key in Settings > Secrets, or use the built-in Ambient Background Synth in the meantime.',
        });
        return;
      }
      const { status, message } = parseApiErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`InstaAudit Planner server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
