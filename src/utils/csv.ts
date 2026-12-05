import type { PostFormat, PostRecord } from '../types';

export const CSV_TEMPLATE_HEADERS = [
  'date',
  'format',
  'caption',
  'hashtags',
  'reach',
  'views',
  'likes',
  'comments',
  'saves',
  'shares',
  'follows',
] as const;

export function generateCsvTemplate(): string {
  const rows = [
    CSV_TEMPLATE_HEADERS.join(','),
    [
      '2026-11-18 09:30',
      'Reel',
      '"3 pour-over timing mistakes ruining your morning cup. Save this for tomorrow!"',
      '"#specialtycoffee #pourover #coffeetips #morningritual"',
      '4820',
      '6190',
      '312',
      '29',
      '148',
      '64',
      '19',
    ].join(','),
    [
      '2026-11-21 17:15',
      'Carousel',
      '"Inside our winter roast profile: washed vs honey process explained in 5 slides."',
      '"#coffeeroaster #singleorigin #baristalife"',
      '2940',
      '',
      '184',
      '18',
      '92',
      '27',
      '8',
    ].join(','),
  ];
  return rows.join('\n');
}

function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        row.push(field.trim());
        field = '';
      } else if (char === '\r' && next === '\n') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += char;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell !== ''));
}

function normalizeFormat(raw: string): PostFormat {
  const val = raw.trim().toLowerCase();
  if (val.includes('reel') || val.includes('video')) return 'Reel';
  if (val.includes('carousel') || val.includes('sidecar') || val.includes('album')) return 'Carousel';
  if (val.includes('story') || val.includes('stories')) return 'Story';
  return 'Image';
}

function parseNullableInt(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned.toLowerCase() === 'n/a') return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num);
}

function splitDateAndTime(rawDate: string): { date: string; time: string } {
  const trimmed = rawDate.trim();
  if (!trimmed) return { date: '', time: '' };

  // Handle YYYY-MM-DD HH:mm or YYYY-MM-DDTHH:mm
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})/);
  if (isoMatch) {
    return { date: isoMatch[1], time: isoMatch[2] };
  }

  const dateOnly = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateOnly) {
    return { date: dateOnly[1], time: '' };
  }

  // Fallback Date.parse
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    const hh = String(parsed.getHours()).padStart(2, '0');
    const min = String(parsed.getMinutes()).padStart(2, '0');
    const hasTime = /\d{1,2}:\d{2}/.test(trimmed);
    return {
      date: `${yyyy}-${mm}-${dd}`,
      time: hasTime ? `${hh}:${min}` : '',
    };
  }

  return { date: trimmed.slice(0, 10), time: '' };
}

export interface CsvParseResult {
  posts: PostRecord[];
  warnings: string[];
  error: string | null;
}

export function parsePostsCsv(csvText: string): CsvParseResult {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    return {
      posts: [],
      warnings: [],
      error: 'CSV must include a header row and at least one post row.',
    };
  }

  const headers = matrix[0].map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ''));
  const colIndex = (aliases: string[]): number => {
    for (const alias of aliases) {
      const idx = headers.indexOf(alias);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const dateIdx = colIndex(['date', 'publishedat', 'timestamp', 'postdate', 'datetime']);
  const timeIdx = colIndex(['time', 'posttime']);
  const formatIdx = colIndex(['format', 'type', 'mediatype', 'posttype']);
  const captionIdx = colIndex(['caption', 'text', 'description', 'copy']);
  const hashtagsIdx = colIndex(['hashtags', 'tags']);
  const reachIdx = colIndex(['reach', 'accountsreached']);
  const viewsIdx = colIndex(['views', 'plays', 'impressions']);
  const likesIdx = colIndex(['likes', 'likecount']);
  const commentsIdx = colIndex(['comments', 'commentcount']);
  const savesIdx = colIndex(['saves', 'saved', 'bookmarks']);
  const sharesIdx = colIndex(['shares', 'shared']);
  const followsIdx = colIndex(['follows', 'newfollows', 'followersgained']);

  if (dateIdx === -1 && captionIdx === -1 && reachIdx === -1) {
    return {
      posts: [],
      warnings: [],
      error:
        'Could not recognize CSV columns. Please use the downloadable template headers: date, format, caption, hashtags, reach, views, likes, comments, saves, shares, follows.',
    };
  }

  const warnings: string[] = [];
  const posts: PostRecord[] = [];
  const maxRows = 500;

  if (matrix.length - 1 > maxRows) {
    warnings.push(`Imported first ${maxRows} rows (file had ${matrix.length - 1} rows).`);
  }

  for (let i = 1; i < Math.min(matrix.length, maxRows + 1); i++) {
    const row = matrix[i];
    const rawDate = dateIdx !== -1 ? row[dateIdx] ?? '' : '';
    const { date, time } = splitDateAndTime(rawDate);
    const explicitTime = timeIdx !== -1 ? (row[timeIdx] ?? '').trim().slice(0, 5) : '';

    const post: PostRecord = {
      id: `csv_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      date,
      time: explicitTime || time,
      format: formatIdx !== -1 ? normalizeFormat(row[formatIdx] ?? '') : 'Image',
      caption: captionIdx !== -1 ? (row[captionIdx] ?? '') : '',
      hashtags: hashtagsIdx !== -1 ? (row[hashtagsIdx] ?? '') : '',
      reach: reachIdx !== -1 ? parseNullableInt(row[reachIdx]) : null,
      views: viewsIdx !== -1 ? parseNullableInt(row[viewsIdx]) : null,
      likes: likesIdx !== -1 ? parseNullableInt(row[likesIdx]) : null,
      comments: commentsIdx !== -1 ? parseNullableInt(row[commentsIdx]) : null,
      saves: savesIdx !== -1 ? parseNullableInt(row[savesIdx]) : null,
      shares: sharesIdx !== -1 ? parseNullableInt(row[sharesIdx]) : null,
      follows: followsIdx !== -1 ? parseNullableInt(row[followsIdx]) : null,
      source: 'csv',
    };

    if (!post.date && !post.caption && post.reach === null && post.likes === null) {
      continue;
    }

    posts.push(post);
  }

  if (posts.length === 0) {
    return {
      posts: [],
      warnings,
      error: 'No valid post rows were found in the uploaded CSV.',
    };
  }

  return { posts, warnings, error: null };
}

export function exportPostsToCsv(posts: PostRecord[]): string {
  const escapeCell = (val: string | number | null): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [CSV_TEMPLATE_HEADERS.join(',')];
  for (const p of posts) {
    const dt = p.time ? `${p.date} ${p.time}`.trim() : p.date;
    lines.push(
      [
        escapeCell(dt),
        escapeCell(p.format),
        escapeCell(p.caption),
        escapeCell(p.hashtags),
        escapeCell(p.reach),
        escapeCell(p.views),
        escapeCell(p.likes),
        escapeCell(p.comments),
        escapeCell(p.saves),
        escapeCell(p.shares),
        escapeCell(p.follows),
      ].join(',')
    );
  }
  return lines.join('\n');
}
