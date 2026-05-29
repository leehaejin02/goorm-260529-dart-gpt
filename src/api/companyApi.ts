import { apiClient } from './client';
import type { Company, CompanySearchResult } from '../types/company';

export async function searchCompanies(q: string): Promise<CompanySearchResult[]> {
  const { data } = await apiClient.get<{ companies: CompanySearchResult[] }>(
    '/api/companies',
    { params: { q } },
  );
  return data.companies;
}

export async function fetchCompany(corpCode: string): Promise<Company> {
  const { data } = await apiClient.get<{ company: Company }>('/api/company', {
    params: { corpCode },
  });
  return data.company;
}
