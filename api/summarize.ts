import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDocumentText } from './_lib/dartClient.js';
import { ApiError } from './_lib/errors.js';
import { summarizeDisclosure } from './_lib/openaiClient.js';

function cors(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = (req.body ?? {}) as {
    content?: string;
    rceptNo?: string;
    reportNm?: string;
    flrNm?: string;
    rceptDt?: string;
  };

  let content = body.content?.trim() ?? '';
  let partial = false;

  if (!content && body.rceptNo) {
    try {
      content = await getDocumentText(body.rceptNo);
    } catch {
      const meta = [
        body.reportNm && `공시명: ${body.reportNm}`,
        body.flrNm && `제출인: ${body.flrNm}`,
        body.rceptDt && `접수일: ${body.rceptDt}`,
      ]
        .filter(Boolean)
        .join('\n');
      if (!meta) {
        return res.status(400).json({
          error: '공시 원문을 가져올 수 없습니다. content를 직접 전달해 주세요.',
        });
      }
      content = meta;
      partial = true;
    }
  }

  if (!content) {
    return res.status(400).json({ error: '요약할 공시 내용(content 또는 rceptNo)이 필요합니다.' });
  }

  try {
    const result = await summarizeDisclosure(content, partial);
    return res.status(200).json(result);
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError('AI 요약에 실패했습니다.', 500);
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  }
}
