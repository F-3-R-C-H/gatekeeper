import { useState } from 'react';
import type { Quiz } from '../types';
import { Rich } from './Rich';
import { sfx } from '../engine/sound';

export interface ItemProps {
  report: (ok: boolean, weight?: number) => void;
  onNext: () => void;
  nextLabel?: string;
}

const KEYS = ['A', 'B', 'C', 'D'];

export function QuizItem({ quiz, report, onNext, nextLabel = 'Continuar' }: ItemProps & { quiz: Quiz }) {
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  const choose = (i: number) => {
    if (done) return;
    setPicked(i);
    const ok = i === quiz.answer;
    if (ok) sfx.ok(); else sfx.bad();
    report(ok);
  };
  return (
    <div className="stack">
      <div className="stack-sm">
        <div className="eyebrow">{quiz.source}</div>
        <h3 style={{ fontWeight: 500, lineHeight: 1.4 }}><Rich text={quiz.q} /></h3>
      </div>
      <div className="stack-sm" role="group" aria-label="Opciones">
        {quiz.options.map((o, i) => {
          const cls = !done ? '' : i === quiz.answer ? 'right' : i === picked ? 'wrong' : '';
          return (
            <button key={i} className={`opt ${cls}`} onClick={() => choose(i)} disabled={done}>
              <span className="key">{KEYS[i]}</span>
              <span className="txt"><Rich text={o} /></span>
            </button>
          );
        })}
      </div>
      {done && (
        <div className={`feedback ${picked === quiz.answer ? 'ok' : 'bad'} pop`}>
          <strong>{picked === quiz.answer ? 'Correcto. ' : `Incorrecto. La respuesta es ${KEYS[quiz.answer]}. `}</strong>
          <Rich text={quiz.why} />
        </div>
      )}
      {done && <button className="btn block" onClick={onNext}>{nextLabel}</button>}
    </div>
  );
}
