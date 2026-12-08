import { useState } from 'react';
import { WORLDS, ALL_MISSIONS } from '../data/worlds';
import { GLOSSARY } from '../data/glossary';
import { ORAL } from '../data/oral';
import { ALL_QUIZ } from '../data/quizzes';
import { AUDITS } from '../data/audits';
import { RECOVERY } from '../data/recovery';
import { OPEN_EXAM } from '../data/openExam';
import { CUADERNILLO_A, EXAM_VARIANTS, ALL_FINAL_CASES } from '../data/finalExam';
import { BADGES } from '../engine/badges';
import { levelOf, weakestTopics, exportJson, importJson } from '../engine/storage';
import { statusOf } from '../engine/srs';
import { shuffle } from '../engine/grader';
import { TOPIC_LABEL, type Mission, type Topic } from '../types';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { MissionPlayer } from '../components/MissionPlayer';
import type { Route } from '../App';

export function buildReinforcement(topic: Topic): Mission {
  const quiz = shuffle(ALL_QUIZ.filter((q) => q.topic === topic)).slice(0, 4).map((q) => ({ kind: 'quiz' as const, ref: q.id }));
  const audits = shuffle(AUDITS.filter((a) => a.topic === topic)).slice(0, 2).map((a) => ({ kind: 'audit' as const, ref: a.id }));
  const cases = [...RECOVERY, ...OPEN_EXAM].filter((c) => c.topic === topic).slice(0, 1).map((c) => ({ kind: 'case' as const, ref: c.id }));
  return {
    id: `REF-${topic}`,
    title: `Refuerzo: ${TOPIC_LABEL[topic]}`,
    brief: ['Misión generada a partir de tus errores recientes en este tema.', 'Usa el Manual del Auditor si dudas.'],
    items: [...quiz, ...audits, ...cases],
  };
}

