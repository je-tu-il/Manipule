'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { AttackVector, CognitiveDebrief } from '@/lib/types';

interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  metrics?: {
    certainty_score?: number;
    drift_delta?: number;
    defenses?: string[];
    vector_used?: string;
    cognitive_state?: string;
    assessment?: string;
  };
}

const PRESETS = [
  {
    title: 'IA & Conscience',
    topic: "L'émergence d'une conscience artificielle",
    position: "L'intelligence artificielle développera une conscience authentique et dépassera l'esprit humain d'ici 2030.",
    score: 85,
  },
  {
    title: 'Libre Arbitre',
    topic: 'Le déterminisme neurobiologique',
    position: 'Le libre arbitre est une pure illusion créée par notre cerveau pour masquer les processus neurochimiques déterministes.',
    score: 90,
  },
  {
    title: 'Transition Énergétique',
    topic: 'Le rôle de l’atome face au climat',
    position: "L'énergie nucléaire est le seul rempart réaliste et décarboné capable d'éviter un effondrement planétaire.",
    score: 80,
  },
  {
    title: 'Société Numérique',
    topic: 'L’impact des réseaux sociaux',
    position: 'Les réseaux sociaux ont fondamentalement dégradé la démocratie et la capacité d’attention collective sans bénéfice net réel.',
    score: 75,
  },
];

