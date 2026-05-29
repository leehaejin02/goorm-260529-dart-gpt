import type { VercelRequest, VercelResponse } from '@vercel/node';
import { searchCompanies } from './_lib/dartClient.js';
import { ApiError } from './_lib/errors.js';

function cors(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const q = String(req.query.q ?? '').trim();
  if (!q) return res.status(400).json({ error: '검색어(q)를 입력해 주세요.' });

  try {
    const companies = await searchCompanies(q);
    return res.status(200).json({ companies });
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError('기업 검색에 실패했습니다.', 500);
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  }
}
