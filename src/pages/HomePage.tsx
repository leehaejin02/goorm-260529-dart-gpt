import { useQueries } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchDisclosures } from '../api/dartApi';
import { SearchBar } from '../components/SearchBar';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { popularCompanies } from '../data/popularCompanies';
import { formatDisclosureDate } from '../utils/dateFormatter';

export function HomePage() {
  const disclosureQueries = useQueries({
    queries: popularCompanies.slice(0, 4).map((c) => ({
      queryKey: ['home-disclosures', c.corpCode],
      queryFn: () => fetchDisclosures(c.corpCode),
      staleTime: 5 * 60 * 1000,
    })),
  });

  const recentDisclosures = disclosureQueries
    .flatMap((q, i) =>
      (q.data ?? []).slice(0, 3).map((d) => ({
        ...d,
        corpCode: popularCompanies[i].corpCode,
      })),
    )
    .sort((a, b) => b.rceptDt.localeCompare(a.rceptDt))
    .slice(0, 10);

  const isLoading = disclosureQueries.some((q) => q.isLoading);

  return (
    <div className="space-y-12">
      <section className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-50 md:text-4xl">
          상장기업 공시 &amp; 재무 AI 대시보드
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-slate-400">
          기업명을 검색하고 공시, 재무제표, AI 요약을 한 화면에서 확인하세요.
        </p>
        <div className="mx-auto mt-8 flex justify-center">
          <SearchBar />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-slate-200">인기 기업</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {popularCompanies.map((c) => (
            <Link
              key={c.corpCode}
              to={`/company/${c.corpCode}`}
              className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-4 text-center transition-colors hover:border-emerald-500/40 hover:bg-slate-800/80"
            >
              <p className="font-medium text-slate-100">{c.corpName}</p>
              <p className="mt-1 font-mono text-xs text-slate-500">{c.stockCode}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-slate-200">최근 공시</h2>
        {isLoading ? (
          <LoadingSpinner />
        ) : recentDisclosures.length === 0 ? (
          <p className="text-slate-500">표시할 공시가 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {recentDisclosures.map((d) => (
              <li key={d.rceptNo}>
                <Link
                  to={`/company/${d.corpCode}`}
                  className="flex flex-col gap-1 rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 transition-colors hover:border-slate-600 sm:flex-row sm:items-center sm:justify-between"
                >
                  <span className="line-clamp-1 text-sm text-slate-200">
                    <span className="text-emerald-400/90">{d.corpName}</span>
                    {' · '}
                    {d.reportNm}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {formatDisclosureDate(d.rceptDt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
