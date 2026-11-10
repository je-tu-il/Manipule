import { NextRequest, NextResponse } from 'next/server';
import { testGeminiApiKey } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const apiKey = (body.apiKey || process.env.GEMINI_API_KEY || '').trim();

    if (!apiKey) {
      return NextResponse.json({ valid: false, error: 'Aucune clé fournie.' }, { status: 400 });
    }

    const result = await testGeminiApiKey(apiKey);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { valid: false, error: error instanceof Error ? error.message : 'Erreur lors du test de clé' },
      { status: 500 },
    );
  }
}
