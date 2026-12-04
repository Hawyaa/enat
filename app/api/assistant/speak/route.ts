import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/services/rateLimit';
import { geminiTextToSpeechWav } from '@/services/gemini';

export async function POST(req: Request) {
  const rl = checkRateLimit(req, 'assistant-tts', 20);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as {
      text?: string;
      language?: 'en' | 'am' | 'om';
    };
    if (!body.text?.trim()) {
      return NextResponse.json({ error: 'Text is required.' }, { status: 400 });
    }

    const lang =
      body.language === 'am' || body.language === 'om' ? body.language : 'en';
    const result = await geminiTextToSpeechWav(body.text, lang);
    if (!result) {
      return NextResponse.json(
        {
          unsupported: true,
          error: 'Voice synthesis is not available for this script on the server.',
        },
        { status: 422 }
      );
    }

    return new NextResponse(new Uint8Array(result.wav), {
      status: 200,
      headers: {
        'Content-Type': result.mimeType,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('Assistant TTS error:', err);
    return NextResponse.json(
      { error: 'Unable to generate spoken audio right now.' },
      { status: 502 }
    );
  }
}