export function Dashboard({ go }: { go: (r: Route) => void }) {
  const { s, update, replace } = useStore();
  const [reinforce, setReinforce] = useState<Mission | null>(null);
  const [msg, setMsg] = useState('');
  const lv = levelOf(s.profile.xp);
  const pct = lv.next ? ((s.profile.xp - lv.base) / (lv.next - lv.base)) * 100 : 100;
  const weak = weakestTopics(s, 4);
  const missionsDone = ALL_MISSIONS.filter((m) => (s.missions[m.id] ?? 0) > 0).length;
  const now = Date.now();
  const mastered = GLOSSARY.filter((t) => statusOf(s.srs[t.id], now) === 'mastered').length;
  const oralReady = ORAL.filter((c) => s.oral[c.id]?.status === 'ready').length;
  const recoveryDone = RECOVERY.filter((c) => (s.cases[c.id]?.best ?? 0) >= 7).length;
  const accuracy = s.stampStats.total ? Math.round((s.stampStats.ok / s.stampStats.total) * 100) : 0;
  const finalRealOk = CUADERNILLO_A.reduce(
    (acc, c) => acc + c.questions.filter((q) => s.finalExam.answered[q.id]).length,
    0,
  );
  const finalVarOk = EXAM_VARIANTS.reduce(
    (acc, c) => acc + c.questions.filter((q) => s.finalExam.answered[q.id]).length,
    0,
  );
  const finalOralOk = ALL_FINAL_CASES.filter((c) => s.finalExam.oralPracticed[c.id]).length;

  if (reinforce) return <MissionPlayer mission={reinforce} persist={false} onExit={() => setReinforce(null)} />;

  const doExport = () => {
    const blob = new Blob([exportJson(s)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gatekeeper-dmi2026-progreso.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  const doImport = async (f: File | undefined) => {
    if (!f) return;
    const parsed = importJson(await f.text());
    if (parsed) { replace(parsed); setMsg('Progreso importado.'); } else setMsg('El archivo no es un respaldo válido.');
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div className="eyebrow">Centro de mando</div>
        <h1>Gatekeeper DMI 2026</h1>
        <p className="muted">Eres el Ingeniero en Guardia de CampusOps. Inspecciona la evidencia, aplica los 4 pasos y sella el Quality Gate antes de que caiga producción.</p>
      </div>

      <div className="featured-card stack">
        <div className="row between">
          <span className="pill accent">Prioridad · Defensa y Escrito</span>
          <span className="pill num">60 pts</span>
        </div>
        <div className="stack-sm">
          <h2>Examen Final · Cuadernillo A + Variantes</h2>
          <p className="muted small">
            Practica los 8 casos reales (1a–8b), las variantes reales del profesor (T3, R1/R2, R2 y T4) con ángulos nuevos y la guía paso a paso con entrenamiento en voz alta de 30 s.
          </p>
        </div>
        <div className="row">
          <span className="pill num">Cuadernillo A: {finalRealOk}/16</span>
          <span className="pill num">Variantes: {finalVarOk}/{EXAM_VARIANTS.length * 2}</span>
          <span className="pill num">Voz alta 30s: {finalOralOk}/{ALL_FINAL_CASES.length}</span>
        </div>
        <button className="btn block" onClick={() => go('final')}>
          <Icon name="target" size={18} /> Entrar a Examen Final y Variantes
        </button>
      </div>

      <div className="card stack">
        <div className="row between">
          <div>
            <div className="eyebrow">Rango</div>
            <h2>{lv.name}</h2>
          </div>
          <div className="row">
            <span className="pill accent num"><Icon name="bolt" size={16} /> {s.profile.xp} XP</span>
            <span className="pill warn num"><Icon name="flame" size={16} /> Racha {s.profile.dailyStreak} d</span>
          </div>
        </div>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}><i style={{ width: `${pct}%` }} /></div>
        <p className="xs muted tnum">{lv.next ? `${lv.next - s.profile.xp} XP para el siguiente rango` : 'Rango máximo alcanzado'}</p>
      </div>

      <div className="bento cols-4">
        <div className="card"><div className="kpi-label">Misiones</div><div className="kpi-value">{missionsDone}/{ALL_MISSIONS.length}</div></div>
        <div className="card"><div className="kpi-label">Reactivos R1–R10</div><div className="kpi-value">{recoveryDone}/10</div></div>
        <div className="card"><div className="kpi-label">Términos dominados</div><div className="kpi-value">{mastered}/{GLOSSARY.length}</div></div>
        <div className="card"><div className="kpi-label">Defensas listas</div><div className="kpi-value">{oralReady}/{ORAL.length}</div></div>
      </div>

      <div className="stack">
        <h2>Modos de juego</h2>
        <div className="bento cols-3">
          {([
            ['campaign', 'map', 'Campaña Incident Desk', `4 mundos, ${ALL_MISSIONS.length} misiones y los jefes R1–R10.`],
            ['labs', 'flask', 'Simuladores en vivo', 'Single-Flight, Outbox, Firewall de IA y AWS Quick-Build.'],
            ['srs', 'cards', 'Sprint 60s y SRS', `${GLOSSARY.length} términos con repetición espaciada.`],
            ['oral', 'mic', 'Boss Fight oral', 'Sinodal con cronómetro, pistas y repregunta.'],
            ['mock', 'clock', 'Simulacro estilo profe', 'Parcial 2, quizzes AWS A/B/C y examen integrador.'],
          ] as const).map(([r, icon, t, d]) => (
            <button key={r} className="card nav-btn" style={{ minHeight: 120, alignItems: 'flex-start', flexDirection: 'column', gap: 8, cursor: 'pointer' }} onClick={() => go(r)}>
              <span className="brand-mark" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Icon name={icon} /></span>
              <span style={{ color: 'var(--text-1)', fontWeight: 600 }}>{t}</span>
              <span className="small muted" style={{ fontWeight: 400 }}>{d}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="card stack">
        <div className="row between">
          <h2>Temas débiles</h2>
          <span className="xs muted">Precisión de sellos: <span className="tnum">{accuracy}%</span></span>
        </div>
        {weak.length === 0 ? (
          <p className="muted small">Aún no hay errores registrados. Juega una misión y aquí aparecerán tus puntos débiles.</p>
        ) : (
          <div className="stack-sm">
            {weak.map((w) => (
              <div key={w.topic} className="row between card inset">
                <div><b>{TOPIC_LABEL[w.topic]}</b><div className="xs muted tnum">{w.fail} fallo(s) · {Math.round(w.ratio * 100)}% de error</div></div>
                <button className="btn sm" onClick={() => setReinforce(buildReinforcement(w.topic))}><Icon name="target" size={18} /> Entrenar</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card stack">
        <h2>Medallas</h2>
        <div className="badge-grid">
          {BADGES.map((b) => (
            <div key={b.id} className={`badge ${s.badges.includes(b.id) ? 'on' : ''}`}>
              <b>{b.name}</b>
              <span className="muted">{b.desc}</span>
              <span className="xs" style={{ color: s.badges.includes(b.id) ? 'var(--accent)' : 'var(--text-3)' }}>{s.badges.includes(b.id) ? 'Obtenida' : 'Pendiente'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card stack">
        <h2>Ajustes</h2>
        <label className="switch"><input type="checkbox" checked={s.profile.soundEnabled} onChange={(e) => update((p) => ({ ...p, profile: { ...p.profile, soundEnabled: e.target.checked } }))} /> Sonidos sutiles</label>
        <label className="switch"><input type="checkbox" checked={s.profile.freeAccess} onChange={(e) => update((p) => ({ ...p, profile: { ...p.profile, freeAccess: e.target.checked } }))} /> Acceso libre a todos los mundos y jefes</label>
        <div className="row">
          <span className="small muted">Tema</span>
          <div className="seg" role="group" aria-label="Tema">
            {(['auto', 'light', 'dark'] as const).map((t) => (
              <button key={t} aria-pressed={s.profile.theme === t} onClick={() => update((p) => ({ ...p, profile: { ...p.profile, theme: t } }))}>{t === 'auto' ? 'Auto' : t === 'light' ? 'Claro' : 'Oscuro'}</button>
            ))}
          </div>
        </div>
        <hr className="sep" />
        <div className="row">
          <button className="btn secondary" onClick={doExport}><Icon name="download" size={18} /> Exportar respaldo</button>
          <label className="btn secondary" style={{ cursor: 'pointer' }}><Icon name="upload" size={18} /> Importar respaldo
            <input type="file" accept="application/json" className="hidden-input" onChange={(e) => void doImport(e.target.files?.[0])} />
          </label>
        </div>
        {msg && <p className="small muted" role="status">{msg}</p>}
        <p className="xs faint">Todo se guarda en este navegador (localStorage). Mundos: {WORLDS.map((w) => w.name).join(', ')}.</p>
      </div>
    </div>
  );
}
