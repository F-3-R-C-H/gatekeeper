import { useEffect } from 'react';
import { RULEBOOK } from '../data/rulebook';
import { Icon } from './Icons';
import { Rich } from './Rich';

export function RulebookDrawer({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="rule-sheet" role="dialog" aria-modal="true" aria-label="Manual del Auditor" onClick={onClose}>
      <div className="rule-panel stack" onClick={(e) => e.stopPropagation()}>
        <div className="row between">
          <div>
            <div className="eyebrow">Manual del Auditor</div>
            <h2>Reglas del examen</h2>
          </div>
          <button className="btn secondary icon-btn" onClick={onClose} aria-label="Cerrar manual"><Icon name="x" /></button>
        </div>
        {RULEBOOK.map((r) => (
          <details key={r.id} className="card inset">
            <summary><h3>{r.title}</h3></summary>
            <ul className="tight small" style={{ paddingTop: 8 }}>
              {r.lines.map((l, i) => <li key={i}><Rich text={l} /></li>)}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}
