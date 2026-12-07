import type { Concept, FourStepCase, Pattern, Step } from '../types';

/** Minúsculas, sin acentos, sin puntuación redundante. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[`'"“”«»*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ConceptResult {
  concept: Concept;
  hit: boolean;
}

export interface StepGrade {
  results: ConceptResult[];
  covered: number;
  total: number;
  /** 0..1 */
  ratio: number;
  patterns: Pattern[];
}

export function gradeStep(text: string, step: Step, patterns: Pattern[] = []): StepGrade {
  const n = normalize(text);
  const results = step.concepts.map((concept) => ({
    concept,
    hit: concept.any.some((k) => n.includes(normalize(k))),
  }));
  const covered = results.filter((r) => r.hit).length;
  const hitPatterns = patterns.filter((p) => n.includes(normalize(p.match)));
  return {
    results,
    covered,
    total: results.length,
    ratio: results.length ? covered / results.length : 0,
    patterns: hitPatterns,
  };
}

export interface CaseGrade {
  steps: StepGrade[];
  /** 0..10 */
  score: number;
  patterns: Pattern[];
}

export function gradeCase(texts: string[], c: FourStepCase): CaseGrade {
  const steps = c.steps.map((s, i) => gradeStep(texts[i] ?? '', s, c.patterns));
  const patterns = Array.from(new Map(steps.flatMap((s) => s.patterns).map((p) => [p.match, p])).values());
  const base = steps.reduce((a, s) => a + s.ratio, 0) / steps.length;
  const penalty = Math.min(0.4, patterns.length * 0.2);
  const score = Math.max(0, Math.round((base - penalty) * 100) / 10);
  return { steps, score, patterns };
}

export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
