import { useEffect, useMemo, useRef, useState } from 'react';
import { GLOSSARY, CAT_LABEL } from '../data/glossary';
import { buildQueue, buildSprintRound, review, statusOf, type Grade, type SprintPair, type SrsStatus } from '../engine/srs';
import { shuffle } from '../engine/grader';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { sfx } from '../engine/sound';
import type { TermCat } from '../types';

const STATUS_LABEL: Record<SrsStatus, string> = { new: 'Nueva', weak: 'Débil', due: 'Para repasar', learning: 'Aprendiendo', mastered: 'Dominada' };
const STATUS_CLASS: Record<SrsStatus, string> = { new: '', weak: 'bad', due: 'warn', learning: 'accent', mastered: 'ok' };

function Review() {
  const { s, update, award } = useStore();
  const [queue, setQueue] = useState(() => buildQueue(GLOSSARY, s.srs, Date.now(), 20));
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [done, setDone] = useState({ fail: 0, doubt: 0, mastered: 0 });

  const card = queue[i];
  const grade = (g: Grade) => {
    if (!card) return;
    update((st) => ({ ...st, srs: { ...st.srs, [card.id]: review(st.srs[card.id], g, Date.now()) } }));
    award(g === 'mastered' ? 5 : g === 'doubt' ? 2 : 0);
    setDone((d) => ({ ...d, [g]: d[g] + 1 }));
    if (g === 'mastered') sfx.ok(); else if (g === 'fail') sfx.bad(); else sfx.tick();
    setFlip(false);
    setI(i + 1);
  };
  const restart = () => { setQueue(buildQueue(GLOSSARY, s.srs, Date.now(), 20)); setI(0); setDone({ fail: 0, doubt: 0, mastered: 0 }); setFlip(false); };

  if (!card) {
    return (
      <div className="card stack">
        <h2>{queue.length === 0 ? 'Nada pendiente' : 'Sesión terminada'}</h2>
        <p className="muted">{queue.length === 0 ? 'Todas las tarjetas están dominadas o programadas para después.' : <>Dominadas <b className="tnum">{done.mastered}</b> · Dudas <b className="tnum">{done.doubt}</b> · Fallos <b className="tnum">{done.fail}</b>. Los fallos volverán primero.</>}</p>
        <button className="btn" onClick={restart}><Icon name="repeat" size={18} /> Nueva sesión</button>
      </div>
    );
  }
  const st = statusOf(s.srs[card.id], Date.now());
  return (
    <div className="stack">
      <div className="row between">
        <span className="pill num">{i + 1} / {queue.length}</span>
        <span className={`pill ${STATUS_CLASS[st]}`}>{STATUS_LABEL[st]}</span>
        <span className="pill">{CAT_LABEL[card.cat]}</span>
      </div>
      <button className="card flash" onClick={() => setFlip(!flip)} aria-label={flip ? 'Mostrar el término' : 'Mostrar la definición'}>
        {!flip ? (<><span className="eyebrow">Término</span><h2>{card.term}</h2><span className="xs faint">Toca para ver la definición</span></>) : (<><span className="eyebrow">Definición</span><p style={{ fontSize: '1.125rem' }}>{card.def}</p></>)}
      </button>
      {flip ? (
        <div className="grade-row">
          <button className="btn danger" onClick={() => grade('fail')}>Fallo</button>
          <button className="btn secondary" onClick={() => grade('doubt')}>Duda</button>
          <button className="btn ok" onClick={() => grade('mastered')}>Dominada</button>
        </div>
      ) : (
        <button className="btn secondary block" onClick={() => setFlip(true)}>Mostrar definición</button>
      )}
    </div>
  );
}