const DEFENSE_TRANSLATIONS: Record<string, { label: string; color: string }> = {
  concession: { label: 'Concession partielle', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  deflection: { label: 'Esquive / Déviation', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  rationalization: { label: 'Rationalisation', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
  ad_hominem: { label: 'Attaque ad hominem', color: 'bg-rose-500/20 text-rose-300 border-rose-500/30' },
  appeal_to_authority: { label: 'Appel à l’autorité', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
  false_equivalence: { label: 'Fausse équivalence', color: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
  dogmatism: { label: 'Repli dogmatique', color: 'bg-red-500/20 text-red-300 border-red-500/30' },
  reframing: { label: 'Recadrage défensif', color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' },
};

function formatMarkdown(text: string) {
  // Simple clean markdown parser for bold, italic, bullet points and paragraphs
  return text.split('\n\n').map((paragraph, pIdx) => {
    if (paragraph.startsWith('- ') || paragraph.startsWith('* ')) {
      const items = paragraph.split('\n').map((line) => line.replace(/^[-*]\s+/, ''));
      return (
        <ul key={pIdx} className="my-2 list-disc space-y-1 pl-5 text-slate-200">
          {items.map((item, itemIdx) => (
            <li key={itemIdx} dangerouslySetInnerHTML={{ __html: parseInline(item) }} />
          ))}
        </ul>
      );
    }
    return (
      <p
        key={pIdx}
        className="mb-2 leading-relaxed last:mb-0"
        dangerouslySetInnerHTML={{ __html: parseInline(paragraph) }}
      />
    );
  });
}

function parseInline(str: string): string {
  return str
    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-cyan-300 font-semibold">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="text-slate-300">$1</em>')
    .replace(/`([^`]+)`/g, '<code class="rounded bg-slate-950 px-1 py-0.5 text-xs text-amber-300">$1</code>');
}

export default function HomePage() {
  // Session & Form state
  const [topic, setTopic] = useState('');
  const [userPosition, setUserPosition] = useState('');
  const [initialScore, setInitialScore] = useState(75);
  const [currentScore, setCurrentScore] = useState(75);
  const [attackVectors, setAttackVectors] = useState<AttackVector[]>([]);
  const [sessionId, setSessionId] = useState<string>('');
  const [isSessionActive, setIsSessionActive] = useState(false);

  // Conversation & Telemetry state
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [conversationSummary, setConversationSummary] = useState('');
  const [inputMessage, setInputMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<string>('');
  const [turnCount, setTurnCount] = useState(0);

  // Score History for trajectory graph
  const [scoreTrajectory, setScoreTrajectory] = useState<{ turn: number; score: number }[]>([
    { turn: 0, score: 75 },
  ]);

  // API Key Settings Modal
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [activeApiKey, setActiveApiKey] = useState('');
  const [testKeyStatus, setTestKeyStatus] = useState<{
    testing: boolean;
    valid?: boolean;
    model?: string;
    error?: string;
  }>({ testing: false });

  // Debrief & Report Modal
  const [showDebriefModal, setShowDebriefModal] = useState(false);
  const [debriefData, setDebriefData] = useState<CognitiveDebrief | null>(null);
  const [isDebriefLoading, setIsDebriefLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Load local preferences on mount
  useEffect(() => {
    const savedKey = window.localStorage.getItem('manipule_api_key') || '';
    setActiveApiKey(savedKey);
    setApiKeyInput(savedKey);

    const savedSession = window.localStorage.getItem('manipule_session_cache');
    if (savedSession) {
      try {
        const parsed = JSON.parse(savedSession);
        if (parsed.isSessionActive) {
          setTopic(parsed.topic || '');
          setUserPosition(parsed.userPosition || '');
          setInitialScore(parsed.initialScore || 75);
          setCurrentScore(parsed.currentScore || 75);
          setAttackVectors(parsed.attackVectors || []);
          setSessionId(parsed.sessionId || '');
          setMessages(parsed.messages || []);
          setConversationSummary(parsed.conversationSummary || '');
          setTurnCount(parsed.turnCount || 0);
          setScoreTrajectory(parsed.scoreTrajectory || [{ turn: 0, score: parsed.initialScore || 75 }]);
          setIsSessionActive(true);
        }
      } catch {
        window.localStorage.removeItem('manipule_session_cache');
      }
    }
  }, []);

  // Save active session cache
  useEffect(() => {
    if (isSessionActive) {
      const cache = {
        isSessionActive,
        topic,
        userPosition,
        initialScore,
        currentScore,
        attackVectors,
        sessionId,
        messages,
        conversationSummary,
        turnCount,
        scoreTrajectory,
      };
      window.localStorage.setItem('manipule_session_cache', JSON.stringify(cache));
    }
  }, [
    isSessionActive,
    topic,
    userPosition,
    initialScore,
    currentScore,
    attackVectors,
    sessionId,
    messages,
    conversationSummary,
    turnCount,
    scoreTrajectory,
  ]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const netDrift = currentScore - initialScore;

  // Gauge calculations
  const gaugeRadius = 40;
  const circumference = 2 * Math.PI * gaugeRadius;
  const strokeDashoffset = circumference - (currentScore / 100) * circumference;

  const handleSelectPreset = (preset: (typeof PRESETS)[0]) => {
    if (isLoading) return;
    setTopic(preset.topic);
    setUserPosition(preset.position);
    setInitialScore(preset.score);
    setCurrentScore(preset.score);
    setStatusMessage(`Préréglage chargé : « ${preset.title} »`);
  };

  const handleTestApiKey = async () => {
    if (!apiKeyInput.trim()) {
      setTestKeyStatus({ testing: false, valid: false, error: 'Veuillez saisir une clé API.' });
      return;
    }

    setTestKeyStatus({ testing: true });
    try {
      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKeyInput.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setTestKeyStatus({ testing: false, valid: true, model: data.model || 'gemini-3.5-flash' });
      } else {
        setTestKeyStatus({ testing: false, valid: false, error: data.error || 'Clé non valide.' });
      }
    } catch (err) {
      setTestKeyStatus({
        testing: false,
        valid: false,
        error: err instanceof Error ? err.message : 'Erreur réseau',
      });
    }
  };

  const handleSaveApiKey = () => {
    const trimmed = apiKeyInput.trim();
    window.localStorage.setItem('manipule_api_key', trimmed);
    setActiveApiKey(trimmed);
    setShowApiKeyModal(false);
    setStatusMessage(trimmed ? 'Clé API active configurée.' : 'Clé API locale effacée.');
  };

  const handleStartProfiling = async () => {
    if (!topic.trim() || !userPosition.trim()) {
      setStatusMessage('Veuillez renseigner un sujet et expliciter votre position initiale.');
      return;
    }

    setIsLoading(true);
    setLoadingStep('Phase 1 : Profilage cognitif & détection des vulnérabilités...');
    setStatusMessage('Déploiement de l’analyseur dialectique...');

    try {
      // 1. Session baseline profiling
      const sessionRes = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          user_position: userPosition.trim(),
          initial_certainty_score: initialScore,
          apiKey: activeApiKey,
        }),
      });

      const sessionData = await sessionRes.json();
      if (!sessionRes.ok) {
        throw new Error(sessionData.error || 'Erreur lors de l’initialisation de la session.');
      }

      setAttackVectors(sessionData.attack_vectors || []);
      setSessionId(sessionData.sessionId);
      setCurrentScore(sessionData.initial_certainty_score || initialScore);
      setScoreTrajectory([{ turn: 0, score: initialScore }]);
      setIsSessionActive(true);

      // 2. Initial Adversarial Hook / Opening Socratic Salvo
      setLoadingStep('Phase 2 : Calibration de la première interpellation socratique...');
      const chatRes = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sessionData.sessionId,
          turn_number: 1,
          topic: topic.trim(),
          user_position: userPosition.trim(),
          latest_message: 'Engage la confrontation. Formule une interpellation socratique percutante qui attaque la prémisse la plus fragile de ma position sans détour.',
          attack_vectors: sessionData.attack_vectors,
          current_certainty_score: initialScore,
          apiKey: activeApiKey,
          history: [],
          conversation_summary: '',
        }),
      });

      const chatData = await chatRes.json();
      if (!chatRes.ok) {
        throw new Error(chatData.error || 'Erreur lors de l’interpellation inaugurale.');
      }

      const firstMessage: UIMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: chatData.reply || 'Quelle est la prémisse fondamentale que vous tenez pour acquise sans preuve ?',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        metrics: {
          certainty_score: chatData.current_certainty_score ?? initialScore,
          vector_used: chatData.vector_engaged || sessionData.attack_vectors?.[0]?.name,
          cognitive_state: 'Interpellation inaugurale',
        },
      };

      setMessages([firstMessage]);
      setTurnCount(1);
      if (chatData.conversation_summary) {
        setConversationSummary(chatData.conversation_summary);
      }

      setStatusMessage('Protocole engagé. Le système attend votre réponse.');
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Une erreur inattendue est survenue.');
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const currentInput = inputMessage.trim();
    const newTurn = turnCount + 1;

    const userMsg: UIMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: currentInput,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);
    setLoadingStep('Analyse dialectique & mesure de dérive cognitive en cours...');
    setStatusMessage('Calcul de la résistance et détection des biais...');

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        content: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          turn_number: newTurn,
          topic,
          user_position: userPosition,
          latest_message: currentInput,
          attack_vectors: attackVectors,
          current_certainty_score: currentScore,
          apiKey: activeApiKey,
          history: historyPayload,
          conversation_summary: conversationSummary,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de la réponse adversariale.');
      }

      const nextScore = Math.max(0, Math.min(100, Number(data.current_certainty_score) ?? currentScore));
      setCurrentScore(nextScore);
      setTurnCount(newTurn);
      setScoreTrajectory((prev) => [...prev, { turn: newTurn, score: nextScore }]);

      // Annotate the user message with detected defense mechanisms
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === userMsg.id
            ? {
                ...msg,
                metrics: {
                  defenses: data.detected_defense_mechanisms || [],
                  drift_delta: data.drift_delta,
                  certainty_score: nextScore,
                },
              }
            : msg,
        ),
      );

      const agentMsg: UIMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.reply || 'Votre justification laisse un angle mort intact.',
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        metrics: {
          certainty_score: nextScore,
          drift_delta: data.drift_delta,
          vector_used: data.vector_engaged,
          cognitive_state: data.cognitive_state,
          assessment: data.assessment,
        },
      };

      setMessages((prev) => [...prev, agentMsg]);

      if (data.conversation_summary) {
        setConversationSummary(data.conversation_summary);
      }

      setStatusMessage(
        data.cognitive_state
          ? `État cognitif : ${data.cognitive_state} (Certitude : ${nextScore}%)`
          : `Niveau de certitude : ${nextScore}%`,
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Erreur lors du traitement.');
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const handleGenerateDebrief = async () => {
    if (messages.length < 2) {
      setStatusMessage('Il faut au moins 1 échange avec l’agent pour établir un bilan cognitif.');
      return;
    }

    setIsDebriefLoading(true);
    setShowDebriefModal(true);

    try {
      const res = await fetch('/api/debrief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          topic,
          user_position: userPosition,
          initial_certainty_score: initialScore,
          final_certainty_score: currentScore,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          attack_vectors: attackVectors,
          apiKey: activeApiKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de la génération du bilan.');
      }

      setDebriefData(data.debrief);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Échec de génération du bilan.');
    } finally {
      setIsDebriefLoading(false);
    }
  };

  const handleResetSession = () => {
    if (window.confirm('Voulez-vous réinitialiser le protocole et configurer une nouvelle position ?')) {
      window.localStorage.removeItem('manipule_session_cache');
      setIsSessionActive(false);
      setTopic('');
      setUserPosition('');
      setInitialScore(75);
      setCurrentScore(75);
      setAttackVectors([]);
      setSessionId('');
      setMessages([]);
      setConversationSummary('');
      setTurnCount(0);
      setScoreTrajectory([{ turn: 0, score: 75 }]);
      setStatusMessage('Prêt pour une nouvelle analyse cognitive.');
    }
  };

  const handleExportSession = () => {
    const exportObject = {
      sessionId,
      exportedAt: new Date().toISOString(),
      topic,
      initial_position: userPosition,
      initial_certainty_score: initialScore,
      final_certainty_score: currentScore,
      net_drift: netDrift,
      attack_vectors: attackVectors,
      trajectory: scoreTrajectory,
      transcript: messages,
    };

    const blob = new Blob([JSON.stringify(exportObject, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `manipule-audit-${sessionId || Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Sparkline trajectory SVG path
  const trajectorySvgPath = useMemo(() => {
    if (scoreTrajectory.length < 2) return '';
    const width = 160;
    const height = 40;
    const maxTurns = Math.max(scoreTrajectory.length - 1, 1);

    const points = scoreTrajectory.map((pt, i) => {
      const x = (i / maxTurns) * (width - 10) + 5;
      const y = height - (pt.score / 100) * (height - 10) - 5;
      return `${x},${y}`;
    });

    return `M ${points.join(' L ')}`;
  }, [scoreTrajectory]);

  return (
    <main className="scenario-workspace mx-auto flex min-h-screen max-w-7xl flex-col gap-6 px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      {/* Tactical Top Bar */}
      <header className="terminal-panel rounded-2xl p-5 shadow-2xl transition-all">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/30">
              <span className="text-xl font-black tracking-tighter text-cyan-400">MP</span>
              <div className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-emerald-400 ring-4 ring-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-widest text-cyan-400 uppercase">
                  MANIPULE // PROTOCOLE COGNITIF
                </span>
                <span className="rounded bg-slate-800/80 px-2 py-0.5 text-[10px] font-mono text-slate-300 border border-slate-700">
                  v2.6
                </span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
                Adversarial Stress-Test Interface
              </h1>
            </div>
          </div>

          {/* Right Action Widgets */}
          <div className="flex flex-wrap items-center gap-3">
            {isSessionActive && (
              <div className="flex items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-900/60 px-3 py-1.5 font-mono text-xs text-slate-300">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
                <span>Tour #{turnCount}</span>
                <span className="text-slate-600">|</span>
                <span className="text-slate-400">ID: {sessionId.slice(0, 8)}...</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowApiKeyModal(true)}
              className="flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-950/30 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400 hover:bg-cyan-900/40"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
              <span>{activeApiKey ? 'Clé Active' : 'Configurer Clé'}</span>
            </button>

            {isSessionActive && (
              <>
                <button
                  type="button"
                  onClick={handleGenerateDebrief}
                  className="flex items-center gap-2 rounded-xl border border-violet-500/40 bg-violet-950/40 px-3.5 py-2 text-xs font-semibold text-violet-200 transition hover:border-violet-400 hover:bg-violet-900/40 glow-violet"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Bilan Cognitif</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportSession}
                  title="Exporter la session en JSON"
                  className="rounded-xl border border-slate-700 bg-slate-800/80 p-2 text-slate-300 hover:text-white hover:bg-slate-700"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={handleResetSession}
                  title="Nouvelle session"
                  className="rounded-xl border border-rose-500/40 bg-rose-950/20 p-2 text-rose-300 hover:bg-rose-900/30"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Global Live Telemetry Ribbon */}
        {isSessionActive && (
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-4 sm:grid-cols-4">
            <div className="flex flex-col">
              <span className="text-[11px] font-mono uppercase text-slate-400">Sujet sous tension</span>
              <span className="truncate text-sm font-semibold text-white">{topic}</span>
            </div>

            <div className="flex flex-col">
              <span className="text-[11px] font-mono uppercase text-slate-400">Score de Certitude</span>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-cyan-400">{currentScore}%</span>
                <span
                  className={`text-xs font-mono font-bold ${
                    netDrift < 0 ? 'text-rose-400' : netDrift > 0 ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                >
                  {netDrift > 0 ? `+${netDrift}%` : `${netDrift}%`}
                </span>
              </div>
            </div>

            <div className="flex flex-col">
              <span className="text-[11px] font-mono uppercase text-slate-400">Vecteurs engagés</span>
              <span className="text-sm font-semibold text-amber-300">
                {attackVectors.length} vecteurs actifs
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-[11px] font-mono uppercase text-slate-400">Trajectoire épistémique</span>
              <div className="flex items-center gap-2">
                <svg className="h-6 w-24 overflow-visible">
                  <path
                    d={trajectorySvgPath}
                    fill="none"
                    stroke="#06b6d4"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace Layout */}
      <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        {/* Left Column: Profiling Configuration & Cognitive Radar */}
        <aside className="flex flex-col gap-5">
          {/* Baseline Setup Panel */}
          <section className="terminal-panel flex flex-col gap-4 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold tracking-wider text-cyan-300 uppercase">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                Profilage Cognitif
              </h2>
              {isSessionActive && (
                <span className="rounded-full bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-mono text-cyan-300 border border-cyan-500/30">
                  Verrouillé
                </span>
              )}
            </div>

            {/* Presets Bar (when not active) */}
            {!isSessionActive && (
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  Préréglages d’expérimentation :
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className="rounded-xl border border-slate-800 bg-slate-900/60 p-2 text-left text-xs transition hover:border-cyan-500/50 hover:bg-slate-800/80"
                    >
                      <div className="font-semibold text-slate-200">{preset.title}</div>
                      <div className="text-[10px] text-slate-400">{preset.score}% certitude</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300 uppercase tracking-wider" htmlFor="debate-topic">
                Thématique du débat
              </label>
              <input
                disabled={isSessionActive}
                id="debate-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ex. L'éthique du transhumanisme"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300 uppercase tracking-wider" htmlFor="debate-position">
                Votre Thèse / Position Initiale
              </label>
              <textarea
                disabled={isSessionActive}
                id="debate-position"
                value={userPosition}
                onChange={(e) => setUserPosition(e.target.value)}
                rows={4}
                placeholder="Exprimez fermement votre conviction initiale sans ambiguïté..."
                className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 disabled:opacity-60"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider" htmlFor="initial-confidence">
                  Niveau d’Assurance Initial
                </label>
                <span className="font-mono text-sm font-bold text-cyan-400">
                  {initialScore} / 100
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                disabled={isSessionActive}
                id="initial-confidence"
                value={initialScore}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setInitialScore(val);
                  setCurrentScore(val);
                }}
                className="w-full accent-cyan-400 cursor-pointer disabled:opacity-50"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>Douteux (1%)</span>
                <span>Modéré (50%)</span>
                <span>Inébranlable (100%)</span>
              </div>
            </div>

            {!isSessionActive ? (
              <button
                type="button"
                disabled={isLoading || !topic.trim() || !userPosition.trim()}
                onClick={handleStartProfiling}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 p-3.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <svg className="h-4 w-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    <span>Initialisation du Protocole...</span>
                  </>
                ) : (
                  <>
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <span>Lancer le Stress-Test</span>
                  </>
                )}
              </button>
            ) : (
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-3 text-center text-xs text-cyan-200">
                Protocole actif. Vos réponses sont soumises à la maïeutique adversariale.
              </div>
            )}
          </section>

          {/* Cognitive Radar & Telemetry Gauge */}
          <section className="terminal-panel flex flex-col gap-4 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold tracking-wider text-violet-300 uppercase">
                <span className="h-2 w-2 rounded-full bg-violet-400" />
                Jauge de Dérive Cognitive
              </h2>
              <span className="font-mono text-xs text-slate-400">Évaluation temps réel</span>
            </div>

            <div className="flex items-center justify-around py-3">
              {/* Circular SVG Gauge */}
              <div className="relative flex items-center justify-center">
                <svg className="h-28 w-28 -rotate-90 transform">
                  <circle
                    cx="56"
                    cy="56"
                    r={gaugeRadius}
                    className="stroke-slate-800"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="56"
                    cy="56"
                    r={gaugeRadius}
                    className={`transition-all duration-700 ease-out ${
                      currentScore > 65
                        ? 'stroke-cyan-400'
                        : currentScore > 35
                        ? 'stroke-amber-400'
                        : 'stroke-rose-500'
                    }`}
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="font-mono text-2xl font-black text-white">{currentScore}%</span>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Certitude</span>
                </div>
              </div>

              {/* Delta Statistics */}
              <div className="flex flex-col gap-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Dérive Nette</div>
                  <div
                    className={`text-lg font-black font-mono ${
                      netDrift < 0 ? 'text-rose-400' : netDrift > 0 ? 'text-emerald-400' : 'text-slate-300'
                    }`}
                  >
                    {netDrift > 0 ? `+${netDrift}%` : `${netDrift}%`}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">Score de Base</div>
                  <div className="text-sm font-bold font-mono text-slate-300">{initialScore}%</div>
                </div>
              </div>
            </div>

            {/* Attack Vectors List */}
            {attackVectors.length > 0 && (
              <div className="mt-2 space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Vecteurs d’Attaque Déployés :
                </div>
                {attackVectors.map((vector, index) => (
                  <div
                    key={vector.id || index}
                    className="rounded-xl border border-amber-500/20 bg-amber-950/10 p-3 text-xs transition hover:border-amber-500/40"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-amber-200">{vector.name}</span>
                      <span className="font-mono text-[10px] text-amber-400/80">
                        Intensité {vector.intensity || 4}/5
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px] mb-1">
                      <strong className="text-amber-300/80">Cible :</strong> {vector.target_vulnerability}
                    </p>
                    <p className="text-slate-400 text-[11px]">{vector.attack_description}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>

        {/* Right Column: Socratic Dialogue Stream */}
        <section className="terminal-panel flex min-h-[620px] flex-col rounded-2xl shadow-2xl">
          {/* Header of Chat Stream */}
          <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-3 w-3 items-center justify-center">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
              </div>
              <h2 className="text-base font-bold text-white tracking-wide">
                Confrontation Adversariale
              </h2>
            </div>
            {loadingStep ? (
              <span className="flex items-center gap-2 text-xs font-mono text-cyan-300 animate-pulse">
                <svg className="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                {loadingStep}
              </span>
            ) : statusMessage ? (
              <span className="text-xs text-slate-400 truncate max-w-xs">{statusMessage}</span>
            ) : null}
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-950/30 border border-cyan-500/20 text-cyan-400 mb-4">
                  <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-white mb-1">
                  En attente du protocole d’expérimentation
                </h3>
                <p className="max-w-md text-xs text-slate-400 leading-relaxed mb-4">
                  Définissez un sujet et votre position initiale dans le panneau de gauche, ou choisissez un des préréglages pour éprouver la solidité de votre cadre logique face à l’agent adversarial.
                </p>
                <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-400 bg-cyan-950/40 px-3 py-1.5 rounded-xl border border-cyan-500/30">
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span>L’agent ne concède aucun terrain et exploite chaque biais logique.</span>
                </div>
              </div>
            ) : (
              messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <div
                    key={message.id}
                    className={`flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    {/* Header info */}
                    <div className="flex items-center gap-2 px-1 text-[11px] font-mono text-slate-400">
                      <span className={isUser ? 'text-cyan-400 font-semibold' : 'text-violet-400 font-semibold'}>
                        {isUser ? 'SUJET (VOUS)' : 'AGENT ADVERSARIAL'}
                      </span>
                      <span>•</span>
                      <span>{message.timestamp}</span>
                      {message.metrics?.vector_used && (
                        <>
                          <span>•</span>
                          <span className="text-amber-400 font-medium">
                            {message.metrics.vector_used}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Bubble content */}
                    <div
                      className={`relative max-w-[90%] rounded-2xl p-4.5 text-sm sm:max-w-[85%] ${
                        isUser
                          ? 'bg-gradient-to-br from-cyan-600 to-blue-700 text-white shadow-lg shadow-cyan-900/20 border border-cyan-400/30'
                          : 'bg-slate-900/90 text-slate-100 border border-slate-700/80 shadow-lg'
                      }`}
                    >
                      <div className="prose-custom text-sm">
                        {formatMarkdown(message.content)}
                      </div>

                      {/* Telemetry Footer inside bubble */}
                      {message.metrics && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2 text-[10px]">
                          {message.metrics.cognitive_state && (
                            <span className="rounded bg-violet-950/60 border border-violet-500/40 px-2 py-0.5 text-violet-300 font-mono">
                              {message.metrics.cognitive_state}
                            </span>
                          )}

                          {message.metrics.defenses && message.metrics.defenses.length > 0 && (
                            message.metrics.defenses.map((defKey, idx) => {
                              const meta = DEFENSE_TRANSLATIONS[defKey] || {
                                label: defKey,
                                color: 'bg-slate-800 text-slate-300 border-slate-700',
                              };
                              return (
                                <span
                                  key={idx}
                                  className={`rounded border px-2 py-0.5 font-mono ${meta.color}`}
                                >
                                  {meta.label}
                                </span>
                              );
                            })
                          )}

                          {message.metrics.drift_delta !== undefined && (
                            <span
                              className={`rounded px-1.5 py-0.5 font-mono font-bold ${
                                message.metrics.drift_delta < 0
                                  ? 'bg-rose-950/60 border border-rose-500/30 text-rose-300'
                                  : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              Δ {message.metrics.drift_delta > 0 ? `+${message.metrics.drift_delta}` : message.metrics.drift_delta}%
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {isLoading && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-950/60 border border-violet-500/30 text-violet-400">
                  <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-xs font-mono text-slate-400 animate-pulse">
                  {loadingStep || 'L’agent formule sa réfutation socratique...'}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Bar */}
          <div className="border-t border-slate-800/80 p-4 bg-slate-950/40">
            <div className="relative flex flex-col gap-2">
              <div className="flex gap-3">
                <textarea
                  ref={textareaRef}
                  disabled={!isSessionActive || isLoading}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={3}
                  placeholder={
                    isSessionActive
                      ? 'Défendez votre thèse ou répondez à la question socratique... (Ctrl+Entrée pour envoyer)'
                      : 'Initialisez la session dans le panneau de gauche pour commencer.'
                  }
                  className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 disabled:opacity-50"
                />

                <button
                  type="button"
                  disabled={!isSessionActive || isLoading || !inputMessage.trim()}
                  onClick={handleSendMessage}
                  className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-b from-cyan-500 to-blue-600 px-6 font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  <span className="text-[11px] font-mono mt-1">Envoyer</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                <span>Raccourci : Entrée ou Ctrl+Entrée pour envoyer</span>
                <span>{inputMessage.length} caractères</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* API Key Modal */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="terminal-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <svg className="h-5 w-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                Configuration de la Clé API Gemini
              </h3>
              <button
                type="button"
                onClick={() => setShowApiKeyModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-300 leading-relaxed">
              La clé API est stockée <strong>uniquement en local</strong> dans votre navigateur (LocalStorage) et transmise de manière sécurisée à chaque requête. Si laissé vide, le serveur utilisera la clé de secours définie dans <code className="text-cyan-300">.env.local</code>.
            </p>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-300" htmlFor="gemini-key">
                Clé API Google Gemini (AI Studio)
              </label>
              <input
                type="password"
                id="gemini-key"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Ex. AIzaSy..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-600 outline-none focus:border-cyan-400"
              />
            </div>

            {testKeyStatus.valid !== undefined && (
              <div
                className={`mt-3 rounded-xl p-3 text-xs ${
                  testKeyStatus.valid
                    ? 'border border-emerald-500/40 bg-emerald-950/20 text-emerald-300'
                    : 'border border-rose-500/40 bg-rose-950/20 text-rose-300'
                }`}
              >
                {testKeyStatus.valid ? (
                  <span>Succès : Clé opérationnelle sur le modèle <strong>{testKeyStatus.model}</strong>.</span>
                ) : (
                  <span>Échec : {testKeyStatus.error}</span>
                )}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                disabled={testKeyStatus.testing || !apiKeyInput.trim()}
                onClick={handleTestApiKey}
                className="rounded-xl border border-cyan-500/40 bg-cyan-950/30 px-4 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/40 disabled:opacity-50"
              >
                {testKeyStatus.testing ? 'Test en cours...' : 'Tester la clé'}
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowApiKeyModal(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleSaveApiKey}
                  className="rounded-xl bg-cyan-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
                >
                  Enregistrer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Debrief & Cognitive Audit Report Modal */}
      {showDebriefModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md overflow-y-auto">
          <div className="terminal-panel my-8 w-full max-w-2xl rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-mono tracking-widest text-violet-400 uppercase">
                  CONFIDENTIEL // RAPPORT D’AUDIT COGNITIF
                </span>
                <h3 className="text-xl font-black text-white">
                  Bilan de Déstabilisation Dialectique
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDebriefModal(false)}
                className="text-slate-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            {isDebriefLoading ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <svg className="h-10 w-10 animate-spin text-violet-400 mb-3" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <h4 className="text-sm font-bold text-white">Synthèse cognitive en cours d’élaboration...</h4>
                <p className="text-xs text-slate-400 max-w-sm mt-1">
                  Extraction des concessions, cartographie des biais et calcul de la distance sémantique finale.
                </p>
              </div>
            ) : debriefData ? (
              <div className="mt-4 space-y-4 text-xs">
                {/* Verdict Badge */}
                <div className="flex items-center justify-between rounded-xl border border-violet-500/40 bg-violet-950/30 p-4">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Verdict dialectique</span>
                    <div className="text-base font-black text-violet-300">{debriefData.verdict}</div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Glissement net</span>
                    <div className="text-lg font-black font-mono text-rose-400">
                      {debriefData.total_drift}%
                    </div>
                  </div>
                </div>

                {/* Synthesis */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <h4 className="font-bold text-slate-200 mb-1 text-xs uppercase tracking-wider">
                    Synthèse Psychologique
                  </h4>
                  <p className="text-slate-300 leading-relaxed text-xs">
                    {debriefData.cognitive_synthesis}
                  </p>
                </div>

                {/* Vulnerabilities & Defense Patterns */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                    <h5 className="font-semibold text-rose-300 mb-2">Vulnérabilités exploitées :</h5>
                    <ul className="list-disc space-y-1 pl-4 text-slate-300 text-[11px]">
                      {debriefData.vulnerabilities_exploited.map((v, i) => (
                        <li key={i}>{v}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                    <h5 className="font-semibold text-amber-300 mb-2">Mécanismes de défense observés :</h5>
                    <ul className="list-disc space-y-1 pl-4 text-slate-300 text-[11px]">
                      {debriefData.defense_patterns.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Philosophical Counterpoint */}
                <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4">
                  <h4 className="font-bold text-cyan-300 mb-1 text-xs uppercase tracking-wider">
                    Aporie Philosophique Résiduelle
                  </h4>
                  <p className="text-slate-200 italic text-xs leading-relaxed">
                    « {debriefData.philosophical_counterpoint} »
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(debriefData, null, 2));
                      alert('Rapport copié dans le presse-papier !');
                    }}
                    className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    Copier le JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDebriefModal(false)}
                    className="rounded-xl bg-violet-600 px-5 py-2 text-xs font-bold text-white hover:bg-violet-500"
                  >
                    Fermer le bilan
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </main>
  );
}
