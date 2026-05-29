import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDisclosures } from './_lib/dartClient.js';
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

  const corpCode = String(req.query.corpCode ?? '').trim();
  if (!corpCode) return res.status(400).json({ error: 'corpCode가 필요합니다.' });

  const page = Number(req.query.page ?? 1);
  const reportType = req.query.reportType
    ? String(req.query.reportType)
    : undefined;

  try {
    const disclosures = await getDisclosures(corpCode, {
      page: Number.isFinite(page) ? page : 1,
      reportType,
    });
    return res.status(200).json({ disclosures });
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError('공시 조회에 실패했습니다.', 500);
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  }
}
