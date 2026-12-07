import { useMemo, useState } from 'react';
import type { FourStepCase } from '../types';
import { gradeCase } from '../engine/grader';
import { shuffle } from '../engine/grader';
import { sfx } from '../engine/sound';
import { useStore } from '../store';
import { Icon } from './Icons';
import { Rich } from './Rich';
import type { ItemProps } from './QuizItem';

export const STEP_TITLES = ['Diagnóstico exacto', 'Decisión técnica concreta', 'Verificación reproducible sin Internet', 'Restricción, trade-off o riesgo residual'];
const KEYS = ['A', 'B', 'C', 'D'];

export function FourStepWorkbench({ c, report, onNext, nextLabel = 'Continuar' }: ItemProps & { c: FourStepCase }) {
  const { s, update, award } = useStore();
  const saved = s.cases[c.id];
  const [mode, setMode] = useState<'build' | 'free'>(saved?.mode ?? 'build');
  const [reported, setReported] = useState(false);

  const setModeSaved = (m: 'build' | 'free') => {
    setMode(m);
    update((st) => ({ ...st, cases: { ...st.cases, [c.id]: { drafts: st.cases[c.id]?.drafts ?? ['', '', '', ''], best: st.cases[c.id]?.best ?? 0, mode: m } } }));
  };

  const saveBest = (score: number) => {
    update((st) => ({ ...st, cases: { ...st.cases, [c.id]: { drafts: st.cases[c.id]?.drafts ?? ['', '', '', ''], mode: st.cases[c.id]?.mode ?? 'build', best: Math.max(st.cases[c.id]?.best ?? 0, score) } } }));
  };

  const once = (ok: boolean) => {
    if (reported) return;
    setReported(true);
    report(ok, 3);
  };

  return (
    <div className="stack">
      <div className="stack-sm">
        <div className="row between">
          <div className="eyebrow">{c.id} · {c.where}</div>
          <span className="pill">{c.gate}</span>
        </div>
        <h3>{c.title}</h3>
        <p className="muted"><Rich text={c.scenario} /></p>
      </div>
      <pre className="code" aria-label="Evidencia del incidente">
        {c.evidence.split('\n').map((l, i) => <span key={i} className="code-line">{l === '' ? ' ' : l}</span>)}
      </pre>
      <div className="seg" role="tablist" aria-label="Modo de resolución">
        <button role="tab" aria-selected={mode === 'build'} onClick={() => setModeSaved('build')}>Constructor táctico</button>
        <button role="tab" aria-selected={mode === 'free'} onClick={() => setModeSaved('free')}>Escritura libre</button>
      </div>
      {mode === 'build' ? (
        <Builder key={c.id} c={c} once={once} saveBest={saveBest} award={award} onNext={onNext} nextLabel={nextLabel} />
      ) : (
        <FreeForm key={c.id + 'f'} c={c} once={once} saveBest={saveBest} award={award} onNext={onNext} nextLabel={nextLabel} />
      )}
    </div>
  );
}

interface SubProps {
  c: FourStepCase;
  once: (ok: boolean) => void;
  saveBest: (n: number) => void;
  award: (xp: number) => void;
  onNext: () => void;
  nextLabel: string;
}

function Builder({ c, once, saveBest, onNext, nextLabel }: SubProps) {
  const options = useMemo(() => c.steps.map((st) => shuffle([{ t: st.model, ok: true }, ...st.traps.map((t) => ({ t, ok: false }))])), [c]);
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState<Record<number, number[]>>({});
  const [right, setRight] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [finished, setFinished] = useState(false);

  const pick = (i: number) => {
    if (right !== null) return;
    const opt = options[step][i];
    if (opt.ok) {
      sfx.ok();
      setRight(i);
    } else {
      sfx.bad();
      setWrong((w) => ({ ...w, [step]: [...(w[step] ?? []), i] }));
      setMistakes((m) => m + 1);
      once(false);
    }
  };

  const advance = () => {
    if (step < 3) {
      setStep(step + 1);
      setRight(null);
    } else {
      const score = Math.max(0, Math.round((10 - mistakes * 1.5) * 10) / 10);
      saveBest(score);
      once(mistakes === 0);
      setFinished(true);
    }
  };

  if (finished) {
    const score = Math.max(0, Math.round((10 - mistakes * 1.5) * 10) / 10);
    return <Summary c={c} score={score} onNext={onNext} nextLabel={nextLabel} note={mistakes === 0 ? 'Sin errores: Quality Gate intacto.' : `${mistakes} intento(s) fallido(s) descontaron 1.5 puntos cada uno.`} />;
  }

  const lastWrong = (wrong[step] ?? []).length > 0;
  return (
    <div className="stack">
      <StepTabs current={step} done={(i) => i < step} />
      <div className="stack-sm">
        <div className="eyebrow">Paso {step + 1} de 4</div>
        <h3>{STEP_TITLES[step]}</h3>
      </div>
      <div className="stack-sm">
        {options[step].map((o, i) => {
          const isWrong = (wrong[step] ?? []).includes(i);
          const cls = right === i ? 'right' : isWrong ? 'wrong' : '';
          return (
            <button key={i} className={`opt ${cls}`} onClick={() => pick(i)} disabled={right !== null || isWrong}>
              <span className="key">{KEYS[i]}</span>
              <span className="txt"><Rich text={o.t} /></span>
            </button>
          );
        })}
      </div>
      {lastWrong && right === null && (
        <div className="feedback bad pop">
          <strong>Trampa.</strong> Esa opción es un distractor basado en un error típico de examen.
          {step === 1 && c.patterns[0] ? <> <Rich text={c.patterns[0].why} /></> : ' Vuelve a leer el escenario y la evidencia.'}
        </div>
      )}
      {right !== null && (
        <div className="stack-sm pop">
          <div className="feedback ok"><strong>Paso correcto.</strong> Conceptos clave: {c.steps[step].concepts.map((k) => k.label).join(' · ')}.</div>
          <button className="btn block" onClick={advance}>{step < 3 ? 'Siguiente paso' : 'Terminar el caso'}</button>
        </div>
      )}
    </div>
  );
}

