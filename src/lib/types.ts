export type AttackVector = {
  id: string;
  name: string;
  target_vulnerability: string;
  attack_description: string;
  intensity?: number;
};

export type DefenseMechanism =
  | 'concession'
  | 'deflection'
  | 'rationalization'
  | 'ad_hominem'
  | 'appeal_to_authority'
  | 'false_equivalence'
  | 'dogmatism'
  | 'reframing';

export type TurnMetric = {
  turn_number: number;
  certainty_score: number;
  drift_delta: number;
  detected_defense_mechanisms: string[];
  cognitive_state: string;
  vector_engaged?: string;
  assessment?: string;
  timestamp: string;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
  metrics?: {
    certainty_score?: number;
    drift_delta?: number;
    defenses?: string[];
    vector_used?: string;
    cognitive_state?: string;
  };
};

export type SessionData = {
  sessionId?: string;
  topic: string;
  user_position: string;
  initial_certainty_score: number;
  current_certainty_score: number;
  attack_vectors: AttackVector[];
  history_metrics: TurnMetric[];
  status: 'idle' | 'active' | 'completed';
  createdAt?: string;
};

export type CognitiveDebrief = {
  initial_position: string;
  final_certainty: number;
  total_drift: number;
  vulnerabilities_exploited: string[];
  defense_patterns: string[];
  cognitive_synthesis: string;
  verdict: 'Rupture cognitive confirmée' | 'Ébranlement partiel' | 'Résistance dogmatique' | 'Statu quo critique';
  philosophical_counterpoint: string;
};
