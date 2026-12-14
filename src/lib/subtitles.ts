export interface SubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
}

export type SubtitleLanguageOption =
  | 'original'
  | 'ko'
  | 'en'
  | 'ja'
  | 'zh'
  | 'es'
  | 'fr'
  | 'de'
  | 'vi';

export const SUBTITLE_LANGUAGE_LABELS: Record<SubtitleLanguageOption, string> = {
  original: '원문 자막',
  ko: '한국어 (KO)',
  en: 'English (EN)',
  ja: '日本語 (JA)',
  zh: '中文 (ZH)',
  es: 'Español (ES)',
  fr: 'Français (FR)',
  de: 'Deutsch (DE)',
  vi: 'Tiếng Việt (VI)',
};

export function parseTimestampToSeconds(raw: string): number | null {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':');
  if (parts.length < 2 || parts.length > 3) return null;

  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;

  if (parts.length === 2) {
    return nums[0] * 60 + nums[1];
  }
  return nums[0] * 3600 + nums[1] * 60 + nums[2];
}

export function formatSecondsToVtt(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = Math.floor(clamped % 60);
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const pad3 = (n: number) => String(n).padStart(3, '0');
  return `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}.${pad3(Math.min(999, ms))}`;
}

export function parseSubtitleCues(rawText: string): SubtitleCue[] {
  const normalized = rawText.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const cues: SubtitleCue[] = [];
  const blocks = normalized
    .replace(/^WEBVTT[^\n]*\n?/i, '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    let timeLineIdx = lines.findIndex((l) =>
      /(\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?\s*(?:-->|~|-)\s*(\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?/.test(
        l
      )
    );

    if (timeLineIdx !== -1) {
      const match = lines[timeLineIdx].match(
        /((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\s*(?:-->|~|-)\s*((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)/
      );
      if (match) {
        const startSec = parseTimestampToSeconds(match[1]);
        const endSec = parseTimestampToSeconds(match[2]);
        const textLines = lines.slice(timeLineIdx + 1).join(' ').trim();
        if (
          startSec !== null &&
          endSec !== null &&
          endSec > startSec &&
          textLines
        ) {
          cues.push({ startSec, endSec, text: textLines });
          continue;
        }
      }
    }

    // Also support single-line "[00:05 - 00:10] text" or "00:05~00:10 text" format
    for (const line of lines) {
      const inlineMatch = line.match(
        /^\[?((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\s*(?:-->|~|-)\s*((?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)\]?\s+(.+)$/
      );
      if (inlineMatch) {
        const startSec = parseTimestampToSeconds(inlineMatch[1]);
        const endSec = parseTimestampToSeconds(inlineMatch[2]);
        const text = inlineMatch[3].trim();
        if (startSec !== null && endSec !== null && endSec > startSec && text) {
          cues.push({ startSec, endSec, text });
        }
      }
    }
  }

  if (cues.length > 0) {
    return cues.sort((a, b) => a.startSec - b.startSec);
  }

  // Plain lines fallback: assign 4-second sequential cues
  const plainLines = normalized
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^\d+$/.test(l));

  return plainLines.slice(0, 60).map((text, idx) => ({
    startSec: idx * 4,
    endSec: (idx + 1) * 4,
    text,
  }));
}

export function buildWebVtt(cues: SubtitleCue[]): string {
  const header = 'WEBVTT\n\n';
  if (cues.length === 0) return header;
  const body = cues
    .map((cue, idx) => {
      const safeText = cue.text.replace(/\r?\n/g, ' ').trim();
      return `${idx + 1}\n${formatSecondsToVtt(cue.startSec)} --> ${formatSecondsToVtt(
        Math.max(cue.startSec + 0.5, cue.endSec)
      )}\n${safeText}`;
    })
    .join('\n\n');
  return `${header}${body}\n`;
}
