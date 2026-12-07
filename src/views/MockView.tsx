import { useEffect, useMemo, useState } from 'react';
import { AWS_SHORT, AWS_FINAL, GUIDE_QUIZ, PARCIAL2, PWA_QUIZ, QUIZ_BY_ID } from '../data/quizzes';
import type { Quiz } from '../types';
import { shuffle } from '../engine/grader';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { Rich } from '../components/Rich';

interface Format { id: string; title: string; desc: string; minutes: number; ids: () => string[]; points?: number }

const FORMATS: Format[] = [
  { id: 'p2', title: 'Parcial 2 · 3 casos de 8 pts', desc: 'CampusOps: 409, respuesta atrasada y retiro de release.', minutes: 15, ids: () => PARCIAL2.map((q) => q.id), points: 8 },
  { id: 'awsA', title: 'Quiz AWS A · Seguridad e IAM', desc: '3 preguntas, 5 minutos.', minutes: 5, ids: () => AWS_SHORT.slice(0, 3).map((q) => q.id) },
  { id: 'awsB', title: 'Quiz AWS B · Redes y HA', desc: '3 preguntas, 5 minutos.', minutes: 5, ids: () => AWS_SHORT.slice(3, 6).map((q) => q.id) },
  { id: 'awsC', title: 'Quiz AWS C · Almacenamiento y costos', desc: '3 preguntas, 5 minutos.', minutes: 5, ids: () => AWS_SHORT.slice(6, 9).map((q) => q.id) },
  { id: 'awsF', title: 'Examen integrador AWS · 10 casos', desc: 'Casos con restricciones, 15 minutos.', minutes: 15, ids: () => AWS_FINAL.map((q) => q.id) },
  { id: 'pwa', title: 'Quizzes 9B y 8B · PWA y pruebas', desc: 'Seguridad en PWA y pruebas automatizadas, 6 preguntas.', minutes: 10, ids: () => PWA_QUIZ.map((q) => q.id) },
  { id: 'mix', title: 'Simulacro mixto · 30 preguntas', desc: 'DMI, AI Support Engine y AWS de la guía, 30 minutos.', minutes: 30, ids: () => shuffle(GUIDE_QUIZ).map((q) => q.id) },
];

const KEYS = ['A', 'B', 'C', 'D'];

