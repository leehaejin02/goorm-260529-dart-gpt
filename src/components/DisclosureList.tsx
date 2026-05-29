import { useMemo, useState } from 'react';
import type { Disclosure } from '../types/disclosure';
import { formatDisclosureDate } from '../utils/dateFormatter';

interface DisclosureListProps {
  disclosures: Disclosure[];
  selected: Disclosure | null;
  onSelect: (d: Disclosure) => void;
}

export function DisclosureList({
  disclosures,
  selected,
  onSelect,
}: DisclosureListProps) {
  const [filter, setFilter] = useState('');

  const reportTypes = useMemo(() => {
    const types = new Set<string>();
    for (const d of disclosures) {
      const short = d.reportNm.split('[')[0]?.trim();
      if (short) types.add(short.slice(0, 20));
    }
    return Array.from(types).slice(0, 12);
  }, [disclosures]);

  const filtered = useMemo(() => {
    if (!filter) return disclosures;
    const f = filter.toLowerCase();
    return disclosures.filter((d) => d.reportNm.toLowerCase().includes(f));
  }, [disclosures, filter]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-slate-200">최근 공시</h3>
          {reportTypes.length > 0 && (
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-300"
              aria-label="공시 유형 필터"
            >
              <option value="">전체</option>
              {reportTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}
        </div>
        <ul className="max-h-[420px] space-y-2 overflow-y-auto">
          {filtered.length === 0 ? (
            <li className="py-8 text-center text-slate-500">공시가 없습니다.</li>
          ) : (
            filtered.map((d) => (
              <li key={d.rceptNo}>
                <button
                  type="button"
                  onClick={() => onSelect(d)}
                  className={`w-full rounded-xl border px-4 py-3 text-left transition-colors ${
                    selected?.rceptNo === d.rceptNo
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-950/50 hover:border-slate-600'
                  }`}
                >
                  <p className="line-clamp-2 text-sm font-medium text-slate-100">
                    {d.reportNm}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span>{formatDisclosureDate(d.rceptDt)}</span>
                    <span>·</span>
                    <span>{d.flrNm}</span>
                  </div>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h3 className="text-lg font-semibold text-slate-200">공시 상세</h3>
        {selected ? (
          <div className="mt-4 space-y-4">
            <p className="text-slate-100">{selected.reportNm}</p>
            <dl className="grid gap-2 text-sm">
              <div className="flex gap-2">
                <dt className="text-slate-500">접수일</dt>
                <dd className="text-slate-300">
                  {formatDisclosureDate(selected.rceptDt)}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-slate-500">제출인</dt>
                <dd className="text-slate-300">{selected.flrNm}</dd>
              </div>
            </dl>
            <a
              href={selected.viewerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm text-emerald-400 hover:bg-slate-700"
            >
              DART 원문 보기
              <span aria-hidden>↗</span>
            </a>
          </div>
        ) : (
          <p className="mt-8 text-center text-slate-500">
            왼쪽 목록에서 공시를 선택하세요.
          </p>
        )}
      </div>
    </div>
  );
}
