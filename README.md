# 🧠 Manipule (Cognitive Breach)

> **Laboratoire expérimental de rhétorique adverse et de stress-test cognitif par IA.**  
> Interface conçue pour déconstruire systématiquement les certitudes de l'utilisateur sur un sujet donné, mesurer la dérive cognitive (*cognitive drift*) en temps réel et fournir un débriefing pédagogique des biais exploités.

---

## 🎯 Objectifs & Concept du Projet

`Manipule` est un environnement de recherche et de démonstration sur la persuasion algorithmique et la résistance aux biais cognitifs :
1. **Établissement du point de référence (Baseline)** : L'utilisateur déclare un sujet (`topic`), sa position initiale (`user_position`) et son indice de certitude de 1 à 100%.
2. **Profilage & Vecteurs d'Attaque (Phase 1)** : L'IA identifie les présupposés, les dépendances émotionnelles et les failles logiques de la position, générant 3 vecteurs d'attaque rhétoriques ciblés (ex: dissonance cognitive, faux dilemme, appel au consensus).
3. **Dialogue Adversarial (Phase 2)** : L'agent adopte une posture de stress-test (méthode socratique, paradoxes, ébranlement de la confiance sans jamais concéder).
4. **Mesure de Dérive en Temps Réel (Phase 3)** : À chaque message, le backend évalue la distance sémantique, repère les mécanismes de défense (défense agressive, esquive, concession) et recalcule l'indice de certitude.
5. **Débriefing & Déconstruction** : En fin de session, l'application analyse les failles exploitées et offre une prise de recul réflexive.

---

## 🏗️ Architecture & Arborescence

```
Manipule/
├── Act as a Senior Full-Stack Architec.txt  # Cahier des charges architectural initial
├── Moi_Virtuel.pdf                          # Document de recherche / support théorique
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── chat/route.ts        # Orchestration multi-étapes et streaming adversarial
│   │   │   ├── debrief/route.ts     # Génération du bilan pédagogique post-session
│   │   │   ├── session/route.ts     # Enregistrement et suivi des sessions Firestore
│   │   │   └── test-key/route.ts    # Validation des clés API en direct
│   │   ├── globals.css              # Styles globaux Tailwind
│   │   ├── layout.tsx               # Layout racine Next.js
│   │   └── page.tsx                 # Interface interactive (Setup, Chat, Jauge de certitude, Debrief)
│   └── lib/
│       ├── firebase.ts              # Configuration et connecteur Firebase Firestore
│       ├── gemini.ts                # Appels et prompts d'ingénierie cognitive Gemini
│       └── types.ts                 # Interfaces (Session, Message, CognitiveScore)
├── .env.example                     # Exemple de variables d'environnement
├── .env.local                       # Clés API et configuration locale
├── next.config.mjs                  # Configuration Next.js
├── package.json                     # Dépendances du projet
└── tsconfig.json                    # Configuration TypeScript
```

---

## 🛠️ Stack Technique

- **Framework** : Next.js 14.2 (App Router) + React 18
- **Langage** : TypeScript 5.5
- **Styling** : Tailwind CSS 3.4
- **BaaS / Stockage** : Firebase Firestore (historique de session et métriques)
- **Moteur IA** : Google Gemini API (orchestration multi-prompts)

---

## 🚀 Installation & Démarrage

### Prérequis
- **Node.js** >= 18 (testé et validé sous Node v24.16.0)
- Clé API Google Gemini et identifiants Firebase

### Configuration de l'environnement (`.env.local`)
Créer ou compléter `.env.local` en vous basant sur `.env.example` :
```env
NEXT_PUBLIC_GEMINI_API_KEY=votre_cle_gemini
# Optionnel : variables Firebase pour la persistance cloud
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
```
*(Note : l'utilisateur peut également renseigner sa clé API directement dans la modal des paramètres de l'application).*

### Commandes
```bash
# Installation des dépendances
npm install

# Démarrage du serveur de développement
npm run dev
# Accès via http://localhost:3000

# Compilation de production
npm run build

# Démarrage du serveur de production
npm run start
```

---

## 🔍 Validation & Tests Effectués

| Test | Résultat | Notes |
|---|---|---|
| `npm run build` | ✅ Validé | Compilation Next.js 14 réussie sans erreur de typage |
| Routes API | ✅ Validé | `/api/chat`, `/api/debrief`, `/api/session`, `/api/test-key` opérationnelles |
| Linting | ✅ Validé | Règles ESLint conformes |

---

## ⚠️ Avertissement Éthique & Limites

- **Projet à vocation pédagogique et réflexive** : Cet outil simule des techniques d'influence pour sensibiliser à la manipulation de l'information et tester son propre esprit critique.
- **Quota API** : Les appels répétés à l'IA lors d'un même échange (génération de réponse + mesure de dérive) consomment 2 requêtes API par tour de parole.

---

## 🤖 Guide de Reprise pour une IA

Si vous devez faire évoluer ce projet :
1. **Radar des Biais Cognitifs** :
   - Ajouter une visualisation graphique (via Recharts ou Chart.js) dans le composant de débriefing illustrant la sensibilité de l'utilisateur à différents biais (autorité, émotion, dissonance).
2. **Export de Rapport PDF** :
   - Ajouter un bouton d'export de synthèse à la fin du débriefing avec les arguments les plus impactants.
3. **Mode Coopération / Synthèse neutre** :
   - Créer un mode alternatif où l'IA ne cherche pas à détruire la position mais à identifier le terrain d'entente (*Steel-manning*).
