import { useMemo, useState } from 'react';
import type { GateId, Mission, Topic } from '../types';
import { AUDIT_BY_ID } from '../data/audits';
import { QUIZ_BY_ID } from '../data/quizzes';
import { RECOVERY } from '../data/recovery';
import { OPEN_EXAM } from '../data/openExam';
import { useStore } from '../store';
import { sfx } from '../engine/sound';
import { Icon } from './Icons';
import { Rich } from './Rich';
import { RulebookDrawer } from './RulebookDrawer';
import { QuizItem } from './QuizItem';
import { AuditItem } from './AuditItem';
import { FourStepWorkbench } from './FourStepWorkbench';

const CASES = Object.fromEntries([...RECOVERY, ...OPEN_EXAM].map((c) => [c.id, c]));
const GATES: GateId[] = ['G1', 'G2', 'G3', 'G4'];

export function mult(combo: number): number {
  return combo >= 6 ? 3 : combo >= 3 ? 2 : 1;
}

export function MissionPlayer({ mission, persist = true, onExit }: { mission: Mission; persist?: boolean; onExit: () => void }) {
  const { update, award } = useStore();
  const [phase, setPhase] = useState<'brief' | 'play' | 'done' | 'failed'>('brief');
  const [idx, setIdx] = useState(0);
  const [cracked, setCracked] = useState<GateId[]>([]);
  const [shake, setShake] = useState<GateId | null>(null);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [xp, setXp] = useState(0);
  const [rules, setRules] = useState(false);
  const [round, setRound] = useState(0);

  const item = mission.items[idx];
  const itemGate: GateId = useMemo(() => {
    if (!item) return 'G1';
    if (item.kind === 'quiz') return QUIZ_BY_ID[item.ref]?.gate ?? 'G4';
    if (item.kind === 'audit') return AUDIT_BY_ID[item.ref]?.gate ?? 'G4';
    return CASES[item.ref]?.gate ?? 'G4';
  }, [item]);
  const itemTopic: Topic | undefined = useMemo(() => {
    if (!item) return undefined;
    if (item.kind === 'quiz') return QUIZ_BY_ID[item.ref]?.topic;
    if (item.kind === 'audit') return AUDIT_BY_ID[item.ref]?.topic;
    return CASES[item.ref]?.topic;
  }, [item]);

  const report = (ok: boolean, weight = 1) => {
    if (ok) {
      const next = combo + 1;
      const m = mult(next);
      const gain = 10 * weight * m;
      setCombo(next);
      setBestCombo((b) => Math.max(b, next));
      setXp((x) => x + gain);
      award(gain, itemTopic, true);
      update((st) => ({ ...st, profile: { ...st.profile, bestCombo: Math.max(st.profile.bestCombo, m) } }));
      if (next === 3 || next === 6) sfx.combo(next);
    } else {
      setCombo(0);
      award(0, itemTopic, false);
      setCracked((c) => {
        const n = c.includes(itemGate) ? c : [...c, itemGate];
        if (n.length >= 4) window.setTimeout(() => setPhase('failed'), 900);
        return n;
      });
      setShake(itemGate);
      window.setTimeout(() => setShake(null), 400);
    }
  };

  const next = () => {
    if (idx + 1 >= mission.items.length) finish();
    else setIdx(idx + 1);
  };

  const finish = () => {
    const stars = cracked.length === 0 ? 3 : cracked.length <= 2 ? 2 : 1;
    const bonus = 20 * stars + (mission.boss ? 50 : 0);
    award(bonus);
    setXp((x) => x + bonus);
    if (persist) update((st) => ({ ...st, missions: { ...st.missions, [mission.id]: Math.max(st.missions[mission.id] ?? 0, stars) } }));
    setPhase('done');
  };

  const restart = () => {
    setIdx(0); setCracked([]); setCombo(0); setBestCombo(0); setXp(0); setPhase('play'); setRound((r) => r + 1);
  };

  const stars = cracked.length === 0 ? 3 : cracked.length <= 2 ? 2 : 1;
  const m = mult(combo);

  if (phase === 'brief') {
    return (
      <div className="stack-lg">
        <button className="btn ghost" onClick={onExit} style={{ alignSelf: 'flex-start' }}><Icon name="back" /> Mapa de campaña</button>
        <div className="card stack">
          <div className="eyebrow">{mission.boss ? 'Jefe final' : 'Misión'} · {mission.id}</div>
          <h1>{mission.title}</h1>
          <ul className="tight">{mission.brief.map((b, i) => <li key={i}><Rich text={b} /></li>)}</ul>
          <div className="row">
            <span className="pill">{mission.items.length} retos</span>
            <span className="pill">~{Math.max(2, Math.round(mission.items.length * 0.8))} min</span>
            <span className="pill">Quality Gates G1–G4</span>
          </div>
          <button className="btn block" onClick={() => setPhase('play')}>Comenzar misión</button>
        </div>
      </div>
    );
  }

  if (phase === 'done' || phase === 'failed') {
    const failed = phase === 'failed';
    return (
      <div className="stack-lg">
        <div className="card stack pop">
          <div className="eyebrow">{failed ? 'Producción detenida' : 'Quality Gate aprobado'}</div>
          <h1>{failed ? 'Los 4 Quality Gates se rompieron' : mission.title}</h1>
          <p className="muted">{failed ? 'Cayó producción. Revisa el Manual del Auditor y vuelve a intentarlo: el progreso de XP ya ganado se conserva.' : 'Misión completada.'}</p>
          {!failed && <div className="stars" aria-label={`${stars} de 3 estrellas`}>{[1, 2, 3].map((i) => <span key={i} className={i <= stars ? 'on' : ''}><svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" /></svg></span>)}</div>}
          <div className="bento cols-3">
            <div className="card inset"><div className="kpi-label">XP ganado</div><div className="kpi-value">{xp}</div></div>
            <div className="card inset"><div className="kpi-label">Mejor combo</div><div className="kpi-value">x{Math.max(1, mult(bestCombo))}</div></div>
            <div className="card inset"><div className="kpi-label">Gates rotos</div><div className="kpi-value">{cracked.length}/4</div></div>
          </div>
          <div className="row">
            <button className="btn secondary grow" onClick={restart}><Icon name="repeat" /> Reintentar</button>
            <button className="btn grow" onClick={onExit}>Volver al mapa</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="card flat stack-sm">
        <div className="row between">
          <button className="btn ghost sm" onClick={onExit} aria-label="Salir de la misión"><Icon name="back" /> Salir</button>
          <div className="row" style={{ gap: 8 }}>
            <span className={`pill combo ${m > 1 ? 'warn' : ''}`}>Combo x{m}</span>
            <span className="pill num">{xp} XP</span>
            <button className="btn secondary sm" onClick={() => setRules(true)}><Icon name="book" size={18} /> Manual</button>
          </div>
        </div>
        <div className="row between">
          <div className="gates" aria-label="Quality Gates">
            {GATES.map((g) => <span key={g} className={`gate ${cracked.includes(g) ? 'cracked' : ''} ${shake === g ? 'shake' : ''}`}>{g}</span>)}
          </div>
          <span className="xs muted tnum">{idx + 1} / {mission.items.length}</span>
        </div>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={mission.items.length} aria-valuenow={idx}><i style={{ width: `${(idx / mission.items.length) * 100}%` }} /></div>
      </div>
      <div className="card" key={`${round}-${idx}`}>
        {item.kind === 'quiz' && <QuizItem quiz={QUIZ_BY_ID[item.ref]} report={report} onNext={next} nextLabel={idx + 1 >= mission.items.length ? 'Terminar misión' : 'Continuar'} />}
        {item.kind === 'audit' && <AuditItem audit={AUDIT_BY_ID[item.ref]} report={report} onNext={next} nextLabel={idx + 1 >= mission.items.length ? 'Terminar misión' : 'Continuar'} />}
        {item.kind === 'case' && <FourStepWorkbench c={CASES[item.ref]} report={report} onNext={next} nextLabel={idx + 1 >= mission.items.length ? 'Terminar misión' : 'Continuar'} />}
      </div>
      {rules && <RulebookDrawer onClose={() => setRules(false)} />}
    </div>
  );
}
