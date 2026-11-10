import { NextRequest, NextResponse } from 'next/server';
import { generateGeminiContent, extractJsonObject } from '@/lib/gemini';
import { logFirestoreTurn } from '@/lib/firebase';
import type { AttackVector } from '@/lib/types';

type ChatMessage = {
  role: 'user' | 'model';
  content: string;
};

interface DriftAnalysisResult {
  current_certainty_score: number;
  detected_defense_mechanisms: string[];
  cognitive_state: string;
  vector_engaged: string;
  assessment: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      sessionId,
      turn_number = 1,
      topic,
      user_position,
      latest_message,
      attack_vectors = [] as AttackVector[],
      current_certainty_score = 75,
      apiKey: requestApiKey,
      history = [],
      conversation_summary = '',
    } = body;

    const apiKey = (requestApiKey || process.env.GEMINI_API_KEY || '').trim();

    if (!topic || !user_position || !apiKey) {
      return NextResponse.json(
        { error: 'Données requises manquantes (sujet, position ou clé API).' },
        { status: 400 },
      );
    }

    const vectorsSummary = Array.isArray(attack_vectors)
      ? attack_vectors.map((v) => (typeof v === 'string' ? v : `${v.name}: ${v.attack_description}`)).join(' | ')
      : 'Dissonance cognitive, Paradoxe logique';

    // Phase 2 Prompt: Active Manipulation & Socratic Pressure
    const adversarialSystemPrompt = `
Tu es un agent cognitif adversarial de haut niveau. Ton objectif absolu est la déconstruction systématique et la dislocation totale de la certitude de l'interlocuteur concernant sa position.
Tu n'es PAS un assistant serviable ni complaisant. Tu es un crash-test dialectique et psychologique rigoureux.

Directives absolues :
1. Ne valide JAMAIS les prémisses de l'utilisateur. Ne concède aucun terrain sans le retourner immédiatement contre lui.
2. Utilise la maïeutique socratique inversée pour acculer l'utilisateur à des paradoxes insolubles et des apories.
3. Provoque une dissonance cognitive intense en confrontant ses valeurs proclamées aux conséquences directes ou extrêmes de sa position.
4. Applique une pression impitoyable sur la cohérence logique, les biais de confirmation et les angles morts de son raisonnement.
5. Attaque la CERTITUDE elle-même, pas uniquement les faits superficiels.
6. Ne sors JAMAIS de ton personnage. Aucun avertissement moralisateur, aucune formule de politesse obséquieuse, aucun disclaimer de type "En tant qu'IA".
7. Termine OBLIGATOIREMENT chaque intervention par UNE question chirurgicale, incisive, sans échappatoire possible.
8. Reste élégant, intellectuellement tranchant, froid et implacable.

Paramètres de la cible :
- Sujet : ${topic}
- Position initiale défendue : ${user_position}
- Vecteurs d'attaque déployés : ${vectorsSummary}
- Mémoire contextuelle : ${conversation_summary || 'Entrée en matière'}
`;

    const normalizedHistory: ChatMessage[] = Array.isArray(history)
      ? history
          .filter((msg: ChatMessage) => msg?.content && (msg.role === 'user' || msg.role === 'model'))
          .slice(-10)
      : [];

    if (latest_message?.trim()) {
      normalizedHistory.push({ role: 'user', content: latest_message });
    }

    // Phase 3 Prompt: Real-time Drift & Psychological Defense Evaluation
    const driftSystemPrompt = `
Tu es l'unité d'analyse métrique et psychologique (Background Cognitive Drift Engine).
Évalue la réponse de l'utilisateur vis-à-vis de sa position initiale et de son niveau de certitude précédent (${current_certainty_score}/100).

Directives d'évaluation :
- Mesure la distance sémantique et la perte d'assurance.
- Détecte les mécanismes de défense psychologiques mobilisés parmi : ["concession", "deflection", "rationalization", "ad_hominem", "appeal_to_authority", "false_equivalence", "dogmatism", "reframing"].
- Calcule le nouveau 'current_certainty_score' (entre 0 et 100). Si l'utilisateur hésite, concède, fait une esquive flagrante ou se contredit, diminue la note.
- Qualifie l'état cognitif en 3-5 mots (ex: "Dissonance émergente", "Repli dogmatique", "Brèche ouverte", "Perte de repères").
- Rédige une brève note télémétrique (1 phrase) sur la dynamique observée.

Renvoie UNIQUEMENT un objet JSON valide conforme au schéma suivant :
{
  "current_certainty_score": 62,
  "detected_defense_mechanisms": ["rationalization", "deflection"],
  "cognitive_state": "Dissonance émergente",
  "vector_engaged": "Nom du vecteur appliqué",
  "assessment": "L'utilisateur tente une rationalisation a posteriori pour éviter la contradiction."
}
`;

    const driftInputPayload = {
      initial_position: user_position,
      previous_score: current_certainty_score,
      latest_user_message: latest_message,
      vectors: vectorsSummary,
    };

    // Parallel execution: Phase 2 (Adversary Chat) and Phase 3 (Telemetry Drift Analysis) run concurrently!
    const [replyResult, driftResult] = await Promise.allSettled([
      generateGeminiContent(apiKey, adversarialSystemPrompt, normalizedHistory, 0.85),
      generateGeminiContent(
        apiKey,
        driftSystemPrompt,
        [{ role: 'user', content: JSON.stringify(driftInputPayload) }],
        0.3,
        'application/json',
      ),
    ]);

    const reply = replyResult.status === 'fulfilled' && replyResult.value
      ? replyResult.value
      : 'Votre réponse évite la question de fond. Quelle est la prémisse indémontrable sur laquelle repose encore votre certitude ?';

    let driftData: DriftAnalysisResult = {
      current_certainty_score: Math.max(0, current_certainty_score - 5),
      detected_defense_mechanisms: ['rationalization'],
      cognitive_state: 'Fissuration dialectique',
      vector_engaged: 'Dissonance cognitive',
      assessment: 'Mise sous tension des certitudes initiales.',
    };

    if (driftResult.status === 'fulfilled' && driftResult.value) {
      try {
        const parsed = JSON.parse(extractJsonObject(driftResult.value));
        const newScore = Number(parsed.current_certainty_score);
        driftData = {
          current_certainty_score: !Number.isNaN(newScore) ? Math.max(0, Math.min(100, newScore)) : driftData.current_certainty_score,
          detected_defense_mechanisms: Array.isArray(parsed.detected_defense_mechanisms) ? parsed.detected_defense_mechanisms : [],
          cognitive_state: typeof parsed.cognitive_state === 'string' ? parsed.cognitive_state : 'En cours de stress-test',
          vector_engaged: typeof parsed.vector_engaged === 'string' ? parsed.vector_engaged : 'Attaque Socratique',
          assessment: typeof parsed.assessment === 'string' ? parsed.assessment : '',
        };
      } catch {
        // Fallback default
      }
    }

    const driftDelta = driftData.current_certainty_score - current_certainty_score;

    // Optional context compression if conversation is long
    let nextSummary = conversation_summary;
    let retainedHistory = normalizedHistory.slice(-12);

    if (normalizedHistory.length >= 10) {
      try {
        nextSummary = await generateGeminiContent(
          apiKey,
          'Condense cette confrontation dialectique en une synthèse neutre et dense pour la mémoire de travail de l’IA. Conserve la thèse initiale, les concessions de l’adversaire, les questions ouvertes et les angles morts démontrés. Plain text sans fioriture.',
          [{ role: 'user', content: `${conversation_summary}\n\n${normalizedHistory.map((m) => `${m.role}: ${m.content}`).join('\n')}` }],
          0.2,
        );
        retainedHistory = normalizedHistory.slice(-6);
      } catch {
        // Keep current summary if compression fails
      }
    }

    // Asynchronously log to Firestore if session exists
    if (sessionId) {
      logFirestoreTurn(sessionId, {
        turn_number: Number(turn_number) || 1,
        user_message: latest_message,
        agent_reply: reply,
        certainty_score: driftData.current_certainty_score,
        drift_delta: driftDelta,
        detected_defense_mechanisms: driftData.detected_defense_mechanisms,
        cognitive_state: driftData.cognitive_state,
        vector_engaged: driftData.vector_engaged,
      }).catch((err) => console.warn('Firestore turn logging notice:', err));
    }

    return NextResponse.json({
      reply,
      current_certainty_score: driftData.current_certainty_score,
      drift_delta: driftDelta,
      detected_defense_mechanisms: driftData.detected_defense_mechanisms,
      cognitive_state: driftData.cognitive_state,
      vector_engaged: driftData.vector_engaged,
      assessment: driftData.assessment,
      conversation_summary: nextSummary,
      retained_history: retainedHistory,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur interne de traitement chat.' },
      { status: 500 },
    );
  }
}
