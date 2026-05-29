import { useEffect, useState } from 'react';
import { summarizeDisclosure } from '../api/openaiApi';
import type { Disclosure } from '../types/disclosure';
import { LoadingSpinner } from './LoadingSpinner';

interface AiSummaryCardProps {
  disclosure: Disclosure | null;
}

function parseSections(summary: string): { title: string; items: string[] }[] {
  const sections: { title: string; items: string[] }[] = [];
  let current: { title: string; items: string[] } | null = null;

  for (const line of summary.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const heading = trimmed.match(/^##\s+(.+)$/);
    if (heading) {
      current = { title: heading[1], items: [] };
      sections.push(current);
      continue;
    }
    const bullet = trimmed.replace(/^[-*]\s*/, '');
    if (bullet && current) {
      current.items.push(bullet);
    } else if (bullet && !current) {
      current = { title: '요약', items: [bullet] };
      sections.push(current);
    }
  }

  if (sections.length === 0) {
    return [{ title: 'AI 요약', items: [summary] }];
  }
  return sections;
}

export function AiSummaryCard({ disclosure }: AiSummaryCardProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const [partial, setPartial] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSummary(null);
    setPartial(false);
    setError(null);
  }, [disclosure?.rceptNo]);

  const runSummary = async () => {
    if (!disclosure) return;
    setLoading(true);
    setError(null);
    try {
      const result = await summarizeDisclosure({
        rceptNo: disclosure.rceptNo,
        reportNm: disclosure.reportNm,
        flrNm: disclosure.flrNm,
        rceptDt: disclosure.rceptDt,
      });
      setSummary(result.summary);
      setPartial(!!result.partial);
    } catch (e) {
      setError(e instanceof Error ? e.message : '요약에 실패했습니다.');
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  if (!disclosure) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h3 className="text-lg font-semibold text-slate-200">AI 공시 요약</h3>
        <p className="mt-4 text-slate-500">공시를 선택한 후 요약을 요청하세요.</p>
      </div>
    );
  }

  const sections = summary ? parseSections(summary) : [];

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-lg font-semibold text-slate-200">AI 공시 요약</h3>
        <button
          type="button"
          onClick={() => void runSummary()}
          disabled={loading}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
        >
          {loading ? '요약 중...' : 'AI 요약 요청'}
        </button>
      </div>

      {partial && summary && (
        <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
          원문 전체가 아닌 공시 메타 정보 기반 요약입니다.
        </p>
      )}

      {loading && <LoadingSpinner label="AI가 공시를 분석 중입니다..." />}

      {error && (
        <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-4">
          <p className="text-sm text-red-300">{error}</p>
          <button
            type="button"
            onClick={() => void runSummary()}
            className="mt-3 text-sm text-emerald-400 hover:underline"
          >
            다시 시도
          </button>
        </div>
      )}

      {summary && !loading && (
        <div className="mt-6 space-y-6">
          {sections.map((section) => (
            <div key={section.title}>
              <h4 className="mb-2 font-medium text-emerald-400">{section.title}</h4>
              <ul className="list-inside list-disc space-y-1 text-slate-300">
                {section.items.map((item, i) => (
                  <li key={i} className="text-sm leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