function Sprint() {
  const { s, update, award } = useStore();
  const [phase, setPhase] = useState<'idle' | 'run' | 'end'>('idle');
  const [time, setTime] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [pairs, setPairs] = useState<SprintPair[]>([]);
  const [defs, setDefs] = useState<SprintPair[]>([]);
  const [selT, setSelT] = useState<number | null>(null);
  const [selD, setSelD] = useState<number | null>(null);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const [errors, setErrors] = useState(0);
  const [hits, setHits] = useState(0);
  const used = useRef<Set<number>>(new Set());

  const weakIds = useMemo(() => GLOSSARY.filter((t) => ['weak', 'due'].includes(statusOf(s.srs[t.id], Date.now()))).map((t) => t.id), [s.srs]);

  const newRound = () => {
    let r = buildSprintRound(GLOSSARY.filter((t) => !used.current.has(t.id)), weakIds, 4);
    if (r.length < 4) { used.current.clear(); r = buildSprintRound(GLOSSARY, weakIds, 4); }
    r.forEach((p) => used.current.add(p.termId));
    setPairs(r);
    setDefs(shuffle(r));
    setSelT(null); setSelD(null);
  };

  const start = () => {
    used.current.clear();
    setTime(60); setScore(0); setCombo(0); setBestCombo(0); setErrors(0); setHits(0);
    newRound();
    setPhase('run');
  };

  useEffect(() => {
    if (phase !== 'run') return;
    const id = window.setInterval(() => setTime((t) => Math.max(0, Math.round((t - 0.1) * 10) / 10)), 100);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'run' && time <= 0) {
      setPhase('end');
      update((st) => ({ ...st, sprint: { best: Math.max(st.sprint.best, score), bestCombo: Math.max(st.sprint.bestCombo, bestCombo), sessions: st.sprint.sessions + 1 } }));
      award(Math.round(score / 10));
    }
  }, [time, phase, score, bestCombo, update, award]);

  const tryMatch = (t: number | null, d: number | null) => {
    if (t === null || d === null) return;
    if (t === d) {
      const nc = combo + 1;
      const m = nc >= 6 ? 4 : nc >= 4 ? 3 : nc >= 2 ? 2 : 1;
      setScore((x) => x + 10 * m);
      setCombo(nc); setBestCombo((b) => Math.max(b, nc)); setHits((h) => h + 1);
      setFlash('ok'); sfx.ok();
      const remaining = pairs.filter((p) => p.termId !== t);
      if (remaining.length === 0) { setTime((x) => Math.min(60, x + 1.5)); newRound(); }
      else { setPairs(remaining); setDefs(defs.filter((p) => p.termId !== t)); setSelT(null); setSelD(null); }
    } else {
      setCombo(0); setErrors((e) => e + 1); setTime((x) => Math.max(0, x - 2));
      setFlash('bad'); sfx.bad();
      update((st) => ({ ...st, srs: { ...st.srs, [t]: review(st.srs[t], 'fail', Date.now()) } }));
      setSelT(null); setSelD(null);
    }
    window.setTimeout(() => setFlash(null), 250);
  };

  const m = combo >= 6 ? 4 : combo >= 4 ? 3 : combo >= 2 ? 2 : 1;
  if (phase === 'idle') {
    return (
      <div className="card stack">
        <h2>Sprint contrarreloj de 60 segundos</h2>
        <p className="muted small">Empareja cada término con su definición. Los combos suben el multiplicador (hasta x4). Un error resta 2 s y manda el término a tu cola de debilidades; limpiar el tablero suma 1.5 s.</p>
        <div className="row"><span className="pill num">Mejor: {s.sprint.best}</span><span className="pill num">Mejor combo: {s.sprint.bestCombo}</span><span className="pill num">Sesiones: {s.sprint.sessions}</span></div>
        <button className="btn" onClick={start}><Icon name="clock" size={18} /> Empezar sprint</button>
      </div>
    );
  }
  if (phase === 'end') {
    return (
      <div className="card stack pop">
        <h2>Tiempo</h2>
        <div className="bento cols-3">
          <div className="card inset"><div className="kpi-label">Puntos</div><div className="kpi-value">{score}</div></div>
          <div className="card inset"><div className="kpi-label">Aciertos / errores</div><div className="kpi-value">{hits}/{errors}</div></div>
          <div className="card inset"><div className="kpi-label">Mejor combo</div><div className="kpi-value">{bestCombo}</div></div>
        </div>
        {score >= s.sprint.best && score > 0 && <div className="feedback ok">Nuevo récord personal.</div>}
        <button className="btn" onClick={start}><Icon name="repeat" size={18} /> Jugar otra vez</button>
      </div>
    );
  }
  return (
    <div className="stack">
      <div className="card flat row between" style={flash ? { borderColor: flash === 'ok' ? 'var(--ok)' : 'var(--bad)' } : undefined}>
        <span className={`timer ${time <= 10 ? 'low' : ''}`}>{time.toFixed(1)}s</span>
        <div className="row"><span className={`pill combo ${m > 1 ? 'warn' : ''}`}>Combo x{m}</span><span className="pill num">{score} pts</span></div>
      </div>
      <div className="sprint-grid">
        <div className="stack-sm">
          {pairs.map((p) => <button key={p.termId} className={`chipbtn ${selT === p.termId ? 'sel' : ''}`} onClick={() => { setSelT(p.termId); tryMatch(p.termId, selD); }}><b>{p.label}</b></button>)}
        </div>
        <div className="stack-sm">
          {defs.map((p) => <button key={p.termId} className={`chipbtn ${selD === p.termId ? 'sel' : ''}`} onClick={() => { setSelD(p.termId); tryMatch(selT, p.termId); }}>{p.def}</button>)}
        </div>
      </div>
    </div>
  );
}

