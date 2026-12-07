import type { Term } from '../types';
import { shuffle } from './grader';

export type Grade = 'fail' | 'doubt' | 'mastered';

export interface SrsCard {
  box: number; // 0..4
  nextReviewAt: number; // epoch ms
  streak: number;
  lapses: number;
  seen: number;
}

export const DAY = 24 * 60 * 60 * 1000;
/** Intervalos por caja (Leitner): 0 = ahora, 1 = 1d, 2 = 3d, 3 = 7d, 4 = 16d. */
export const BOX_INTERVAL = [0, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY];

export function newCard(): SrsCard {
  return { box: 0, nextReviewAt: 0, streak: 0, lapses: 0, seen: 0 };
}

export function review(card: SrsCard | undefined, grade: Grade, now: number): SrsCard {
  const c = card ?? newCard();
  let box = c.box;
  let streak = c.streak;
  let lapses = c.lapses;
  if (grade === 'fail') {
    box = 0;
    streak = 0;
    lapses += 1;
  } else if (grade === 'doubt') {
    box = Math.max(1, box);
    streak = 0;
  } else {
    box = Math.min(4, box + 1);
    streak += 1;
  }
  const interval = grade === 'fail' ? 2 * 60 * 1000 : grade === 'doubt' ? 10 * 60 * 1000 + BOX_INTERVAL[box] * 0.2 : BOX_INTERVAL[box];
  return { box, streak, lapses, seen: c.seen + 1, nextReviewAt: now + interval };
}

export type SrsStatus = 'new' | 'weak' | 'due' | 'learning' | 'mastered';

export function statusOf(card: SrsCard | undefined, now: number): SrsStatus {
  if (!card || card.seen === 0) return 'new';
  if (card.lapses > 0 && card.box <= 1) return 'weak';
  if (card.nextReviewAt <= now) return 'due';
  if (card.box >= 3) return 'mastered';
  return 'learning';
}

/** Prioriza fallos recientes, luego vencidas, luego nuevas. */
export function buildQueue(terms: Term[], cards: Record<number, SrsCard>, now: number, limit = 20): Term[] {
  const score = (t: Term): number => {
    const st = statusOf(cards[t.id], now);
    const c = cards[t.id];
    switch (st) {
      case 'weak':
        return 100 + (c?.lapses ?? 0);
      case 'due':
        return 80 - (c?.box ?? 0);
      case 'new':
        return 50;
      case 'learning':
        return 10;
      default:
        return 0;
    }
  };
  const jitter = new Map(terms.map((t) => [t.id, Math.random() * 5]));
  return terms
    .filter((t) => score(t) > 0)
    .sort((a, b) => score(b) + (jitter.get(b.id) ?? 0) - (score(a) + (jitter.get(a.id) ?? 0)))
    .slice(0, limit);
}

export interface SprintPair {
  termId: number;
  label: string;
  def: string;
}

/** La definición completa: el emparejamiento nunca muestra texto recortado. */
export function shortDef(def: string): string {
  return def;
}

export function buildSprintRound(terms: Term[], weakIds: number[], size = 4): SprintPair[] {
  const weak = shuffle(terms.filter((t) => weakIds.includes(t.id)));
  const rest = shuffle(terms.filter((t) => !weakIds.includes(t.id)));
  return [...weak, ...rest].slice(0, size).map((t) => ({ termId: t.id, label: t.term, def: shortDef(t.def) }));
}
