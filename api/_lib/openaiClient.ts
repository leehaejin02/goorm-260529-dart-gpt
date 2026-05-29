import OpenAI from 'openai';
import { ApiError } from './errors.js';

const MODEL = 'gpt-4.1-mini';

const SYSTEM_PROMPT = `당신은 한국 상장기업 공시를 분석하는 금융 애널리스트입니다.
다음 공시 내용을 일반 투자자도 이해하기 쉽게 요약해 주세요.

반드시 아래 형식으로 작성하세요:

## 핵심 요약
- (bullet 2~4개)

## 긍정 요소
- (bullet 2~3개)

## 주의 요소
- (bullet 2~3개)

## 투자 포인트
- (bullet 3개, 간결하게)`;

export interface SummarizeResult {
  summary: string;
  partial?: boolean;
}

export async function summarizeDisclosure(
  content: string,
  partial = false,
): Promise<SummarizeResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new ApiError('OpenAI API 키가 설정되지 않았습니다.', 500);
  }

  const client = new OpenAI({ apiKey });
  const userContent = partial
    ? `[참고: 공시 원문 전체가 아닌 제목·메타 정보 기반 요약입니다]\n\n${content}`
    : content;

  try {
    const completion = await client.chat.completions.create({
      model: MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `다음 공시 내용을 일반 투자자도 이해하기 쉽게 요약해줘.\n\n${userContent.slice(0, 12000)}`,
        },
      ],
      temperature: 0.4,
      max_tokens: 1500,
    });

    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) {
      throw new ApiError('GPT 응답이 비어 있습니다.', 502);
    }

    return { summary: text, partial };
  } catch (e) {
    if (e instanceof ApiError) throw e;
    const msg = e instanceof Error ? e.message : 'Unknown error';
    if (msg.includes('rate') || msg.includes('429')) {
      throw new ApiError('요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.', 429);
    }
    throw new ApiError(`AI 요약 실패: ${msg}`, 502);
  }
}
