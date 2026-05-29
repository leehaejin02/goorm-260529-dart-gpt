import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { YearFinancials } from '../types/financial';
import { formatNumber, formatPercent } from '../utils/formatNumber';

interface FinancialChartProps {
  data: YearFinancials[];
}

export function FinancialChart({ data }: FinancialChartProps) {
  if (data.length === 0) {
    return (
      <p className="py-8 text-center text-slate-500">재무 데이터가 없습니다.</p>
    );
  }

  const barData = data.map((d) => ({
    year: d.year,
    매출액: d.revenue ?? 0,
    영업이익: d.operatingProfit ?? 0,
    당기순이익: d.netIncome ?? 0,
  }));

  const lineData = data.map((d) => ({
    year: d.year,
    부채비율: d.debtRatio ?? 0,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-4 text-lg font-semibold text-slate-200">주요 재무 지표</h3>
        <div className="h-72 w-full md:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="year" stroke="#94a3b8" />
              <YAxis
                stroke="#94a3b8"
                tickFormatter={(v) => formatNumber(v as number)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                }}
                formatter={(value) => formatNumber(value as number)}
              />
              <Legend />
              <Bar dataKey="매출액" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="영업이익" fill="#34d399" radius={[4, 4, 0, 0]} />
              <Bar dataKey="당기순이익" fill="#6ee7b7" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div>
        <h3 className="mb-4 text-lg font-semibold text-slate-200">부채비율 추이</h3>
        <div className="h-56 w-full md:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="year" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                }}
                formatter={(value) => formatPercent(value as number)}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="부채비율"
                stroke="#fbbf24"
                strokeWidth={2}
                dot={{ fill: '#fbbf24' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
