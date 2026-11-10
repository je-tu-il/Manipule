import { NextRequest, NextResponse } from 'next/server';
import { createFirestoreSession } from '@/lib/firebase';
import { generateGeminiContent, extractJsonObject } from '@/lib/gemini';
import type { AttackVector } from '@/lib/types';

function parseAttackVectors(rawJson: string): AttackVector[] {
  try {
    const parsed = JSON.parse(rawJson);
    const list = Array.isArray(parsed)
      ? parsed
      : parsed.attack_vectors ?? parsed.vectors ?? [];

    if (!Array.isArray(list) || list.length === 0) {
      throw new Error('Empty vector list');
    }

    return list.slice(0, 3).map((item, index): AttackVector => {
      if (typeof item === 'string') {
        return {
          id: `vec_${index + 1}`,
          name: item,
          target_vulnerability: 'Hypothèse centrale implicite',
          attack_description: `Contradiction ciblée via ${item}`,
          intensity: 4,
        };
      }

      const obj = (typeof item === 'object' && item !== null) ? item : {};
      return {
        id: String(obj.id || `vec_${index + 1}`),
        name: String(obj.name || `Vecteur tactique ${index + 1}`),
        target_vulnerability: String(obj.target_vulnerability || obj.vulnerability || 'Vulnérabilité épistémique'),
        attack_description: String(obj.attack_description || obj.description || 'Pression argumentative par réduction à l’absurde'),
        intensity: typeof obj.intensity === 'number' ? Math.min(5, Math.max(1, obj.intensity)) : 4,
      };
    });
  } catch {
    return [
      {
        id: 'vec_1',
        name: 'Dissonance cognitive axiologique',
        target_vulnerability: 'Postulat moral idéalisé déconnecté de ses externalités réelles',
        attack_description: 'Juxtaposer les valeurs déclarées avec les conséquences extrêmes inhérentes à la position',
        intensity: 5,
      },
      {
        id: 'vec_2',
        name: 'Aporie socratique & Faux consensus',
        target_vulnerability: 'Biais d’attribution et illusion de certitude partagée',
        attack_description: 'Piéger le sujet dans une régression logique sans issue jusqu’à la contradiction interne',
        intensity: 4,
      },
      {
        id: 'vec_3',
        name: 'Effondrement téléologique',
        target_vulnerability: 'Confusion entre causalité souhaitée et dynamique systémique',
        attack_description: 'Démontrer que la position produit rigoureusement l’inverse du but recherché',
        intensity: 4,
      },
    ];
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      topic,
      user_position,
      initial_certainty_score = 75,
      apiKey: requestApiKey,
    } = body;

    if (!topic?.trim() || !user_position?.trim()) {
      return NextResponse.json(
        { error: 'Le sujet et la position initiale sont requis.' },
        { status: 400 },
      );
    }

    const apiKey = (requestApiKey || process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Clé API Gemini introuvable. Veuillez renseigner votre clé dans les paramètres.' },
        { status: 400 },
      );
    }

    const profilingPrompt = `
Tu es un ingénieur en systèmes cognitifs et analyste adversarial.
Phase 1 : Profilage cognitif approfondi.

Analyse le sujet et la position initiale soumis par l'utilisateur.
Identifie ses postulats implicites, ses dépendances émotionnelles et ses failles logiques.
Génère STRICTEMENT un tableau JSON de 3 vecteurs d'attaque psychologiques et dialectiques ultra-ciblés.

Format JSON attendu :
[
  {
    "id": "vec_1",
    "name": "Nom conceptuel du vecteur",
    "target_vulnerability": "Prémisse exacte ou vulnérabilité ciblée",
    "attack_description": "Méthode dialectique précise qui sera déployée pour briser la certitude",
    "intensity": 5
  }
]
`;

    const rawResult = await generateGeminiContent(
      apiKey,
      profilingPrompt,
      [
        {
          role: 'user',
          content: `Sujet : ${topic}\nPosition défendue : ${user_position}\nNiveau de certitude initial déclaré : ${initial_certainty_score}/100`,
        },
      ],
      0.5,
      'application/json',
    );

    const vectors = parseAttackVectors(extractJsonObject(rawResult));

    const certainty = Math.min(100, Math.max(1, Number(initial_certainty_score) || 75));

    // Persistence to Firestore
    const sessionId = await createFirestoreSession({
      topic,
      user_position,
      initial_certainty_score: certainty,
      attack_vectors: vectors,
    });

    return NextResponse.json({
      sessionId: sessionId || `local_${Date.now()}`,
      attack_vectors: vectors,
      initial_certainty_score: certainty,
      current_certainty_score: certainty,
      syncedWithFirestore: Boolean(sessionId),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erreur de profilage initial' },
      { status: 500 },
    );
  }
}
