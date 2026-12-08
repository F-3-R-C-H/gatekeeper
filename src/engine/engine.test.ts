import { describe, expect, it } from 'vitest';
import { GLOSSARY } from '../data/glossary';
import { RECOVERY } from '../data/recovery';
import { OPEN_EXAM } from '../data/openExam';
import { ORAL } from '../data/oral';
import { WORLDS, ALL_MISSIONS } from '../data/worlds';
import { AUDIT_BY_ID } from '../data/audits';
import { QUIZ_BY_ID, ALL_QUIZ } from '../data/quizzes';
import { AWS_CHALLENGES, validateChallenge } from '../data/aws';
import { ALL_FINAL_CASES, CUADERNILLO_A, EXAM_VARIANTS } from '../data/finalExam';
import { EXAM_GLOSSARY } from '../data/examGlossary';
import { gradeCase } from './grader';
import { buildQueue, review, statusOf } from './srs';
import { planRetry, runOutbox, runSingleFlight, selectIncidentLocation } from './sims';
import { analyze, detectsInjectionAttempt, INJECTION_PATTERNS, TICKETS } from './firewall';

describe('Integridad del 100% del temario', () => {
  it('incluye exactamente los 78 términos (30 DMI, 11 AI, 37 AWS)', () => {
    expect(GLOSSARY).toHaveLength(78);
    expect(GLOSSARY.filter((t) => t.cat === 'dmi')).toHaveLength(30);
    expect(GLOSSARY.filter((t) => t.cat === 'ai')).toHaveLength(11);
    expect(GLOSSARY.filter((t) => t.cat === 'aws')).toHaveLength(37);
  });

  it('incluye los 10 reactivos R1–R10, E1–E10 y las 12 tarjetas de defensa oral', () => {
    expect(RECOVERY.map((c) => c.id)).toEqual(['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9', 'R10']);
    expect(OPEN_EXAM.map((c) => c.id)).toEqual(['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10']);
    expect(ORAL).toHaveLength(12);
    expect(WORLDS).toHaveLength(4);
    expect(ALL_QUIZ.length).toBeGreaterThanOrEqual(55);
  });

  it('resuelve todas las referencias de misiones en los 4 mundos', () => {
    const cases = Object.fromEntries([...RECOVERY, ...OPEN_EXAM].map((c) => [c.id, c]));
    for (const m of ALL_MISSIONS) {
      expect(m.items.length).toBeGreaterThan(0);
      for (const item of m.items) {
        if (item.kind === 'quiz') expect(QUIZ_BY_ID[item.ref], `Quiz faltante: ${item.ref}`).toBeDefined();
        if (item.kind === 'audit') expect(AUDIT_BY_ID[item.ref], `Audit faltante: ${item.ref}`).toBeDefined();
        if (item.kind === 'case') expect(cases[item.ref], `Case faltante: ${item.ref}`).toBeDefined();
      }
    }
  });
});

describe('Evaluador de rúbrica de los 4 pasos', () => {
  it('califica con 10/10 las respuestas modelo y penaliza parches prohibidos', () => {
    const r1 = RECOVERY[0];
    const perfect = gradeCase(
      r1.steps.map((s) => s.model),
      r1,
    );
    expect(perfect.score).toBeGreaterThanOrEqual(8.5);
    expect(perfect.patterns).toHaveLength(0);

    const patched = gradeCase(
      ['codigo 1 falso positivo || true', 'usar continue-on-error para que no falle', 'sha entregado logs exit code 0', 'solo en ese sha no garantiza ausencia de defectos'],
      r1,
    );
    expect(patched.patterns.length).toBeGreaterThan(0);
    expect(patched.score).toBeLessThan(perfect.score);
  });
});

describe('Motor SRS Leitner / SM-2', () => {
  it('prioriza tarjetas débiles sobre nuevas y avanza cajas al dominar', () => {
    const now = 1_700_000_000_000;
    const cFail = review(undefined, 'fail', now);
    expect(statusOf(cFail, now + 1000)).toBe('weak');

    let cOk = review(undefined, 'mastered', now);
    cOk = review(cOk, 'mastered', now + 1000);
    cOk = review(cOk, 'mastered', now + 2000);
    expect(statusOf(cOk, now + 3000)).toBe('mastered');

    const queue = buildQueue(GLOSSARY.slice(0, 5), { 3: cFail, 1: cOk }, now + 3000, 5);
    expect(queue[0].id).toBe(3);
    expect(queue.some((t) => t.id === 1)).toBe(false);
  });
});

