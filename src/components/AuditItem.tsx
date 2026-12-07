import { useState } from 'react';
import type { Audit } from '../types';
import { Icon } from './Icons';
import { Rich } from './Rich';
import { sfx } from '../engine/sound';
import { useStore } from '../store';
import type { ItemProps } from './QuizItem';

export function AuditItem({ audit, report, onNext, nextLabel = 'Continuar' }: ItemProps & { audit: Audit }) {
  const { update } = useStore();
  const lines = audit.evidence.split('\n');
  const [line, setLine] = useState<number | null>(null);
  const [stamp, setStamp] = useState<'approve' | 'reject' | null>(null);
  const [hint, setHint] = useState(false);
  const done = stamp !== null;

  const seal = (v: 'approve' | 'reject') => {
    if (done) return;
    if (v === 'reject' && line === null) {
      setHint(true);
      return;
    }
    setStamp(v);
    sfx.stamp();
    const verdictOk = v === audit.verdict;
    const lineOk = v === 'approve' || audit.badLine === undefined || line === audit.badLine;
    const ok = verdictOk && lineOk;
    update((s) => ({ ...s, stampStats: { ok: s.stampStats.ok + (ok ? 1 : 0), total: s.stampStats.total + 1 } }));
    window.setTimeout(() => (ok ? sfx.ok() : sfx.bad()), 120);
    report(ok);
  };

  const verdictOk = stamp === audit.verdict;
  const lineOk = stamp === 'approve' || audit.badLine === undefined || line === audit.badLine;
  const ok = done && verdictOk && lineOk;

  return (
    <div className="stack">
      <div className="stack-sm">
        <div className="row between">
          <div className="eyebrow">Auditoría · {audit.id}</div>
          <span className="pill">{audit.gate}</span>
        </div>
        <h3>{audit.title}</h3>
        <p className="muted small"><Rich text={audit.context} /></p>
      </div>
      <pre className="code" aria-label="Evidencia">
        {lines.map((l, i) => {
          const cls = ['code-line'];
          if (line === i) cls.push('picked');
          if (done && audit.verdict === 'reject' && audit.badLine === i) cls.push('bad-reveal');
          return (
            <button key={i} type="button" className={cls.join(' ')} disabled={done} onClick={() => { setLine(i); setHint(false); }} aria-pressed={line === i}>
              {l === '' ? ' ' : l}
            </button>
          );
        })}
      </pre>
      {!done && <p className="xs faint">Toca la línea sospechosa antes de rechazar. Si todo está bien, aprueba.</p>}
      {hint && <div className="feedback warn">Marca primero la línea sospechosa en la evidencia para poder rechazar.</div>}
      <div className="stamp-row">
        <button className="stamp approve" onClick={() => seal('approve')} disabled={done}><Icon name="check" /> Aprobar</button>
        <button className="stamp reject" onClick={() => seal('reject')} disabled={done}><Icon name="x" /> Rechazar</button>
      </div>
      {done && (
        <div className="stack-sm pop">
          <div><span className={`stamp-mark ${stamp}`}>{stamp === 'approve' ? 'Aprobado' : 'Rechazado'}</span></div>
          <div className={`feedback ${ok ? 'ok' : 'bad'}`}>
            <strong>{ok ? 'Auditoría correcta. ' : !verdictOk ? `Veredicto incorrecto: debía ${audit.verdict === 'approve' ? 'aprobarse' : 'rechazarse'}. ` : 'Veredicto correcto, pero la línea sospechosa es otra. '}</strong>
            <Rich text={audit.why} />
          </div>
          <button className="btn block" onClick={onNext}>{nextLabel}</button>
        </div>
      )}
    </div>
  );
}
