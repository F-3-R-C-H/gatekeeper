import { useEffect, useRef, useState } from 'react';
import { ORAL } from '../data/oral';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { Rich } from '../components/Rich';
import { sfx } from '../engine/sound';
import type { OralCard } from '../types';

function pick(oral: Record<string, { status: 'ready' | 'reinforce' } | undefined>): OralCard {
  const pool = ORAL.filter((c) => oral[c.id]?.status !== 'ready');
  const list = pool.length ? pool : ORAL;
  return list[Math.floor(Math.random() * list.length)];
}

export function OralView() {
  const { s, update, award } = useStore();
  const [card, setCard] = useState<OralCard>(() => pick(s.oral));
  const [time, setTime] = useState(60);
  const [running, setRunning] = useState(false);
  const [hints, setHints] = useState(0);
  const [stage, setStage] = useState<'answer' | 'check' | 'follow' | 'result'>('answer');
  const [checked, setChecked] = useState<number[]>([]);
  const [fchecked, setFchecked] = useState<number[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    timerRef.current = window.setInterval(() => setTime((t) => (t <= 1 ? 0 : t - 1)), 1000);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [running]);
  useEffect(() => {
    if (running && time === 0) { setRunning(false); setStage('check'); sfx.bad(); }
  }, [time, running]);

  const reset = (c: OralCard) => { setCard(c); setTime(60); setRunning(false); setHints(0); setStage('answer'); setChecked([]); setFchecked([]); };
  const next = () => reset(pick(s.oral));

  const finish = () => {
    const mainOk = checked.length >= Math.ceil(card.points.length * 0.75);
    const followOk = fchecked.length >= 1;
    const ready = mainOk && followOk;
    update((st) => ({ ...st, oral: { ...st.oral, [card.id]: { status: ready ? 'ready' : 'reinforce', checked, followUp: followOk } } }));
    award(ready ? 25 : 5);
    if (ready) sfx.ok(); else sfx.bad();
    setStage('result');
  };

  const mainOk = checked.length >= Math.ceil(card.points.length * 0.75);
  const followOk = fchecked.length >= 1;
  const ready = ORAL.filter((c) => s.oral[c.id]?.status === 'ready').length;
  const toggle = (arr: number[], set: (v: number[]) => void, i: number) => set(arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i]);

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div className="eyebrow">Boss Fight</div>
        <h1>Defensa oral contra el sinodal</h1>
        <p className="muted">Responde en voz alta. Tienes 60 segundos, dos pistas progresivas y una repregunta sorpresa.</p>
      </div>
      <div className="row">
        <span className="pill ok num">Listas {ready}/{ORAL.length}</span>
        {ORAL.map((c) => (
          <button key={c.id} className={`pill ${c.id === card.id ? 'accent' : s.oral[c.id]?.status === 'ready' ? 'ok' : s.oral[c.id]?.status === 'reinforce' ? 'warn' : ''}`} style={{ border: 0, cursor: 'pointer', minHeight: 44 }} onClick={() => reset(c)} aria-label={`Tarjeta ${c.id}`}>{c.id}</button>
        ))}
      </div>

      <div className="card stack">
        <div className="row between">
          <span className="pill">{card.tag}</span>
          <span className={`timer ${time <= 10 && running ? 'low' : ''}`} aria-label="Tiempo restante">{String(Math.floor(time / 60)).padStart(2, '0')}:{String(time % 60).padStart(2, '0')}</span>
        </div>
        <h2 style={{ lineHeight: 1.35 }}>{card.q}</h2>

        {stage === 'answer' && (
          <div className="stack">
            <div className="row">
              {!running ? <button className="btn grow" onClick={() => setRunning(true)}><Icon name="mic" size={18} /> {time === 60 ? 'Empezar a responder' : 'Reanudar'}</button> : <button className="btn secondary grow" onClick={() => setRunning(false)}>Pausar</button>}
              <button className="btn secondary grow" onClick={() => { setRunning(false); setStage('check'); }}>Terminé de responder</button>
            </div>
            <div className="stack-sm">
              {hints >= 1 && <div className="feedback warn pop"><strong>Pista 1.</strong> {card.hints[0]}</div>}
              {hints >= 2 && <div className="feedback warn pop"><strong>Pista 2.</strong> {card.hints[1]}</div>}
              {hints < 2 && <button className="btn ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setHints(hints + 1)}>Pedir pista {hints + 1}</button>}
            </div>
          </div>
        )}

        {stage === 'check' && (
          <div className="stack">
            <p className="small muted">Marca los puntos críticos que dijiste en voz alta.</p>
            <div className="stack-sm">
              {card.points.map((p, i) => (
                <label key={i} className="opt" style={{ cursor: 'pointer' }}>
                  <input type="checkbox" checked={checked.includes(i)} onChange={() => toggle(checked, setChecked, i)} style={{ width: 20, height: 20, marginTop: 2, accentColor: 'var(--accent)', flex: 'none' }} />
                  <span className="txt"><Rich text={p} /></span>
                </label>
              ))}
            </div>
            <div className="feedback ok"><strong>Tip de oro.</strong> <Rich text={card.tip} /></div>
            <button className="btn block" onClick={() => setStage('follow')}>Recibir repregunta del sinodal</button>
          </div>
        )}

        {stage === 'follow' && (
          <div className="stack pop">
            <div className="card inset"><div className="eyebrow">El sinodal pregunta</div><h3 style={{ marginTop: 4, lineHeight: 1.4 }}>{card.followUp}</h3></div>
            <p className="small muted">Responde en voz alta y marca lo que cubriste.</p>
            <div className="stack-sm">
              {card.followUpPoints.map((p, i) => (
                <label key={i} className="opt" style={{ cursor: 'pointer' }}>
                  <input type="checkbox" checked={fchecked.includes(i)} onChange={() => toggle(fchecked, setFchecked, i)} style={{ width: 20, height: 20, marginTop: 2, accentColor: 'var(--accent)', flex: 'none' }} />
                  <span className="txt"><Rich text={p} /></span>
                </label>
              ))}
            </div>
            <button className="btn block" onClick={finish}>Cerrar defensa</button>
          </div>
        )}

        {stage === 'result' && (
          <div className="stack pop">
            <div className={`feedback ${mainOk && followOk ? 'ok' : 'warn'}`}>
              <strong>{mainOk && followOk ? 'Lista para defensa. ' : 'Reforzar. '}</strong>
              {mainOk && followOk ? 'Cubriste los puntos críticos y sostuviste la repregunta.' : `Cubriste ${checked.length} de ${card.points.length} puntos y ${fchecked.length} de ${card.followUpPoints.length} en la repregunta.`}
            </div>
            {!(mainOk && followOk) && (
              <ul className="tight small">{card.points.filter((_, i) => !checked.includes(i)).map((p, i) => <li key={i}><Rich text={p} /></li>)}</ul>
            )}
            <button className="btn block" onClick={next}>Siguiente pregunta aleatoria</button>
          </div>
        )}
      </div>
    </div>
  );
}
