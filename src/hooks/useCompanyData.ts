import { useQuery } from '@tanstack/react-query';
import { fetchCompany } from '../api/companyApi';
import { fetchDisclosures, fetchFinancials } from '../api/dartApi';

const STALE_TIME = 5 * 60 * 1000;

export function useCompanyData(corpCode: string) {
  const companyQuery = useQuery({
    queryKey: ['company', corpCode],
    queryFn: () => fetchCompany(corpCode),
    enabled: !!corpCode,
    staleTime: STALE_TIME,
  });

  const financialsQuery = useQuery({
    queryKey: ['financials', corpCode],
    queryFn: () => fetchFinancials(corpCode),
    enabled: !!corpCode,
    staleTime: STALE_TIME,
  });

  const disclosuresQuery = useQuery({
    queryKey: ['disclosures', corpCode],
    queryFn: () => fetchDisclosures(corpCode),
    enabled: !!corpCode,
    staleTime: STALE_TIME,
  });

  return {
    company: companyQuery.data,
    financials: financialsQuery.data ?? [],
    disclosures: disclosuresQuery.data ?? [],
    isLoading:
      companyQuery.isLoading ||
      financialsQuery.isLoading ||
      disclosuresQuery.isLoading,
    isError:
      companyQuery.isError ||
      financialsQuery.isError ||
      disclosuresQuery.isError,
    error:
      companyQuery.error ??
      financialsQuery.error ??
      disclosuresQuery.error,
    refetchAll: () => {
      void companyQuery.refetch();
      void financialsQuery.refetch();
      void disclosuresQuery.refetch();
    },
  };
}
