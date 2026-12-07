export type GateId = 'G1' | 'G2' | 'G3' | 'G4';
export type TermCat = 'dmi' | 'ai' | 'aws';
export type Topic =
  | 'ci-sha'
  | 'arch'
  | 'privacy'
  | 'contracts'
  | 'session'
  | 'offline'
  | 'resilience'
  | 'ai-engines'
  | 'injection'
  | 'aws-iam'
  | 'aws-net'
  | 'aws-compute'
  | 'aws-data'
  | 'aws-ops'
  | 'pwa';

export const TOPIC_LABEL: Record<Topic, string> = {
  'ci-sha': 'CI, SHA y checks',
  arch: 'Arquitectura 4 capas',
  privacy: 'Privacidad y sinks',
  contracts: 'Contratos cloud',
  session: 'Sesión, 401/403',
  offline: 'Offline y 409',
  resilience: 'Backoff e idempotencia',
  'ai-engines': 'Motores AI-SupEng',
  injection: 'Prompt Injection',
  'aws-iam': 'AWS IAM y seguridad',
  'aws-net': 'AWS Redes (VPC)',
  'aws-compute': 'AWS Cómputo y almacenamiento',
  'aws-data': 'AWS Bases de datos',
  'aws-ops': 'AWS Escalado y monitoreo',
  pwa: 'PWA y pruebas',
};

export interface Term {
  id: number;
  cat: TermCat;
  term: string;
  def: string;
}

export interface Quiz {
  id: string;
  topic: Topic;
  source: string;
  q: string;
  options: string[];
  answer: number;
  why: string;
  gate?: GateId;
}

export interface Concept {
  label: string;
  /** Cualquiera de estas variantes (normalizadas) cubre el criterio. */
  any: string[];
}

export interface Step {
  /** Respuesta modelo (también es el bloque correcto del constructor). */
  model: string;
  /** Tres distractores trampa basados en errores reales. */
  traps: string[];
  concepts: Concept[];
}

export interface Pattern {
  /** Texto normalizado que delata un parche prohibido. */
  match: string;
  why: string;
}

export interface FourStepCase {
  id: string;
  kind: 'R' | 'E';
  title: string;
  where: string;
  topic: Topic;
  gate: GateId;
  scenario: string;
  evidence: string;
  steps: [Step, Step, Step, Step];
  patterns: Pattern[];
}

export interface Audit {
  id: string;
  title: string;
  topic: Topic;
  gate: GateId;
  context: string;
  evidence: string;
  verdict: 'approve' | 'reject';
  why: string;
  /** Línea sospechosa (índice base 0) en evidence cuando es RECHAZAR. */
  badLine?: number;
}

export interface MissionItem {
  kind: 'quiz' | 'audit' | 'case';
  ref: string;
}

export interface Mission {
  id: string;
  title: string;
  brief: string[];
  items: MissionItem[];
  boss?: boolean;
}

export interface World {
  id: string;
  name: string;
  subtitle: string;
  missions: Mission[];
}

export interface OralCard {
  id: string;
  tag: string;
  q: string;
  points: string[];
  tip: string;
  hints: [string, string];
  followUp: string;
  followUpPoints: string[];
}

export interface RuleCard {
  id: string;
  title: string;
  lines: string[];
}
