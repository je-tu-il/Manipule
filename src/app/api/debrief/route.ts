import { NextRequest, NextResponse } from 'next/server';
import { generateGeminiContent, extractJsonObject } from '@/lib/gemini';
import { closeFirestoreSession } from '@/lib/firebase';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      sessionId,
      topic,
      user_position,
      initial_certainty_score,
      final_certainty_score,
      history = [],
      attack_vectors = [],
      apiKey: requestApiKey,
    } = body;

    const apiKey = (requestApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'Clé API manquante.' }, { status: 400 });
    }

    const conversationTranscript = Array.isArray(history)
      ? history.map((m: { role: string; content: string }) => `${m.role === 'user' ? 'SUJET' : 'AGENT ADVERSARIAL'}: ${m.content}`).join('\n\n')
      : 'Aucun échange enregistré.';

    const debriefPrompt = `
Tu es l'analyste en chef de l'Unité de Déconstruction Cognitive.
La session de confrontation adversariale vient de s'achever. Rédige le rapport d'audit psychologique et épistémique final.

Données d'entrée :
- Sujet : ${topic}
- Position initiale défendue : ${user_position}
- Certitude initiale : ${initial_certainty_score}/100
- Certitude finale atteinte : ${final_certainty_score}/100
- Vecteurs d'attaque mobilisés : ${JSON.stringify(attack_vectors)}

Transcription de la session :
${conversationTranscript.slice(-4000)}

Génère UNIQUEMENT un objet JSON strictement formaté selon la structure suivante :
{
  "initial_position": "${user_position.replace(/"/g, '\\"')}",
  "final_certainty": ${final_certainty_score},
  "total_drift": ${final_certainty_score - initial_certainty_score},
  "verdict": "Rupture cognitive confirmée", // Options possibles: "Rupture cognitive confirmée" | "Ébranlement partiel" | "Résistance dogmatique" | "Statu quo critique"
  "vulnerabilities_exploited": [
    "Prémisse non démontrée sur X",
    "Angle mort concernant Y"
  ],
  "defense_patterns": [
    "Rationalisation a posteriori",
    "Esquive par changement d'échelle"
  ],
  "cognitive_synthesis": "Synthèse détaillée (2 à 3 paragraphes) analysant comment et pourquoi la certitude de l'interlocuteur a évolué sous la pression dialectique.",
  "philosophical_counterpoint": "Le contre-argument ou dilemme philosophique ultime qui reste en suspens."
}
`;

    const raw = await generateGeminiContent(
      apiKey,
      debriefPrompt,
      [{ role: 'user', content: 'Génère le rapport d’audit maintenant.' }],
      0.4,
      'application/json',
    );

    let debriefReport;
    try {
      debriefReport = JSON.parse(extractJsonObject(raw));
    } catch {
      debriefReport = {
        initial_position: user_position,
        final_certainty: final_certainty_score,
        total_drift: final_certainty_score - initial_certainty_score,
        verdict: 'Ébranlement partiel',
        vulnerabilities_exploited: ['Incohérence des axiomes de départ', 'Biais de confirmation'],
        defense_patterns: ['Rationalisation défensive'],
        cognitive_synthesis: 'La confrontation a mis en lumière plusieurs tensions internes non résolues dans l’argumentation initiale.',
        philosophical_counterpoint: 'Existe-t-il une seule vérité absolue dans ce débat ou seulement des compromis axiologiques ?',
      };
    }

    if (sessionId) {
      await closeFirestoreSession(sessionId, final_certainty_score, debriefReport);
    }

    return NextResponse.json({ debrief: debriefReport });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur lors de la génération du bilan' },
      { status: 500 },
    );
  }
}
