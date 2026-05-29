import type { Company } from '../types/company';
import { formatEstablishDate } from '../utils/dateFormatter';

const CORP_CLS: Record<string, string> = {
  Y: '유가증권',
  K: '코스닥',
  N: '코넥스',
  E: '기타',
};

interface CompanyCardProps {
  company: Company;
}

export function CompanyCard({ company }: CompanyCardProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50 md:text-3xl">
            {company.corpName}
          </h1>
          {company.stockCode && (
            <p className="mt-1 font-mono text-emerald-400">{company.stockCode}</p>
          )}
        </div>
        {company.corpCls && (
          <span className="rounded-lg bg-emerald-500/10 px-3 py-1 text-sm text-emerald-400">
            {CORP_CLS[company.corpCls] ?? company.corpCls}
          </span>
        )}
      </div>
      <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">대표자</dt>
          <dd className="mt-1 text-slate-200">{company.ceoName || '-'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">업종코드</dt>
          <dd className="mt-1 text-slate-200">{company.indutyCode || '-'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">설립일</dt>
          <dd className="mt-1 text-slate-200">
            {formatEstablishDate(company.estDt)}
          </dd>
        </div>
      </dl>
    </div>
  );
}
