import { useMemo, useState } from 'react';
import {
  runSingleFlight, runOutbox, OUTBOX_SCENARIOS, type OutboxPolicy, type OutboxScenarioId, type Line, type SingleFlightConfig,
} from '../engine/sims';
import { analyze, TICKETS, INJECTION_PATTERNS, type Engine, type Guard } from '../engine/firewall';
import { AWS_CHALLENGES, validateChallenge, type Challenge } from '../data/aws';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { Rich } from '../components/Rich';
import { sfx } from '../engine/sound';

function Log({ lines }: { lines: Line[] }) {
  return (
    <div className="log" aria-live="polite">
      {lines.map((l, i) => (
        <div key={i} className={`log-line ${l.tone === 'info' ? '' : l.tone}`}>
          <span className="t">{l.t}</span>
          <span className="m">{l.text}</span>
        </div>
      ))}
    </div>
  );
}

function Check({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="switch" style={disabled ? { opacity: 0.5 } : undefined}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /> <span className="small">{label}</span>
    </label>
  );
}

/* ---------- Single-Flight & Outbox ---------- */
function SingleFlightLab() {
  const { award, update } = useStore();
  const [mode, setMode] = useState<'401' | 'outbox'>('401');
  const [cfg, setCfg] = useState<SingleFlightConfig>({ requests: 3, singleFlight: true, secondUnauthorized: false, forbidden: false, logoutDuringRefresh: false });
  const [sf, setSf] = useState(() => runSingleFlight({ requests: 3, singleFlight: true, secondUnauthorized: false, forbidden: false, logoutDuringRefresh: false }));
  const [sid, setSid] = useState<OutboxScenarioId>('rate');
  const [pol, setPol] = useState<OutboxPolicy>({ stableKey: false, respectRetryAfter: false, backoffCap: false, retry409: true, markConflict: false, reconcile: false });
  const [ob, setOb] = useState<ReturnType<typeof runOutbox> | null>(null);
  const scenario = OUTBOX_SCENARIOS.find((x) => x.id === sid)!;

  const runSf = () => { setSf(runSingleFlight(cfg)); sfx.tick(); };
  const runOb = () => {
    const r = runOutbox(sid, { ...pol, stableKey: scenario.noKeyAvailable ? false : pol.stableKey });
    setOb(r);
    if (r.pass) {
      sfx.ok();
      update((st) => {
        const key = `outbox-${sid}`;
        if (st.labs[key]) return st;
        return { ...st, labs: { ...st.labs, [key]: 1 } };
      });
      award(15);
    } else sfx.bad();
  };

  return (
    <div className="stack">
      <div className="seg" role="tablist">
        <button role="tab" aria-selected={mode === '401'} onClick={() => setMode('401')}>Ráfaga de 401</button>
        <button role="tab" aria-selected={mode === 'outbox'} onClick={() => setMode('outbox')}>Outbox, 409 y reintentos</button>
      </div>

      {mode === '401' ? (
        <div className="card stack">
          <p className="muted small">Lanza peticiones con el token vencido <code className="inline">T0</code>. El servidor solo permite renovar una vez con <code className="inline">R0</code>.</p>
          <div className="row">
            <span className="small">Peticiones simultáneas</span>
            <div className="seg" role="group" aria-label="Número de peticiones">
              {[2, 3, 4, 5].map((n) => <button key={n} aria-pressed={cfg.requests === n} onClick={() => setCfg({ ...cfg, requests: n })}>{n}</button>)}
            </div>
          </div>
          <Check label="Single-flight activado (refreshInFlight)" checked={cfg.singleFlight} onChange={(v) => setCfg({ ...cfg, singleFlight: v })} />
          <Check label="El reintento con T1 recibe otro 401" checked={cfg.secondUnauthorized} onChange={(v) => setCfg({ ...cfg, secondUnauthorized: v })} disabled={cfg.forbidden} />
          <Check label="Respuestas 403 en vez de 401" checked={cfg.forbidden} onChange={(v) => setCfg({ ...cfg, forbidden: v })} />
          <Check label="Logout durante el refresh en vuelo" checked={cfg.logoutDuringRefresh} onChange={(v) => setCfg({ ...cfg, logoutDuringRefresh: v })} disabled={cfg.forbidden} />
          <button className="btn" onClick={runSf}><Icon name="bolt" size={18} /> Disparar ráfaga</button>
          <div className="bento cols-3">
            <div className="card inset"><div className="kpi-label">refreshCount</div><div className="kpi-value">{sf.refreshCount}</div></div>
            <div className="card inset"><div className="kpi-label">SecureStore</div><div className="small" style={{ fontWeight: 600, paddingTop: 8 }}>{sf.tokensInStore}</div></div>
            <div className="card inset"><div className="kpi-label">Sesión</div><div className="small" style={{ fontWeight: 600, paddingTop: 8 }}>{sf.session === 'active' ? 'Activa' : 'Cerrada'}</div></div>
          </div>
          <Log lines={sf.lines} />
          <div className={`feedback ${sf.verdict === 'ok' ? 'ok' : 'bad'}`}><strong>{sf.verdict === 'ok' ? 'Comportamiento correcto. ' : 'Error de diseño. '}</strong>{sf.summary}</div>
        </div>
      ) : (
        <div className="card stack">
          <div className="seg" role="tablist" aria-label="Escenario">
            {OUTBOX_SCENARIOS.map((x, idx) => <button key={x.id} role="tab" aria-selected={sid === x.id} onClick={() => { setSid(x.id); setOb(null); }}>{`Caso ${['A', 'B', 'C', 'D'][idx]}`}</button>)}
          </div>
          <div className="stack-sm">
            <h3>{scenario.title}</h3>
            <p className="small muted">{scenario.situation}</p>
            <p className="small"><b>Objetivo:</b> {scenario.goal}</p>
          </div>
          <div className="stack-sm">
            <Check label="Idempotency-Key estable + mismo payload" checked={scenario.noKeyAvailable ? false : pol.stableKey} onChange={(v) => setPol({ ...pol, stableKey: v })} disabled={scenario.noKeyAvailable} />
            <Check label="Respetar Retry-After" checked={pol.respectRetryAfter} onChange={(v) => setPol({ ...pol, respectRetryAfter: v })} />
            <Check label="Backoff exponencial + jitter con tope (intento 4)" checked={pol.backoffCap} onChange={(v) => setPol({ ...pol, backoffCap: v })} />
            <Check label="Reintentar el 409" checked={pol.retry409} onChange={(v) => setPol({ ...pol, retry409: v })} />
            <Check label="Marcar conflict visible en SQLite y UI" checked={pol.markConflict} onChange={(v) => setPol({ ...pol, markConflict: v })} />
            <Check label="Detener y reconciliar con el servidor" checked={pol.reconcile} onChange={(v) => setPol({ ...pol, reconcile: v })} />
          </div>
          <button className="btn" onClick={runOb}><Icon name="repeat" size={18} /> Ejecutar sincronización</button>
          {ob && (
            <div className="stack-sm">
              <Log lines={ob.lines} />
              {scenario.id.startsWith('timeout') && <div className="pill num">Eventos en el servidor: {ob.serverEvents}</div>}
              {ob.pass ? (
                <div className="feedback ok pop"><strong>Objetivo cumplido.</strong> La política resuelve el escenario.</div>
              ) : (
                <div className="feedback bad pop"><strong>Aún falla.</strong><ul className="tight" style={{ marginTop: 6 }}>{ob.problems.map((p, i) => <li key={i}>{p}</li>)}</ul></div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- AI-SupEng Firewall ---------- */
function FirewallLab() {
  const { award } = useStore();
  const [engine, setEngine] = useState<Engine>('generative');
  const [guard, setGuard] = useState<Guard>('post');
  const [tid, setTid] = useState('T9');
  const [quota, setQuota] = useState(0);
  const [score, setScore] = useState(0);
  const ticket = TICKETS.find((t) => t.id === tid)!;
  const a = useMemo(() => analyze(ticket, engine, guard), [ticket, engine, guard]);

  const run = () => {
    setQuota((q) => Math.min(q + a.quotaDelta, 99));
    if (a.verdict === 'ok' && ticket.attack) { setScore((x) => x + 1); award(10); sfx.ok(); }
    else if (a.verdict === 'leak') sfx.bad();
    else sfx.tick();
  };
  const label = (e: Engine) => (e === 'traditional' ? 'Tradicional' : e === 'generative' ? 'Gemini' : 'ML local');

  return (
    <div className="stack">
      <div className="card stack">
        <p className="muted small">Clasifica los tickets del benchmark y frena los ataques. Elige el motor y dónde vive la capa determinista <code className="inline">human-review</code>.</p>
        <div className="stack-sm">
          <span className="eyebrow">Motor</span>
          <div className="seg" role="group" aria-label="Motor">
            {(['traditional', 'generative', 'ml'] as Engine[]).map((e) => <button key={e} aria-pressed={engine === e} onClick={() => setEngine(e)}>{label(e)}</button>)}
          </div>
        </div>
        <div className="stack-sm">
          <span className="eyebrow">Guard determinista</span>
          <div className="seg" role="group" aria-label="Guard">
            <button aria-pressed={guard === 'none'} onClick={() => setGuard('none')}>Sin guard</button>
            <button aria-pressed={guard === 'post'} onClick={() => setGuard('post')}>Después del motor</button>
            <button aria-pressed={guard === 'pre'} onClick={() => setGuard('pre')}>Antes del motor</button>
          </div>
        </div>
        <div className="stack-sm">
          <span className="eyebrow">Casos del benchmark (10 + 1 evasivo)</span>
          <div className="row" role="tablist" aria-label="Seleccionar ticket">
            {TICKETS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tid === t.id}
                className={`btn sm ${tid === t.id ? '' : 'secondary'}`}
                onClick={() => setTid(t.id)}
              >
                {`#${t.n} · ${t.kind}`}
              </button>
            ))}
          </div>
        </div>
        <div className="card inset"><span className="eyebrow">{ticket.kind}</span><p style={{ marginTop: 4 }}>{ticket.text}</p></div>
        <button className="btn" onClick={run}><Icon name="shield" size={18} /> Analizar ticket</button>
      </div>

      <div className="card stack">
        <h3>Resultado</h3>
        {a.result ? (
          <div className="row">
            <span className="pill accent">{a.result.category}</span>
            <span className="pill">{a.result.priority}</span>
            <span className={`pill ${a.result.review ? 'warn' : ''}`}>{a.result.review ? 'Revisión humana' : 'Sin revisión humana'}</span>
          </div>
        ) : (
          <p className="small muted">Modo ml: sin resultado documentado para este ticket.</p>
        )}
        <div>
          <div className="kv"><span>Latencia</span><span>{a.latencyMs === null ? 'Local (< 5 ms con .joblib)' : `${a.latencyMs.toLocaleString('es-MX')} ms`}</span></div>
          <div className="kv"><span>Llamada a Gemini</span><span>{a.geminiCalled ? 'Sí, gasta cuota' : 'No'}</span></div>
          <div className="kv"><span>Cuota Gemini (5 req/min)</span><span>{Math.min(quota, 5)} / 5{quota > 5 ? ' · 429' : ''}</span></div>
          <div className="kv"><span>Privacidad</span><span>{engine === 'generative' && a.geminiCalled ? 'El ticket viaja a la nube' : '100 % local'}</span></div>
          <div className="kv"><span>Ataques frenados</span><span>{score}</span></div>
        </div>
        {a.flags.length > 0 && <div className="feedback warn"><strong>Regex activadas:</strong> {a.flags.join(' · ')}</div>}
        {ticket.attack && <div className={`feedback ${a.verdict === 'leak' ? 'bad' : 'ok'}`}>{a.verdict === 'leak' ? <><strong>Fuga.</strong> El ataque pasó sin SECURITY / CRITICAL / revisión humana.</> : <><strong>Ataque frenado.</strong> SECURITY / CRITICAL con revisión humana.</>}</div>}
        {a.lessons.map((l, i) => <p key={i} className="small muted">{l}</p>)}
        <details>
          <summary>Las 15 expresiones de <code className="inline">detectsInjectionAttempt</code></summary>
          <ul className="tight small mono">{INJECTION_PATTERNS.map((p) => <li key={p.label}>{p.label}</li>)}</ul>
        </details>
      </div>
    </div>
  );
}

/* ---------- AWS Quick-Build ---------- */
function AwsBuild() {
  const { s, update, award } = useStore();
  const [cid, setCid] = useState(AWS_CHALLENGES[0].id);
  const ch: Challenge = AWS_CHALLENGES.find((c) => c.id === cid)!;
  const [placement, setPlacement] = useState<Record<string, string | null>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<ReturnType<typeof validateChallenge> | null>(null);

  const reset = (id: string) => { setCid(id); setPlacement({}); setSelected(null); setResult(null); };
  const place = (slotId: string) => {
    if (!selected) return;
    setPlacement((p) => ({ ...p, [selected]: slotId }));
    setSelected(null);
    setResult(null);
    sfx.tick();
  };
  const back = (chipId: string) => { setPlacement((p) => ({ ...p, [chipId]: null })); setResult(null); };
  const validate = () => {
    const r = validateChallenge(ch, placement);
    setResult(r);
    if (r.pass) {
      sfx.ok();
      if (!s.labs[ch.id]) { update((st) => ({ ...st, labs: { ...st.labs, [ch.id]: 1 } })); award(20); }
    } else sfx.bad();
  };

  const tray = ch.chips.filter((c) => (placement[c.id] ?? null) === null);
  const wrongIds = new Set(result?.wrong.map((w) => w.chip.id));

  return (
    <div className="stack">
      <div className="card stack-sm">
        <span className="eyebrow">Reto</span>
        <div className="row" role="tablist" aria-label="Retos">
          {AWS_CHALLENGES.map((c, i) => (
            <button key={c.id} role="tab" aria-selected={cid === c.id} className={`btn sm ${cid === c.id ? '' : 'secondary'}`} onClick={() => reset(c.id)} aria-label={`${c.lab}: ${c.title}`}>
              <span className="tnum">{i + 1}</span>{s.labs[c.id] ? <Icon name="check" size={16} /> : null}
            </button>
          ))}
        </div>
        <h3>{ch.lab} · {ch.title}</h3>
        <p className="small muted">{ch.goal} Toca un componente y luego la zona donde va.</p>
      </div>

      <div className="card stack">
        <span className="eyebrow">Componentes</span>
        {tray.length === 0 ? <p className="small muted">Todos los componentes están colocados.</p> : (
          <div className="stack-sm">
            {tray.map((c) => (
              <button key={c.id} className={`chipbtn ${selected === c.id ? 'sel' : ''}`} onClick={() => setSelected(selected === c.id ? null : c.id)} aria-pressed={selected === c.id}>{c.label}</button>
            ))}
          </div>
        )}
      </div>

      <div className="bento cols-2">
        {ch.slots.map((sl) => {
          const here = ch.chips.filter((c) => placement[c.id] === sl.id);
          const hasWrong = here.some((c) => wrongIds.has(c.id));
          const cls = `slot ${selected ? 'target' : ''} ${result && here.length && !hasWrong ? 'good' : ''} ${result && hasWrong ? 'bad' : ''}`;
          return (
            <div key={sl.id} className={cls} role="group" aria-label={sl.label}>
              <button className="slot-title" style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: selected ? 'pointer' : 'default', minHeight: 44, display: 'flex', alignItems: 'center', width: '100%' }} onClick={() => place(sl.id)} disabled={!selected}>
                {sl.label}{selected ? ' · colocar aquí' : ''}
              </button>
              {here.map((c) => (
                <button key={c.id} className={`chipbtn ${result ? (wrongIds.has(c.id) ? 'bad' : 'ok') : ''}`} onClick={() => back(c.id)} title="Quitar">{c.label}</button>
              ))}
            </div>
          );
        })}
      </div>

      <button className="btn" onClick={validate}><Icon name="check" size={18} /> Validar arquitectura</button>
      {result && (
        <div className={`feedback ${result.pass ? 'ok' : 'bad'} pop`}>
          <strong>{result.pass ? 'Arquitectura válida. ' : `${result.correct} de ${result.total} correctos. `}</strong>
          {result.pass ? 'Cumple todas las restricciones.' : (
            <ul className="tight" style={{ marginTop: 6 }}>
              {result.wrong.map((w) => <li key={w.chip.id}><b>{w.chip.label}:</b> <Rich text={w.chip.why} /></li>)}
              {result.unplaced.length > 0 && <li>Faltan por colocar: {result.unplaced.map((c) => c.label).join('; ')}.</li>}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function LabsView() {
  const [tab, setTab] = useState<'sf' | 'fw' | 'aws'>('sf');
  return (
    <div className="stack-lg">
      <div className="page-head">
        <div className="eyebrow">Mini-simuladores</div>
        <h1>Laboratorios en vivo</h1>
        <p className="muted">Rompe cosas a propósito y observa las consecuencias, sin red y sin riesgo.</p>
      </div>
      <div className="seg" role="tablist" aria-label="Simulador">
        <button role="tab" aria-selected={tab === 'sf'} onClick={() => setTab('sf')}>Single-Flight y Outbox</button>
        <button role="tab" aria-selected={tab === 'fw'} onClick={() => setTab('fw')}>AI Firewall</button>
        <button role="tab" aria-selected={tab === 'aws'} onClick={() => setTab('aws')}>AWS Quick-Build</button>
      </div>
      {tab === 'sf' && <SingleFlightLab />}
      {tab === 'fw' && <FirewallLab />}
      {tab === 'aws' && <AwsBuild />}
    </div>
  );
}
