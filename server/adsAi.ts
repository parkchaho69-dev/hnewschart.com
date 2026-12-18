import { ThinkingLevel, Type } from '@google/genai';
import { getGeminiApiKeys, getGeminiClientForKey } from './keyConfig.ts';

export interface AdAiAssistInput {
  briefPrompt?: string;
  mediaType: 'image' | 'video' | 'youtube' | 'text';
  currentTitle?: string;
  currentAdvertiser?: string;
  currentDescription?: string;
  linkUrl?: string;
  previewImageDataUrl?: string;
}

export interface AdCopyVariant {
  styleLabel: string;
  title: string;
  description: string;
  ctaText: string;
}

export interface AdAiAssistOutput {
  title: string;
  advertiser: string;
  description: string;
  ctaText: string;
  tags: string[];
  variants: AdCopyVariant[];
}

function parseInlineImageDataUrl(
  dataUrl?: string
): { mimeType: string; data: string } | null {
  if (!dataUrl) return null;
  const match = dataUrl
    .trim()
    .match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;
  const mimeType =
    match[1].toLowerCase() === 'image/jpg'
      ? 'image/jpeg'
      : match[1].toLowerCase();
  const data = match[2];
  // Guard against overly huge preview payloads (~4MB base64)
  if (data.length > 5_500_000) return null;
  return { mimeType, data };
}

export async function generateAdCopyWithAi(
  input: AdAiAssistInput
): Promise<AdAiAssistOutput> {
  const keys = getGeminiApiKeys();
  if (keys.length === 0) {
    throw new Error(
      'AI 기능에 필요한 GEMINI_API_KEY가 설정되지 않았습니다. Settings → Secrets에서 확인해 주세요.'
    );
  }

  const contextLines = [
    `매체 성격: 한국 실시간 뉴스·경제·IT 포털 (H뉴스차트)`,
    `광고 형식: ${
      input.mediaType === 'video'
        ? '동영상 광고'
        : input.mediaType === 'youtube'
          ? '유튜브 영상 광고'
          : input.mediaType === 'image'
            ? '배너 이미지 광고'
            : '텍스트 스폰서 광고'
    }`,
    input.briefPrompt ? `운영자 요청/핵심 내용: ${input.briefPrompt}` : '',
    input.currentAdvertiser ? `광고주/채널 참고: ${input.currentAdvertiser}` : '',
    input.currentTitle ? `기존 제목 참고: ${input.currentTitle}` : '',
    input.currentDescription
      ? `기존 설명 참고: ${input.currentDescription}`
      : '',
    input.linkUrl ? `랜딩 링크: ${input.linkUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const promptText =
    `당신은 대한민국 뉴스 포털 'H뉴스차트'의 시니어 퍼포먼스 마케팅 카피라이터입니다.\n` +
    `아래 정보와(첨부된 경우) 배너 이미지/영상 프레임을 바탕으로, 뉴스 독자에게 신뢰감을 주면서 클릭률을 높이는 광고 메타데이터를 한국어로 작성해 주세요.\n\n` +
    `${contextLines}\n\n` +
    `작성 기준:\n` +
    `1. title: 35자 이내의 명료하고 신뢰감 있는 스폰서 헤드라인 (과장·낚시성·특수기호 남발 금지)\n` +
    `2. advertiser: 20자 이내의 브랜드/광고주명\n` +
    `3. description: 80자 이내의 핵심 가치 설명 문구\n` +
    `4. ctaText: 10자 이내의 행동 유도 버튼 문구 (예: 자세히 보기, 지금 확인, 무료 신청)\n` +
    `5. tags: 관련 검색 키워드 태그 3~5개 (짧은 명사형, # 기호 제외)\n` +
    `6. variants: 서로 다른 톤의 대안 카피 3개 (각각 styleLabel: "신뢰·정보형", "혜택 강조형", "간결 임팩트형")`;

  const inlineImage = parseInlineImageDataUrl(input.previewImageDataUrl);
  const contents = inlineImage
    ? {
        parts: [
          {
            inlineData: {
              mimeType: inlineImage.mimeType,
              data: inlineImage.data,
            },
          },
          { text: promptText },
        ],
      }
    : promptText;

  const candidateModels = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
  let rawText = '';
  let lastError: unknown;

  outerLoop: for (const { apiKey } of keys) {
    const ai = getGeminiClientForKey(apiKey);
    for (const model of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            thinkingConfig: {
              thinkingLevel:
                model === 'gemini-3.5-flash-lite'
                  ? ThinkingLevel.MINIMAL
                  : ThinkingLevel.LOW,
            },
            systemInstruction:
              'You are an editorial Korean advertising copywriter. Output only valid JSON matching the requested schema.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                advertiser: { type: Type.STRING },
                description: { type: Type.STRING },
                ctaText: { type: Type.STRING },
                tags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                variants: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      styleLabel: { type: Type.STRING },
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      ctaText: { type: Type.STRING },
                    },
                    required: ['styleLabel', 'title', 'description', 'ctaText'],
                  },
                },
              },
              required: [
                'title',
                'advertiser',
                'description',
                'ctaText',
                'tags',
                'variants',
              ],
            },
          },
        });
        rawText = (response.text ?? '{}').trim();
        break outerLoop;
      } catch (err) {
        lastError = err;
      }
    }
  }

  if (!rawText) {
    throw lastError instanceof Error
      ? lastError
      : new Error('AI 광고 카피 생성 중 오류가 발생했습니다.');
  }
  const parsed = JSON.parse(rawText) as Partial<AdAiAssistOutput>;

  const safeVariants: AdCopyVariant[] = Array.isArray(parsed.variants)
    ? parsed.variants
        .filter(
          (v): v is AdCopyVariant =>
            Boolean(v) &&
            typeof v.styleLabel === 'string' &&
            typeof v.title === 'string' &&
            typeof v.description === 'string' &&
            typeof v.ctaText === 'string'
        )
        .slice(0, 3)
        .map((v) => ({
          styleLabel: v.styleLabel.trim().slice(0, 24),
          title: v.title.trim().slice(0, 120),
          description: v.description.trim().slice(0, 240),
          ctaText: v.ctaText.trim().slice(0, 32),
        }))
    : [];

  const safeTags = Array.isArray(parsed.tags)
    ? parsed.tags
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.replace(/^#+/, '').trim().slice(0, 24))
        .filter(Boolean)
        .slice(0, 6)
    : [];

  return {
    title:
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim().slice(0, 120)
        : input.currentTitle || '스폰서 광고',
    advertiser:
      typeof parsed.advertiser === 'string' && parsed.advertiser.trim()
        ? parsed.advertiser.trim().slice(0, 60)
        : input.currentAdvertiser || 'SPONSOR',
    description:
      typeof parsed.description === 'string'
        ? parsed.description.trim().slice(0, 240)
        : '',
    ctaText:
      typeof parsed.ctaText === 'string' && parsed.ctaText.trim()
        ? parsed.ctaText.trim().slice(0, 32)
        : '자세히 보기',
    tags: safeTags,
    variants: safeVariants,
  };
}
