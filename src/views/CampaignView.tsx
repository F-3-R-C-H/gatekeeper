import { useState } from 'react';
import { WORLDS } from '../data/worlds';
import type { Mission } from '../types';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { MissionPlayer } from '../components/MissionPlayer';

function Stars({ n }: { n: number }) {
  return (
    <span className="stars" aria-label={`${n} de 3 estrellas`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? 'on' : ''}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" /></svg></span>
      ))}
    </span>
  );
}

export function CampaignView() {
  const { s } = useStore();
  const [active, setActive] = useState<Mission | null>(null);
  if (active) return <MissionPlayer mission={active} onExit={() => setActive(null)} />;

  const unlocked = (wi: number, mi: number): boolean => {
    if (s.profile.freeAccess) return true;
    const w = WORLDS[wi];
    if (mi > 0) return (s.missions[w.missions[mi - 1].id] ?? 0) > 0;
    if (wi === 0) return true;
    return WORLDS[wi - 1].missions.every((m) => (s.missions[m.id] ?? 0) > 0);
  };

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div className="eyebrow">Modo campaña</div>
        <h1>Incident Desk</h1>
        <p className="muted">Cada misión dura 2 a 3 minutos. Sella APROBAR o RECHAZAR, resuelve los 4 pasos y protege los Quality Gates G1–G4.</p>
        {!s.profile.freeAccess && <p className="xs faint">Desbloqueo progresivo activo. Puedes activar el acceso libre en Ajustes.</p>}
      </div>
      {WORLDS.map((w, wi) => {
        const done = w.missions.filter((m) => (s.missions[m.id] ?? 0) > 0).length;
        return (
          <section key={w.id} className="stack-sm" aria-labelledby={`w-${w.id}`}>
            <div className="world-head">
              <div className="eyebrow">Mundo {wi + 1}</div>
              <div className="row between">
                <h2 id={`w-${w.id}`}>{w.name}</h2>
                <span className="pill num">{done}/{w.missions.length}</span>
              </div>
              <p className="small muted">{w.subtitle}</p>
              <div className="bar"><i style={{ width: `${(done / w.missions.length) * 100}%` }} /></div>
            </div>
            <div className="stack-sm">
              {w.missions.map((m, mi) => {
                const st = s.missions[m.id] ?? 0;
                const open = unlocked(wi, mi);
                return (
                  <button key={m.id} className={`mission ${st > 0 ? 'done' : ''} ${m.boss ? 'boss' : ''}`} disabled={!open} onClick={() => setActive(m)}>
                    <span className="node">{st > 0 ? <Icon name="check" size={18} /> : m.boss ? <Icon name="shield" size={18} /> : mi + 1}</span>
                    <span className="grow">
                      <span style={{ display: 'block', fontWeight: 600 }}>{m.title}</span>
                      <span className="xs muted">{m.boss ? 'Jefe final' : 'Misión'} · {m.items.length} retos {!open && '· bloqueada'}</span>
                    </span>
                    {st > 0 ? <Stars n={st} /> : <Icon name="arrow" size={18} />}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
