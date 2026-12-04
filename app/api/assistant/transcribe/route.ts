import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/services/rateLimit';
import { geminiTranscribeAudio } from '@/services/gemini';

export async function POST(req: Request) {
  const rl = checkRateLimit(req, 'assistant-stt', 20);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please wait ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const audio = formData.get('audio') as File | null;
    const langParam = (formData.get('language') as string | null) || 'en';
    const languageHint: 'en' | 'am' | 'om' =
      langParam === 'am' || langParam === 'om' ? langParam : 'en';

    if (!audio || audio.size === 0) {
      return NextResponse.json(
        { error: 'Audio recording is required.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await audio.arrayBuffer();
    const buf = Buffer.from(arrayBuffer);

    // Reject header-only/empty clips or completely flat PCM WAV before sending to Gemini
    if (buf.length < 300) {
      return NextResponse.json({ transcript: '', unclear: true });
    }
    if (
      (audio.type?.includes('wav') || buf.subarray(0, 4).toString('ascii') === 'RIFF') &&
      buf.length > 44
    ) {
      const dataIdx = buf.indexOf('data', 12, 'ascii');
      const pcmStart = dataIdx >= 0 && dataIdx + 8 < buf.length ? dataIdx + 8 : 44;
      let peak = 0;
      let sumSq = 0;
      const sampleCount = Math.floor((buf.length - pcmStart) / 2);
      for (let i = pcmStart; i + 1 < buf.length; i += 2) {
        const s = Math.abs(buf.readInt16LE(i));
        if (s > peak) peak = s;
        sumSq += s * s;
      }
      const rms = sampleCount > 0 ? Math.sqrt(sumSq / sampleCount) : 0;
      if (peak < 80 || rms < 15) {
        return NextResponse.json({ transcript: '', unclear: true });
      }
    }

    const base64 = buf.toString('base64');
    const cleanMime = (audio.type || 'audio/webm').split(';')[0].trim() || 'audio/webm';
    const rawTranscript = await geminiTranscribeAudio(
      base64,
      cleanMime,
      languageHint
    );
    const cleaned = rawTranscript.trim();
    const isUnclear =
      !cleaned ||
      /^\[?\s*unclear\b/i.test(cleaned) ||
      cleaned.length < 2;

    return NextResponse.json({
      transcript: isUnclear ? '' : cleaned,
      unclear: isUnclear,
    });
  } catch (err) {
    console.error('Assistant STT error:', err);
    return NextResponse.json(
      { error: 'Speech recognition failed. You can type your message instead.' },
      { status: 502 }
    );
  }
}
