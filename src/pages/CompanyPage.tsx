import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AiSummaryCard } from '../components/AiSummaryCard';
import { CompanyCard } from '../components/CompanyCard';
import { DisclosureList } from '../components/DisclosureList';
import { FinancialChart } from '../components/FinancialChart';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useCompanyData } from '../hooks/useCompanyData';
import type { Disclosure } from '../types/disclosure';

export function CompanyPage() {
  const { corpCode = '' } = useParams<{ corpCode: string }>();
  const { company, financials, disclosures, isLoading, isError, error, refetchAll } =
    useCompanyData(corpCode);
  const [selected, setSelected] = useState<Disclosure | null>(null);

  if (!corpCode) {
    return (
      <p className="text-center text-slate-500">잘못된 접근입니다.</p>
    );
  }

  if (isLoading) {
    return <LoadingSpinner label="기업 데이터를 불러오는 중..." />;
  }

  if (isError || !company) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center">
        <p className="text-red-300">
          {error instanceof Error ? error.message : '데이터를 불러올 수 없습니다.'}
        </p>
        <button
          type="button"
          onClick={refetchAll}
          className="mt-4 text-emerald-400 hover:underline"
        >
          다시 시도
        </button>
        <div className="mt-6">
          <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">
            ← 홈으로
          </Link>
        </div>
      </div>
    );
  }

  const activeDisclosure = selected ?? disclosures[0] ?? null;

  return (
    <div className="space-y-8">
      <Link
        to="/"
        className="inline-block text-sm text-slate-500 hover:text-emerald-400"
      >
        ← 검색으로 돌아가기
      </Link>

      <CompanyCard company={company} />

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h2 className="mb-6 text-xl font-semibold text-slate-100">재무제표</h2>
        <FinancialChart data={financials} />
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-semibold text-slate-100">공시 &amp; AI 분석</h2>
        <DisclosureList
          disclosures={disclosures}
          selected={activeDisclosure}
          onSelect={setSelected}
        />
        <AiSummaryCard disclosure={activeDisclosure} />
      </section>
    </div>
  );
}