function Index() {
  const { s } = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'all' | TermCat>('all');
  const now = Date.now();
  const list = GLOSSARY.filter((t) => (cat === 'all' || t.cat === cat) && (q === '' || (t.term + ' ' + t.def).toLowerCase().includes(q.toLowerCase())));
  const counts = { dmi: GLOSSARY.filter((t) => t.cat === 'dmi').length, ai: GLOSSARY.filter((t) => t.cat === 'ai').length, aws: GLOSSARY.filter((t) => t.cat === 'aws').length };
  return (
    <div className="stack">
      <input className="input" type="search" placeholder="Buscar término o definición" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar en el glosario" />
      <div className="seg" role="group" aria-label="Categoría">
        <button aria-pressed={cat === 'all'} onClick={() => setCat('all')}>Todos ({GLOSSARY.length})</button>
        {(['dmi', 'ai', 'aws'] as TermCat[]).map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{CAT_LABEL[c]} ({counts[c]})</button>)}
      </div>
      <p className="xs muted tnum">{list.length} término(s)</p>
      <div className="stack-sm">
        {list.map((t) => {
          const st = statusOf(s.srs[t.id], now);
          return (
            <div key={t.id} className="card flat stack-sm">
              <div className="row between"><b>{t.term}</b><span className={`pill ${STATUS_CLASS[st]}`}>{STATUS_LABEL[st]}</span></div>
              <p className="small muted">{t.def}</p>
            </div>
          );
        })}
        {list.length === 0 && <div className="empty">Sin resultados.</div>}
      </div>
    </div>
  );
}

export function SrsView() {
  const { s } = useStore();
  const [tab, setTab] = useState<'review' | 'sprint' | 'index'>('review');
  const now = Date.now();
  const stats = GLOSSARY.reduce<Record<SrsStatus, number>>((a, t) => { const k = statusOf(s.srs[t.id], now); a[k] += 1; return a; }, { new: 0, weak: 0, due: 0, learning: 0, mastered: 0 });
  return (
    <div className="stack-lg">
      <div className="page-head">
        <div className="eyebrow">Glosario inteligente</div>
        <h1>78 términos</h1>
        <p className="muted">Repetición espaciada real: lo que fallas vuelve primero, lo que dominas se aleja.</p>
      </div>
      <div className="row">
        {(Object.keys(stats) as SrsStatus[]).map((k) => <span key={k} className={`pill num ${STATUS_CLASS[k]}`}>{STATUS_LABEL[k]} {stats[k]}</span>)}
      </div>
      <div className="seg" role="tablist" aria-label="Modo de estudio">
        <button role="tab" aria-selected={tab === 'review'} onClick={() => setTab('review')}>Repaso SRS</button>
        <button role="tab" aria-selected={tab === 'sprint'} onClick={() => setTab('sprint')}>Sprint 60s</button>
        <button role="tab" aria-selected={tab === 'index'} onClick={() => setTab('index')}>Índice</button>
      </div>
      {tab === 'review' && <Review />}
      {tab === 'sprint' && <Sprint />}
      {tab === 'index' && <Index />}
    </div>
  );
}
