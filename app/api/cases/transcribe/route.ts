import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { geminiTranscribeAudio } from '@/services/gemini';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const audio = formData.get('audio') as File | null;

    if (!audio || audio.size === 0) {
      return NextResponse.json({ error: 'Audio file is required' }, { status: 400 });
    }

    if (process.env.GEMINI_API_KEY) {
      const buf = Buffer.from(await audio.arrayBuffer());
      const transcript = await geminiTranscribeAudio(
        buf.toString('base64'),
        audio.type || 'audio/webm',
        'en'
      );
      return NextResponse.json({ transcript, fallback: false });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        transcript: '',
        fallback: true,
        message: 'Audio saved. Type or edit any additional details below.',
      });
    }

    const openai = new OpenAI({ apiKey });
    const result = await openai.audio.transcriptions.create({
      file: audio,
      model: 'whisper-1',
      prompt: 'Amharic, Afaan Oromo, or English voice note describing a safety concern.',
    });

    return NextResponse.json({
      transcript: result.text || '',
      fallback: false,
    });
  } catch (err) {
    console.warn('Audio transcription error:', err instanceof Error ? err.message : err);
    return NextResponse.json({
      transcript: '',
      fallback: true,
      message: 'Voice recording saved as proof; you can also type any extra notes below.',
    });
  }
}
