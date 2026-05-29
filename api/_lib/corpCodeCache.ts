import AdmZip from 'adm-zip';

export interface CorpCodeEntry {
  corpCode: string;
  corpName: string;
  stockCode: string;
}

let cache: CorpCodeEntry[] | null = null;
let loading: Promise<CorpCodeEntry[]> | null = null;

function parseCorpXml(xml: string): CorpCodeEntry[] {
  const entries: CorpCodeEntry[] = [];
  const listRegex =
    /<list>[\s\S]*?<corp_code>([^<]*)<\/corp_code>[\s\S]*?<corp_name>([^<]*)<\/corp_name>[\s\S]*?<stock_code>([^<]*)<\/stock_code>[\s\S]*?<\/list>/g;
  let match: RegExpExecArray | null;
  while ((match = listRegex.exec(xml)) !== null) {
    const corpCode = match[1]?.trim();
    const corpName = match[2]?.trim();
    const stockCode = match[3]?.trim();
    if (corpCode && corpName) {
      entries.push({ corpCode, corpName, stockCode: stockCode ?? '' });
    }
  }
  return entries;
}

export async function loadCorpCodes(apiKey: string): Promise<CorpCodeEntry[]> {
  if (cache) return cache;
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
    cache = parseCorpXml(xml);
    return cache;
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
