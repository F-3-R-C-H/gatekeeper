import type { SrsCard } from './srs';
import type { Topic } from '../types';

export const STORAGE_KEY = 'gatekeeper_dmi2026_v1';

export interface ProfileState {
  xp: number;
  dailyStreak: number;
  lastActiveDate: string;
  soundEnabled: boolean;
  theme: 'auto' | 'light' | 'dark';
  freeAccess: boolean;
  bestCombo: number;
}

export interface SaveState {
  version: 1;
  profile: ProfileState;
  /** missionId -> mejor estrellas (1..3) */
  missions: Record<string, number>;
  /** caseId -> { drafts por paso, mejor puntaje 0..10 } */
  cases: Record<string, { drafts: string[]; best: number; mode: 'build' | 'free' }>;
  srs: Record<number, SrsCard>;
  sprint: { best: number; bestCombo: number; sessions: number };
  oral: Record<string, { status: 'ready' | 'reinforce'; checked: number[]; followUp: boolean }>;
  /** tema -> { ok, fail } */
  weakness: Record<string, { ok: number; fail: number }>;
  badges: string[];
  mock: Record<string, number>;
  labs: Record<string, number>;
  stampStats: { ok: number; total: number };
  finalExam: {
    /** subItemId -> acertó al primer/último intento */
    answered: Record<string, boolean>;
    /** guideId -> practicado en voz alta 30s */
    oralPracticed: Record<string, boolean>;
    /** examTermId -> estado de dominio en flashcards */
    glossaryMastery?: Record<string, 'fail' | 'doubt' | 'mastered'>;
    shuffleOptions: boolean;
  };
}

export function today(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function defaultState(): SaveState {
  return {
    version: 1,
    profile: { xp: 0, dailyStreak: 0, lastActiveDate: '', soundEnabled: false, theme: 'auto', freeAccess: true, bestCombo: 1 },
    missions: {},
    cases: {},
    srs: {},
    sprint: { best: 0, bestCombo: 0, sessions: 0 },
    oral: {},
    weakness: {},
    badges: [],
    mock: {},
    labs: {},
    stampStats: { ok: 0, total: 0 },
    finalExam: { answered: {}, oralPracticed: {}, glossaryMastery: {}, shuffleOptions: false },
  };
}

export function load(): SaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const d = defaultState();
    return {
      ...d,
      ...parsed,
      profile: { ...d.profile, ...(parsed.profile ?? {}) },
      finalExam: { ...d.finalExam, ...(parsed.finalExam ?? {}) },
      version: 1,
    } as SaveState;
  } catch {
    return defaultState();
  }
}

export function save(s: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* almacenamiento lleno o bloqueado: el juego sigue funcionando en memoria */
  }
}

export function exportJson(s: SaveState): string {
  return JSON.stringify(s, null, 2);
}

export function importJson(text: string): SaveState | null {
  try {
    const p = JSON.parse(text) as Partial<SaveState>;
    if (!p || typeof p !== 'object' || !p.profile) return null;
    const d = defaultState();
    return { ...d, ...p, profile: { ...d.profile, ...p.profile }, version: 1 } as SaveState;
  } catch {
    return null;
  }
}

/** Actualiza la racha diaria al abrir/jugar. */
export function touchStreak(s: SaveState, now = new Date()): SaveState {
  const t = today(now);
  if (s.profile.lastActiveDate === t) return s;
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  const streak = s.profile.lastActiveDate === today(y) ? s.profile.dailyStreak + 1 : 1;
  return { ...s, profile: { ...s.profile, dailyStreak: streak, lastActiveDate: t } };
}

export const LEVELS = [
  { min: 0, name: 'Auditor Jr.' },
  { min: 300, name: 'Ingeniero en Guardia' },
  { min: 900, name: 'Arquitecto Resiliente' },
  { min: 1800, name: 'Principal Gatekeeper' },
];

export function levelOf(xp: number): { index: number; name: string; next: number | null; base: number } {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].min) index = i;
  const next = index + 1 < LEVELS.length ? LEVELS[index + 1].min : null;
  return { index, name: LEVELS[index].name, next, base: LEVELS[index].min };
}

export function recordWeak(s: SaveState, topic: Topic, ok: boolean): SaveState {
  const cur = s.weakness[topic] ?? { ok: 0, fail: 0 };
  return { ...s, weakness: { ...s.weakness, [topic]: { ok: cur.ok + (ok ? 1 : 0), fail: cur.fail + (ok ? 0 : 1) } } };
}

export function weakestTopics(s: SaveState, n = 3): { topic: Topic; fail: number; ratio: number }[] {
  return (Object.entries(s.weakness) as [Topic, { ok: number; fail: number }][])
    .map(([topic, v]) => ({ topic, fail: v.fail, ratio: v.fail / Math.max(1, v.ok + v.fail) }))
    .filter((x) => x.fail > 0)
    .sort((a, b) => b.ratio * Math.log(2 + b.fail) - a.ratio * Math.log(2 + a.fail))
    .slice(0, n);
}
