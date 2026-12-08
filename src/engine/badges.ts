import type { SaveState } from './storage';
import { WORLDS } from '../data/worlds';
import { GLOSSARY } from '../data/glossary';
import { ORAL } from '../data/oral';
import { CUADERNILLO_A } from '../data/finalExam';

export interface BadgeDef {
  id: string;
  name: string;
  desc: string;
  test: (s: SaveState) => boolean;
}

const worldDone = (s: SaveState, wid: string) => {
  const w = WORLDS.find((x) => x.id === wid);
  return !!w && w.missions.every((m) => (s.missions[m.id] ?? 0) > 0);
};

export const BADGES: BadgeDef[] = [
  { id: 'first', name: 'Primer sello', desc: 'Completa tu primera misión.', test: (s) => Object.keys(s.missions).length >= 1 },
  { id: 'w1', name: 'CampusOps Core', desc: 'Termina el Mundo 1.', test: (s) => worldDone(s, 'w1') },
  { id: 'w2', name: 'Resiliencia Offline', desc: 'Termina el Mundo 2.', test: (s) => worldDone(s, 'w2') },
  { id: 'w3', name: 'AI Support Firewall', desc: 'Termina el Mundo 3.', test: (s) => worldDone(s, 'w3') },
  { id: 'w4', name: 'AWS Cloud Architect', desc: 'Termina el Mundo 4.', test: (s) => worldDone(s, 'w4') },
  { id: 'recovery', name: 'Recuperación completa', desc: 'Resuelve R1 a R10 con 7 o más.', test: (s) => Array.from({ length: 10 }, (_, i) => `R${i + 1}`).every((id) => (s.cases[id]?.best ?? 0) >= 7) },
  { id: 'combo3', name: 'Combo x3', desc: 'Alcanza un multiplicador x3.', test: (s) => s.profile.bestCombo >= 3 },
  { id: 'streak3', name: 'Racha de 3 días', desc: 'Estudia tres días seguidos.', test: (s) => s.profile.dailyStreak >= 3 },
  { id: 'srs', name: 'Memoria sólida', desc: 'Domina 20 términos del glosario.', test: (s) => GLOSSARY.filter((t) => (s.srs[t.id]?.box ?? 0) >= 3).length >= 20 },
  { id: 'sprint', name: 'Sprint 60', desc: 'Logra 300 puntos en un Sprint.', test: (s) => s.sprint.best >= 300 },
  { id: 'oral', name: 'Listo para el sinodal', desc: 'Marca 6 defensas como listas.', test: (s) => ORAL.filter((c) => s.oral[c.id]?.status === 'ready').length >= 6 },
  { id: 'labs', name: 'Arquitecto en vivo', desc: 'Supera 6 retos del Quick-Build.', test: (s) => Object.values(s.labs).filter((v) => v > 0).length >= 6 },
  { id: 'cuadernilloA', name: 'Cuadernillo A 60/60', desc: 'Resuelve los 16 incisos del Examen Final.', test: (s) => CUADERNILLO_A.every((c) => c.questions.every((q) => s.finalExam?.answered?.[q.id])) },
];

export function earnedBadges(s: SaveState): string[] {
  return BADGES.filter((b) => b.test(s)).map((b) => b.id);
}
