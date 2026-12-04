const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const CHAT_MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
];

const TTS_MODEL_CANDIDATES = [
  'gemini-3.1-flash-tts-preview',
  'gemini-3.8-flash-lite-tts',
  'gemini-2.5-flash-preview-tts',
];

function getGeminiApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return key;
}

export function pcm24kToWav(pcmData: Buffer): Buffer {
  const numChannels = 1;
  const sampleRate = 24000;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmData.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmData]);
}

export interface GeminiContentMessage {
  role: 'user' | 'model';
  parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  >;
}

export async function geminiGenerateContent(options: {
  systemInstruction?: string;
  contents: GeminiContentMessage[];
  temperature?: number;
  maxOutputTokens?: number;
  responseMimeType?: string;
}): Promise<string> {
  const key = getGeminiApiKey();
  let lastErr = 'Gemini request failed';

  for (const model of CHAT_MODEL_CANDIDATES) {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const res = await fetch(
        `${GEMINI_API_BASE}/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...(options.systemInstruction
              ? { systemInstruction: { parts: [{ text: options.systemInstruction }] } }
              : {}),
            contents: options.contents,
            generationConfig: {
              temperature: options.temperature ?? 0.4,
              maxOutputTokens: options.maxOutputTokens ?? 1000,
              ...(options.responseMimeType
                ? { responseMimeType: options.responseMimeType }
                : {}),
            },
          }),
        }
      );

      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (res.ok && typeof text === 'string' && text.trim()) {
        return text.trim();
      }

      lastErr = data?.error?.message || `Model ${model} returned status ${res.status}`;
      if ((res.status === 503 || res.status === 429) && attempt === 0) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }
      if (res.status !== 503 && res.status !== 404 && res.status !== 429) {
        return Promise.reject(new Error(lastErr));
      }
      break;
    }
  }

  throw new Error(lastErr);
}

export async function geminiEmbedText(text: string): Promise<number[] | null> {
  try {
    const key = getGeminiApiKey();
    const res = await fetch(
      `${GEMINI_API_BASE}/gemini-embedding-001:embedContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: { parts: [{ text: text.slice(0, 2000) }] },
        }),
      }
    );
    const data = await res.json();
    if (res.ok && Array.isArray(data?.embedding?.values)) {
      return data.embedding.values as number[];
    }
    return null;
  } catch {
    return null;
  }
}

export async function geminiTranscribeAudio(
  audioBase64: string,
  mimeType: string,
  languageHint: 'en' | 'am' | 'om'
): Promise<string> {
  const cleanMime = (mimeType || 'audio/webm').split(';')[0].trim() || 'audio/webm';
  const langName =
    languageHint === 'am'
      ? "Amharic (አማርኛ — write verbatim in Ge'ez Amharic script)"
      : languageHint === 'om'
      ? 'Afaan Oromo (write verbatim in Qubee)'
      : 'English';

  const raw = await geminiGenerateContent({
    temperature: 0.0,
    maxOutputTokens: 350,
    responseMimeType: 'application/json',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Listen carefully to this voice message recorded from a user microphone (it may be soft or have light room noise). Expected language: ${langName} (it may also be English, Amharic, or Afaan Oromo).
Rules:
1. If you can hear human speech, transcribe the spoken words accurately in the spoken language with NO translation or commentary.
2. Only set "hasClearSpeech": false and "transcript": "" if there is genuinely NO speech at all (pure silence, empty noise, or completely unintelligible sounds). Do NOT discard quiet or accented real speech.
3. NEVER invent filler words when there is only silence.
Return strictly valid JSON: {"hasClearSpeech": boolean, "transcript": string}.`,
          },
          {
            inlineData: {
              mimeType: cleanMime,
              data: audioBase64,
            },
          },
        ],
      },
    ],
  });

  try {
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as {
      hasClearSpeech?: boolean;
      transcript?: string;
    };
    const t = (parsed.transcript || '').trim();
    if (parsed.hasClearSpeech === false || !t || /^\[?\s*unclear\b/i.test(t) || t.length < 2) {
      return '';
    }
    return t;
  } catch {
    const t = raw.trim();
    if (!t || /^\[?\s*unclear\b/i.test(t) || t.length < 2) return '';
    return t;
  }
}

function sanitizeTextForSpeech(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\/(?:emergency|resources|report|my-case|organization-portal|org-login)\b/gi, '')
    .replace(/\bres-[a-z0-9-]+\b/gi, '')
    .replace(/[*#_`~>|]/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 800);
}

export async function geminiTextToSpeechWav(
  text: string,
  language: 'en' | 'am' | 'om' = 'en'
): Promise<{ wav: Buffer; mimeType: string } | null> {
  const key = getGeminiApiKey();
  const cleaned = sanitizeTextForSpeech(text);
  if (!cleaned) return null;

  const promptPrefix =
    language === 'am'
      ? 'Say calmly and gently in Amharic:'
      : language === 'om'
      ? 'Say calmly and gently in Afaan Oromo:'
      : 'Read aloud calmly and compassionately:';

  for (const model of TTS_MODEL_CANDIDATES) {
    try {
      const res = await fetch(
        `${GEMINI_API_BASE}/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: `${promptPrefix} ${cleaned}` }],
              },
            ],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
              },
            },
          }),
        }
      );

      const data = await res.json();
      const inline = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!res.ok || !inline?.data) {
        continue;
      }

      const rawAudio = Buffer.from(inline.data, 'base64');
      const inlineMime = String(inline.mimeType || '').toLowerCase();
      if (!inlineMime || inlineMime.includes('l16') || inlineMime.includes('pcm')) {
        return {
          wav: pcm24kToWav(rawAudio),
          mimeType: 'audio/wav',
        };
      }
      return {
        wav: rawAudio,
        mimeType: inline.mimeType,
      };
    } catch {
      // Try next TTS candidate
    }
  }

  return null;
}