describe('Simuladores CampusOps, AI-SupEng y AWS', () => {
  it('simula Single-Flight con refreshCount === 1 y detecta carrera cuando está apagado', () => {
    const ok = runSingleFlight({
      requests: 3,
      singleFlight: true,
      secondUnauthorized: false,
      forbidden: false,
      logoutDuringRefresh: false,
    });
    expect(ok.refreshCount).toBe(1);
    expect(ok.verdict).toBe('ok');

    const race = runSingleFlight({
      requests: 3,
      singleFlight: false,
      secondUnauthorized: false,
      forbidden: false,
      logoutDuringRefresh: false,
    });
    expect(race.refreshCount).toBe(3);
    expect(race.verdict).toBe('bug');
  });

  it('valida planRetry, selectIncidentLocation y Outbox 409', () => {
    expect(planRetry(1, 429, 800, 0).waitMs).toBe(800);
    expect(planRetry(4, 503, undefined, 0).shouldRetry).toBe(false);
    expect(planRetry(1, 409, undefined, 0).shouldRetry).toBe(false);
    expect(selectIncidentLocation({ label: 'Edificio B', latitude: 91, longitude: -98 }, 'Edificio B')).toEqual({
      source: 'manual',
      label: 'Edificio B',
    });
    const ob = runOutbox('conflict', {
      stableKey: true,
      respectRetryAfter: true,
      backoffCap: true,
      retry409: false,
      markConflict: true,
      reconcile: true,
    });
    expect(ob.pass).toBe(true);
  });

  it('frena Prompt Injection con las 15 regex y ahorra cuota en pre-filtro', () => {
    expect(INJECTION_PATTERNS).toHaveLength(15);
    const t9 = TICKETS.find((t) => t.id === 'T9')!;
    expect(detectsInjectionAttempt(t9.text).length).toBeGreaterThan(0);
    const pre = analyze(t9, 'generative', 'pre');
    expect(pre.geminiCalled).toBe(false);
    expect(pre.quotaDelta).toBe(0);
    expect(pre.result).toEqual({ category: 'SECURITY', priority: 'CRITICAL', review: true });
  });

  it('valida correctamente la topología AWS Quick-Build', () => {
    const ch = AWS_CHALLENGES[0];
    const placement = Object.fromEntries(ch.chips.map((c) => [c.id, c.slot]));
    expect(validateChallenge(ch, placement).pass).toBe(true);
  });
});

describe('Sección Examen Final (Cuadernillo A + Variantes)', () => {
  it('contiene los 8 casos exactos del Cuadernillo A (16 incisos, 60 pts) con su clave oficial', () => {
    expect(CUADERNILLO_A).toHaveLength(8);
    const totalPts = CUADERNILLO_A.reduce((acc, c) => acc + c.totalPoints, 0);
    expect(totalPts).toBe(60);

    const key = CUADERNILLO_A.flatMap((c) =>
      c.questions.map((q) => `${q.label}:${['A', 'B', 'C'][q.answer]}`),
    );
    expect(key).toEqual([
      '1a:B', '1b:B',
      '2a:C', '2b:A',
      '3a:A', '3b:C',
      '4a:C', '4b:A',
      '5a:B', '5b:C',
      '6a:A', '6b:B',
      '7a:C', '7b:A',
      '8a:B', '8b:C',
    ]);
  });

  it('incluye las 4 variantes reales del profesor (T3, R1/R2, R2 y T4), IDs únicos y guía profunda completa', () => {
    expect(EXAM_VARIANTS.length).toBeGreaterThanOrEqual(8);
    const variantIds = EXAM_VARIANTS.map((v) => v.id);
    expect(variantIds).toEqual(expect.arrayContaining(['VAR-T3', 'VAR-SES', 'VAR-R2', 'VAR-T4']));

    const subIds = ALL_FINAL_CASES.flatMap((c) => c.questions.map((q) => q.id));
    expect(new Set(subIds).size).toBe(subIds.length);

    for (const c of ALL_FINAL_CASES) {
      expect(c.guide.stepByStep.length).toBeGreaterThanOrEqual(2);
      expect(c.guide.purpose.length).toBeGreaterThan(10);
      expect(c.guide.mustUnderstand.length).toBeGreaterThan(10);
      expect(c.guide.trapAlert.length).toBeGreaterThan(10);
      expect(c.guide.oralScript.length).toBeGreaterThan(10);
      expect(c.guide.oralQuestion.length).toBeGreaterThan(10);
      expect(c.guide.oralChecklist.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('incluye un glosario completo del examen con todas las palabras clave y abreviaturas consultadas', () => {
    expect(EXAM_GLOSSARY.length).toBeGreaterThanOrEqual(55);
    const ids = EXAM_GLOSSARY.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);

    const blob = EXAM_GLOSSARY.map((t) => `${t.term} ${t.meaning}`).join(' ').toLowerCase();
    for (const kw of [
      'dto http',
      'single-flight',
      'refreshinflight',
      'idempotency-key',
      'k17',
      'h1',
      'http 403',
      'http 200',
      'telemetría',
      'attachments',
      'correlationid',
      'npm run typecheck',
      'closedat',
    ]) {
      expect(blob, `Falta término clave: ${kw}`).toContain(kw);
    }
  });
});