function Runner({ f, onExit }: { f: Format; onExit: () => void }) {
  const { update, award } = useStore();
  const ids = useMemo(() => f.ids(), [f]);
  const qs: Quiz[] = ids.map((id) => QUIZ_BY_ID[id]);
  const [answers, setAnswers] = useState<(number | null)[]>(() => qs.map(() => null));
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(f.minutes * 60);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    const t = window.setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000);
    return () => window.clearInterval(t);
  }, [done]);
  useEffect(() => { if (left === 0 && !done) finish(); /* eslint-disable-next-line */ }, [left]);

  const correct = answers.filter((a, k) => a === qs[k].answer).length;
  const finish = () => {
    if (done) return;
    setDone(true);
    const pct = Math.round((correct / qs.length) * 100);
    update((st) => ({ ...st, mock: { ...st.mock, [f.id]: Math.max(st.mock[f.id] ?? 0, pct) } }));
    award(correct * 5);
    qs.forEach((q, k) => {
      const ok = answers[k] === q.answer;
      update((st) => { const cur = st.weakness[q.topic] ?? { ok: 0, fail: 0 }; return { ...st, weakness: { ...st.weakness, [q.topic]: { ok: cur.ok + (ok ? 1 : 0), fail: cur.fail + (ok ? 0 : 1) } } }; });
    });
  };

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  if (done) {
    const pct = Math.round((correct / qs.length) * 100);
    return (
      <div className="stack-lg">
        <div className="card stack pop">
          <div className="eyebrow">Resultado</div>
          <h1 className="tnum">{correct} / {qs.length} · {pct}%</h1>
          {f.points && <p className="muted tnum">Equivale a {correct * f.points} de {qs.length * f.points} puntos.</p>}
          <div className="row"><button className="btn secondary grow" onClick={onExit}>Volver a formatos</button></div>
        </div>
        <div className="stack">
          {qs.map((q, k) => {
            const ok = answers[k] === q.answer;
            return (
              <div key={q.id} className="card stack-sm">
                <div className="row between"><span className="eyebrow">{k + 1}. {q.source}</span><span className={`pill ${ok ? 'ok' : 'bad'}`}>{ok ? 'Correcta' : 'Incorrecta'}</span></div>
                <p><Rich text={q.q} /></p>
                <p className="small"><b>Tu respuesta:</b> {answers[k] === null ? 'Sin responder' : <Rich text={`${KEYS[answers[k] as number]}. ${q.options[answers[k] as number]}`} />}</p>
                {!ok && <p className="small"><b>Correcta:</b> <Rich text={`${KEYS[q.answer]}. ${q.options[q.answer]}`} /></p>}
                <p className="small muted"><Rich text={q.why} /></p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const q = qs[i];
  return (
    <div className="stack-lg">
      <div className="card flat row between">
        <button className="btn ghost sm" onClick={onExit}><Icon name="back" /> Salir</button>
        <span className="pill num">{i + 1} / {qs.length}</span>
        <span className={`timer ${left <= 60 ? 'low' : ''}`} style={{ fontSize: '1.5rem' }}>{mm}:{ss}</span>
      </div>
      <div className="card stack">
        <div className="eyebrow">{q.source}</div>
        <h3 style={{ fontWeight: 500, lineHeight: 1.4 }}><Rich text={q.q} /></h3>
        <div className="stack-sm">
          {q.options.map((o, k) => (
            <button key={k} className={`opt ${answers[i] === k ? 'wrong' : ''}`} style={answers[i] === k ? { borderColor: 'var(--accent)', background: 'var(--accent-soft)' } : undefined} onClick={() => setAnswers((a) => a.map((v, idx) => (idx === i ? k : v)))}>
              <span className="key" style={answers[i] === k ? { background: 'var(--accent)', color: '#fff' } : undefined}>{KEYS[k]}</span>
              <span className="txt"><Rich text={o} /></span>
            </button>
          ))}
        </div>
        <div className="row">
          <button className="btn secondary grow" disabled={i === 0} onClick={() => setI(i - 1)}>Anterior</button>
          {i < qs.length - 1 ? <button className="btn grow" onClick={() => setI(i + 1)}>Siguiente</button> : <button className="btn grow" onClick={finish}>Entregar examen</button>}
        </div>
        <p className="xs faint tnum">Respondidas: {answers.filter((a) => a !== null).length} de {qs.length}. Sin retroalimentación hasta entregar.</p>
      </div>
    </div>
  );
}

export function MockView() {
  const { s } = useStore();
  const [active, setActive] = useState<Format | null>(null);
  if (active) return <Runner f={active} onExit={() => setActive(null)} />;
  return (
    <div className="stack-lg">
      <div className="page-head">
        <div className="eyebrow">Simulacro estilo profe</div>
        <h1>Formatos reales</h1>
        <p className="muted">Escenarios con restricciones, opciones casi idénticas y parches que siempre son incorrectos. Sin pistas ni retroalimentación hasta entregar.</p>
      </div>
      <div className="stack-sm">
        {FORMATS.map((f) => (
          <button key={f.id} className="mission" onClick={() => setActive(f)} style={{ minHeight: 72 }}>
            <span className="node"><Icon name="clock" size={18} /></span>
            <span className="grow">
              <span style={{ display: 'block', fontWeight: 600 }}>{f.title}</span>
              <span className="xs muted">{f.desc}</span>
            </span>
            <span className="pill num">{s.mock[f.id] !== undefined ? `Mejor ${s.mock[f.id]}%` : `${f.minutes} min`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
