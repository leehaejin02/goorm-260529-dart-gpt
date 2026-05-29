import AdmZip from 'adm-zip';
import { ApiError, dartErrorMessage, httpStatusForDart } from './errors.js';
import { searchCorpCodes, type CorpCodeEntry } from './corpCodeCache.js';

const BASE = 'https://opendart.fss.or.kr/api';

function getApiKey(): string {
  const key = process.env.DART_API_KEY;
  if (!key) {
    throw new ApiError('DART API 키가 설정되지 않았습니다.', 500);
  }
  return key;
}

interface DartResponse {
  status: string;
  message: string;
  [key: string]: unknown;
}

async function dartFetch<T extends DartResponse>(
  path: string,
  params: Record<string, string>,
): Promise<T> {
  const url = new URL(`${BASE}/${path}`);
  url.searchParams.set('crtfc_key', getApiKey());
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new ApiError(`DART 서버 오류 (${res.status})`, 502);
  }

  const data = (await res.json()) as T;
  if (data.status !== '000') {
    throw new ApiError(
      dartErrorMessage(data.status, data.message),
      httpStatusForDart(data.status),
      data.status,
    );
  }
  return data;
}

export interface CompanyInfo {
  corpCode: string;
  corpName: string;
  stockCode: string;
  ceoName: string;
  corpCls: string;
  indutyCode: string;
  estDt: string;
  hmUrl?: string;
  adres?: string;
}

export async function getCompany(corpCode: string): Promise<CompanyInfo> {
  const data = await dartFetch<DartResponse & Record<string, string>>('company.json', {
    corp_code: corpCode,
  });
  return {
    corpCode: data.corp_code ?? corpCode,
    corpName: data.corp_name ?? '',
    stockCode: data.stock_code ?? '',
    ceoName: data.ceo_nm ?? '',
    corpCls: data.corp_cls ?? '',
    indutyCode: data.induty_code ?? '',
    estDt: data.est_dt ?? '',
    hmUrl: data.hm_url,
    adres: data.adres,
  };
}

export interface DisclosureItem {
  rceptNo: string;
  corpName: string;
  stockCode: string;
  corpCls: string;
  reportNm: string;
  rceptDt: string;
  flrNm: string;
  rm?: string;
  viewerUrl: string;
}

export async function getDisclosures(
  corpCode: string,
  opts?: { page?: number; reportType?: string; bgnDe?: string; endDe?: string },
): Promise<DisclosureItem[]> {
  const end = opts?.endDe ?? formatDate(new Date());
  const start = opts?.bgnDe ?? formatDate(addMonths(new Date(), -12));

  const data = await dartFetch<DartResponse & { list?: Record<string, string>[] }>(
    'list.json',
    {
      corp_code: corpCode,
      bgn_de: start,
      end_de: end,
      page_no: String(opts?.page ?? 1),
      page_count: '100',
    },
  );

  let items = (data.list ?? []).map((row) => ({
    rceptNo: row.rcept_no ?? '',
    corpName: row.corp_name ?? '',
    stockCode: row.stock_code ?? '',
    corpCls: row.corp_cls ?? '',
    reportNm: row.report_nm ?? '',
    rceptDt: row.rcept_dt ?? '',
    flrNm: row.flr_nm ?? '',
    rm: row.rm,
    viewerUrl: `https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${row.rcept_no ?? ''}`,
  }));

  if (opts?.reportType) {
    const filter = opts.reportType.toLowerCase();
    items = items.filter((i) => i.reportNm.toLowerCase().includes(filter));
  }

  return items.sort((a, b) => b.rceptDt.localeCompare(a.rceptDt));
}

export interface YearFinancials {
  year: string;
  revenue: number | null;
  operatingProfit: number | null;
  netIncome: number | null;
  debtRatio: number | null;
}

const REPORT_CODE_ANNUAL = '11011';

export async function getFinancialsForYear(
  corpCode: string,
  year: string,
): Promise<YearFinancials> {
  const data = await dartFetch<DartResponse & { list?: Record<string, string>[] }>(
    'fnlttSinglAcnt.json',
    {
      corp_code: corpCode,
      bsns_year: year,
      reprt_code: REPORT_CODE_ANNUAL,
    },
  );

  const list = data.list ?? [];
  const cfs = list.filter((r) => r.fs_div === 'CFS');
  const rows = cfs.length > 0 ? cfs : list;

  const findAmount = (names: string[]): number | null => {
    for (const name of names) {
      const row = rows.find((r) => r.account_nm?.includes(name));
      if (row?.thstrm_amount) {
        return parseAmount(row.thstrm_amount);
      }
    }
    return null;
  };

  let debtRatio = findAmount(['부채비율']);
  if (debtRatio === null) {
    const debt = findAmount(['부채총계']);
    const equity = findAmount(['자본총계']);
    if (debt !== null && equity !== null && equity !== 0) {
      debtRatio = Math.round((debt / equity) * 10000) / 100;
    }
  }

  return {
    year,
    revenue: findAmount(['매출액', '수익(매출액)']),
    operatingProfit: findAmount(['영업이익', '영업이익(손실)']),
    netIncome: findAmount(['당기순이익', '당기순이익(손실)']),
    debtRatio,
  };
}

export async function getFinancialsRange(
  corpCode: string,
  endYear?: number,
): Promise<YearFinancials[]> {
  const end = endYear ?? new Date().getFullYear() - 1;
  const years = [end - 2, end - 1, end].map(String);
  const results = await Promise.all(
    years.map(async (year) => {
      try {
        return await getFinancialsForYear(corpCode, year);
      } catch (e) {
        if (e instanceof ApiError && e.code === '013') {
          return { year, revenue: null, operatingProfit: null, netIncome: null, debtRatio: null };
        }
        throw e;
      }
    }),
  );
  return results.filter((r) => r.revenue !== null || r.operatingProfit !== null);
}

export async function searchCompanies(query: string): Promise<CorpCodeEntry[]> {
  return searchCorpCodes(getApiKey(), query);
}

export async function getDocumentText(rceptNo: string): Promise<string> {
  const apiKey = getApiKey();
  const url = `${BASE}/document.xml?crtfc_key=${encodeURIComponent(apiKey)}&rcept_no=${encodeURIComponent(rceptNo)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new ApiError(`공시 문서 다운로드 실패 (${res.status})`, 502);
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  const zip = new AdmZip(buffer);
  const texts: string[] = [];
  for (const entry of zip.getEntries()) {
    if (entry.entryName.endsWith('.xml') || entry.entryName.endsWith('.htm')) {
      const raw = entry.getData().toString('utf8');
      texts.push(stripXml(raw).slice(0, 15000));
    }
  }
  const combined = texts.join('\n').replace(/\s+/g, ' ').trim();
  if (!combined) {
    throw new ApiError('공시 원문을 추출할 수 없습니다.', 404);
  }
  return combined.slice(0, 12000);
}

function parseAmount(value: string): number {
  const n = Number(value.replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

function stripXml(xml: string): string {
  return xml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function addMonths(d: Date, months: number): Date {
  const copy = new Date(d);
  copy.setMonth(copy.getMonth() + months);
  return copy;
}
