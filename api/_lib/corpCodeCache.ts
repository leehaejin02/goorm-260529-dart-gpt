import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import AdmZip from 'adm-zip';

export interface CorpCodeEntry {
  corpCode: string;
  corpName: string;
  stockCode: string;
}

const TMP_CACHE = join(tmpdir(), 'dart-corp-codes.json');
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let memoryCache: CorpCodeEntry[] | null = null;
let loading: Promise<CorpCodeEntry[]> | null = null;

function parseCorpXml(xml: string): CorpCodeEntry[] {
  const entries: CorpCodeEntry[] = [];
  const listRegex =
    /<list>[\s\S]*?<corp_code>([^<]*)<\/corp_code>[\s\S]*?<corp_name>([^<]*)<\/corp_name>[\s\S]*?<stock_code>([^<]*)<\/stock_code>[\s\S]*?<\/list>/g;
  let match: RegExpExecArray | null;
  while ((match = listRegex.exec(xml)) !== null) {
    const corpCode = match[1]?.trim();
    const corpName = match[2]?.trim();
    const stockCode = (match[3]?.trim() ?? '').replace(/\s/g, '');
    if (corpCode && corpName && stockCode.length >= 6) {
      entries.push({ corpCode, corpName, stockCode });
    }
  }
  return entries;
}

function readTmpCache(): CorpCodeEntry[] | null {
  try {
    if (!existsSync(TMP_CACHE)) return null;
    const raw = readFileSync(TMP_CACHE, 'utf8');
    const parsed = JSON.parse(raw) as { savedAt: number; entries: CorpCodeEntry[] };
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
    return parsed.entries;
  } catch {
    return null;
  }
}

function writeTmpCache(entries: CorpCodeEntry[]) {
  try {
    writeFileSync(
      TMP_CACHE,
      JSON.stringify({ savedAt: Date.now(), entries }),
      'utf8',
    );
  } catch {
    // /tmp may be unavailable in some environments — memory cache still works
  }
}

export async function loadCorpCodes(apiKey: string): Promise<CorpCodeEntry[]> {
  if (memoryCache) return memoryCache;

  const tmp = readTmpCache();
  if (tmp) {
    memoryCache = tmp;
    return memoryCache;
  }

  if (loading) return loading;

  loading = (async () => {
    const url = `https://opendart.fss.or.kr/api/corpCode.xml?crtfc_key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`고유번호 목록 다운로드 실패 (${res.status})`);
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();
    const xmlEntry = entries.find((e) => e.entryName.endsWith('.xml'));
    if (!xmlEntry) {
      throw new Error('고유번호 XML 파일을 찾을 수 없습니다.');
    }
    const xml = xmlEntry.getData().toString('utf8');
    memoryCache = parseCorpXml(xml);
    writeTmpCache(memoryCache);
    return memoryCache;
  })();

  try {
    return await loading;
  } finally {
    loading = null;
  }
}

export async function searchCorpCodes(
  apiKey: string,
  query: string,
  limit = 20,
): Promise<CorpCodeEntry[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const all = await loadCorpCodes(apiKey);
  const results: CorpCodeEntry[] = [];
  for (const entry of all) {
    if (
      entry.corpName.toLowerCase().includes(q) ||
      entry.stockCode.includes(q)
    ) {
      results.push(entry);
      if (results.length >= limit) break;
    }
  }
  return results;
}
