import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const FREE_DAILY_AI_SEARCH_LIMIT = Math.max(
  1,
  Number(process.env.AI_SEARCH_FREE_DAILY_LIMIT) || 3
);

export type AiSearchTier = 'free' | 'pro' | 'admin';

export interface AiSearchQuotaStatus {
  tier: AiSearchTier;
  dailyLimit: number | null;
  usedToday: number;
  remainingToday: number | null;
  resetDateKst: string;
}

interface DailyUsageBucket {
  date: string;
  counts: Record<string, number>;
}

function getKstDateKey(now = new Date()): string {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  return new Date(kstMs).toISOString().slice(0, 10);
}

export class AiSearchQuotaStore {
  private readonly dataDir: string;
  private readonly filePath: string;
  private bucket: DailyUsageBucket;

  constructor(baseDir: string) {
    this.dataDir = path.resolve(baseDir, '.data');
    const candidatePath = path.resolve(this.dataDir, 'ai-search-usage.json');
    if (!candidatePath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid AI search usage storage path');
    }
    this.filePath = candidatePath;
    this.bucket = { date: getKstDateKey(), counts: {} };
    this.loadFromDisk();
  }

  private rotateIfNeeded(): void {
    const today = getKstDateKey();
    if (this.bucket.date !== today) {
      this.bucket = { date: today, counts: {} };
    }
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DailyUsageBucket>;
      const today = getKstDateKey();
      if (
        parsed &&
        parsed.date === today &&
        parsed.counts &&
        typeof parsed.counts === 'object'
      ) {
        const cleanCounts: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed.counts)) {
          if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
            cleanCounts[k] = Math.floor(v);
          }
        }
        this.bucket = { date: today, counts: cleanCounts };
      }
    } catch {
      // Start fresh on corrupt file
    }
  }

  private saveToDisk(): void {
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tempPath = path.resolve(this.dataDir, 'ai-search-usage.tmp.json');
      if (!tempPath.startsWith(this.dataDir + path.sep)) return;
      fs.writeFileSync(tempPath, JSON.stringify(this.bucket), 'utf8');
      fs.renameSync(tempPath, this.filePath);
    } catch {
      // Ignore write failures on read-only filesystems
    }
  }

  static buildSubjectKey(uid: string | null, ip: string): string {
    if (uid) return `uid:${uid}`;
    const ipHash = crypto
      .createHash('sha256')
      .update(ip || 'unknown')
      .digest('hex')
      .slice(0, 16);
    return `ip:${ipHash}`;
  }

  getStatus(tier: AiSearchTier, subjectKey: string): AiSearchQuotaStatus {
    this.rotateIfNeeded();
    if (tier === 'pro' || tier === 'admin') {
      return {
        tier,
        dailyLimit: null,
        usedToday: 0,
        remainingToday: null,
        resetDateKst: this.bucket.date,
      };
    }
    const used = this.bucket.counts[subjectKey] ?? 0;
    const remaining = Math.max(0, FREE_DAILY_AI_SEARCH_LIMIT - used);
    return {
      tier: 'free',
      dailyLimit: FREE_DAILY_AI_SEARCH_LIMIT,
      usedToday: used,
      remainingToday: remaining,
      resetDateKst: this.bucket.date,
    };
  }

  consume(tier: AiSearchTier, subjectKey: string): AiSearchQuotaStatus {
    this.rotateIfNeeded();
    if (tier === 'pro' || tier === 'admin') {
      return this.getStatus(tier, subjectKey);
    }
    const prev = this.bucket.counts[subjectKey] ?? 0;
    this.bucket.counts[subjectKey] = prev + 1;
    this.saveToDisk();
    return this.getStatus(tier, subjectKey);
  }
}
