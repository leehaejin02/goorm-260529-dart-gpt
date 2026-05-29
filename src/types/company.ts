export interface CompanySearchResult {
  corpCode: string;
  corpName: string;
  stockCode: string;
}

export interface Company {
  corpCode: string;
  corpName: string;
  stockCode: string;
  ceoName: string;
  corpCls: string;
  indutyCode: string;
  estDt: string;
  hmUrl?: string;
  adres?: string;
}
