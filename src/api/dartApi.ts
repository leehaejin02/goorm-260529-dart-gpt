import { apiClient } from './client';
import type { Disclosure } from '../types/disclosure';
import type { YearFinancials } from '../types/financial';

export async function fetchDisclosures(
  corpCode: string,
  reportType?: string,
): Promise<Disclosure[]> {
  const { data } = await apiClient.get<{ disclosures: Disclosure[] }>(
    '/api/disclosures',
    { params: { corpCode, reportType: reportType || undefined } },
  );
  return data.disclosures;
}

export async function fetchFinancials(corpCode: string): Promise<YearFinancials[]> {
  const { data } = await apiClient.get<{ financials: YearFinancials[] }>(
    '/api/financials',
    { params: { corpCode } },
  );
  return data.financials;
}
