const DART_MESSAGES: Record<string, string> = {
  '010': '등록되지 않은 API 키입니다.',
  '011': '사용할 수 없는 API 키입니다.',
  '012': '접근이 제한된 IP입니다.',
  '013': '조회된 데이터가 없습니다.',
  '014': '파일이 존재하지 않습니다.',
  '020': '요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.',
  '021': '조회 가능한 회사 수를 초과했습니다.',
  '100': '필수 파라미터가 누락되었습니다.',
  '800': '시스템 점검 중입니다.',
  '900': '정의되지 않은 오류가 발생했습니다.',
  '901': '사용자 수가 많아 서비스가 지연되고 있습니다.',
};

export function dartErrorMessage(status: string, message?: string): string {
  return DART_MESSAGES[status] ?? message ?? `DART API 오류 (코드: ${status})`;
}

export function httpStatusForDart(status: string): number {
  if (status === '013' || status === '014') return 404;
  if (status === '020' || status === '021' || status === '901') return 429;
  if (status.startsWith('01')) return 401;
  return 502;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
