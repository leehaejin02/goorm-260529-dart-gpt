import { apiClient } from './client';

export interface SummarizeRequest {
  content?: string;
  rceptNo?: string;
  reportNm?: string;
  flrNm?: string;
  rceptDt?: string;
}

export interface SummarizeResponse {
  summary: string;
  partial?: boolean;
}

export async function summarizeDisclosure(
  body: SummarizeRequest,
): Promise<SummarizeResponse> {
  const { data } = await apiClient.post<SummarizeResponse>('/api/summarize', body);
  return data;
}
