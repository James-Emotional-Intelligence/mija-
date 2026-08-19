import { Env } from '../env';
import { AppError } from '../utils/errors';

/**
 * Gemini AI core Client.
 * Connects directly to Google Gemini API using native fetch.
 */
export async function callGemini(
  env: Env,
  prompt: string,
  systemInstruction?: string,
  jsonMode = false
): Promise<string> {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AppError('AI_CONFIG_MISSING', 'Khóa API Gemini chưa được cấu hình trên máy chủ API.', 500);
  }

  const model = 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const payload: Record<string, any> = {
    contents: [
      {
        parts: [
          { text: prompt },
        ],
      },
    ],
  };

  if (systemInstruction) {
    payload.systemInstruction = {
      parts: [
        { text: systemInstruction },
      ],
    };
  }

  if (jsonMode) {
    payload.generationConfig = {
      responseMimeType: 'application/json',
    };
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as any;
    if (!res.ok) {
      console.error('Gemini API Error details:', JSON.stringify(data));
      throw new Error(data.error?.message || 'Gemini API call failed.');
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Không nhận được câu trả lời hợp lệ từ mô hình AI.');
    }

    return text;
  } catch (error: any) {
    console.error('Error invoking Gemini:', error.message);
    throw new AppError('AI_INVOCATION_FAILED', `Lỗi giao tiếp trợ lý AI: ${error.message}`, 500);
  }
}
