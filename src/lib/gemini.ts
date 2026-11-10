export type GeminiMessage = {
  role: 'user' | 'model';
  content: string;
};

const defaultModels = [
  'gemini-3.5-flash',
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
];

export function getModels(): string[] {
  const configured = process.env.GEMINI_MODELS
    ?.split(',')
    .map((model) => model.trim())
    .filter(Boolean);

  return configured?.length ? configured : defaultModels;
}

function isRetryable(status: number): boolean {
  return status === 408 || status === 429 || status === 503 || status >= 500;
}

export function extractJsonObject(raw: string): string {
  if (!raw) return '{}';
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const text = fenced ? fenced[1] : raw;
  return text.trim();
}

export async function generateGeminiContent(
  apiKey: string,
  systemInstruction: string,
  contents: GeminiMessage[],
  temperature = 0.7,
  responseMimeType?: string,
  timeoutMs = 30000,
): Promise<string> {
  if (!apiKey?.trim()) {
    throw new Error("Clé API Gemini absente. Veuillez renseigner votre clé dans les paramètres ou le fichier .env.local.");
  }

  let lastError = 'Échec de la requête vers Gemini API.';
  const models = getModels();

  for (const model of models) {
    let retries = 0;
    const maxRetries = 1;

    while (retries <= maxRetries) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              generationConfig: {
                temperature,
                ...(responseMimeType ? { responseMimeType } : {}),
              },
              contents: contents.map((message) => ({
                role: message.role,
                parts: [{ text: message.content }],
              })),
            }),
          },
        );

        clearTimeout(timer);

        const data = await response.json();
        if (response.ok) {
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          return text;
        }

        lastError = data.error?.message ?? `Gemini ${model} a échoué (HTTP ${response.status}).`;

        if (isRetryable(response.status) && retries < maxRetries) {
          retries++;
          await new Promise((res) => setTimeout(res, 1200));
          continue;
        }

        break; // Pass to next fallback model
      } catch (err: unknown) {
        clearTimeout(timer);
        if (err instanceof Error && err.name === 'AbortError') {
          lastError = `Délai d'attente dépassé (timeout) pour le modèle ${model}.`;
        } else {
          lastError = err instanceof Error ? err.message : String(err);
        }
        break;
      }
    }
  }

  throw new Error(`Modèles Gemini indisponibles : ${lastError}`);
}

export async function testGeminiApiKey(apiKey: string): Promise<{ valid: boolean; model?: string; error?: string }> {
  for (const model of defaultModels) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'Ping' }] }],
          }),
        },
      );
      const data = await response.json();
      if (response.ok && data.candidates?.length) {
        return { valid: true, model };
      }
      if (response.status === 400 || response.status === 403) {
        return { valid: false, error: data.error?.message ?? 'Clé API invalide.' };
      }
    } catch (e) {
      return { valid: false, error: e instanceof Error ? e.message : 'Erreur de connexion.' };
    }
  }
  return { valid: false, error: 'Impossible de joindre les serveurs Gemini.' };
}