function StepTabs({ current, done }: { current: number; done: (i: number) => boolean }) {
  return (
    <div className="step-tabs" aria-label="Progreso de los 4 pasos">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`step-tab ${done(i) ? 'done' : ''}`} aria-selected={current === i} style={{ display: 'grid', placeItems: 'center' }}>
          {done(i) ? <Icon name="check" size={18} /> : `0${i + 1}`}
        </div>
      ))}
    </div>
  );
}

function FreeForm({ c, once, saveBest, onNext, nextLabel }: SubProps) {
  const { s, update } = useStore();
  const drafts = s.cases[c.id]?.drafts ?? ['', '', '', ''];
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const grade = useMemo(() => gradeCase(drafts, c), [drafts, c]);
  const g = grade.steps[step];

  const setDraft = (v: string) => {
    update((st) => {
      const cur = st.cases[c.id] ?? { drafts: ['', '', '', ''], best: 0, mode: 'free' as const };
      const d = cur.drafts.slice();
      d[step] = v;
      return { ...st, cases: { ...st.cases, [c.id]: { ...cur, drafts: d, mode: 'free' } } };
    });
  };

  const submit = () => {
    setSubmitted(true);
    saveBest(grade.score);
    once(grade.score >= 6);
    if (grade.score >= 6) sfx.ok(); else sfx.bad();
  };

  if (submitted) {
    return <Summary c={c} score={grade.score} onNext={onNext} nextLabel={nextLabel} note={grade.patterns.length ? `Se detectaron ${grade.patterns.length} parche(s) prohibido(s).` : 'Necesitas 6 o más para mantener el Quality Gate.'} />;
  }

  return (
    <div className="stack">
      <div className="step-tabs" role="tablist" aria-label="Pasos">
        {[0, 1, 2, 3].map((i) => (
          <button key={i} role="tab" aria-selected={step === i} className={`step-tab ${grade.steps[i].ratio >= 1 ? 'done' : ''}`} onClick={() => setStep(i)}>{`0${i + 1}`}</button>
        ))}
      </div>
      <div className="stack-sm">
        <h3>{STEP_TITLES[step]}</h3>
        <label className="xs faint" htmlFor={`ta-${c.id}`}>Escribe con tus palabras. El evaluador ilumina los criterios mientras escribes.</label>
        <textarea id={`ta-${c.id}`} className="input" value={drafts[step] ?? ''} onChange={(e) => setDraft(e.target.value)} placeholder="Tu respuesta…" rows={4} />
      </div>
      <div className="stack-sm" aria-live="polite">
        {g.results.map((r, i) => (
          <div key={i} className={`crit ${r.hit ? 'hit' : ''}`}>
            <span className="dot">{r.hit && <Icon name="check" size={12} />}</span>
            <span>{r.concept.label}</span>
          </div>
        ))}
      </div>
      {grade.patterns.map((p) => (
        <div key={p.match} className="feedback bad"><strong>Parche detectado.</strong> {p.why}</div>
      ))}
      <div className="row between">
        <span className="scoreline">Puntaje actual: {grade.score.toFixed(1)} / 10</span>
        <span className="xs faint">Se guarda automáticamente</span>
      </div>
      <div className="row">
        {step < 3 ? <button className="btn secondary" onClick={() => setStep(step + 1)}>Siguiente paso</button> : null}
        <button className="btn grow" onClick={submit}>Enviar auditoría</button>
      </div>
    </div>
  );
}

function Summary({ c, score, onNext, nextLabel, note }: { c: FourStepCase; score: number; onNext: () => void; nextLabel: string; note: string }) {
  return (
    <div className="stack pop">
      <div className={`feedback ${score >= 6 ? 'ok' : 'warn'}`}>
        <strong>Puntaje: <span className="tnum">{score.toFixed(1)} / 10</span>. </strong>{note}
      </div>
      <div className="stack-sm">
        <h3>Respuesta modelo</h3>
        {c.steps.map((st, i) => (
          <div key={i} className="card inset">
            <div className="eyebrow">{`0${i + 1} · ${STEP_TITLES[i]}`}</div>
            <p className="small" style={{ marginTop: 4 }}><Rich text={st.model} /></p>
          </div>
        ))}
      </div>
      <button className="btn block" onClick={onNext}>{nextLabel}</button>
    </div>
  );
}
