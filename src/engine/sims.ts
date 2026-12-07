/* Lógica pura y determinista de los simuladores (sin red, sin reloj real). */

export interface Line {
  t: string;
  text: string;
  tone: 'info' | 'ok' | 'warn' | 'bad';
}

/* ---------- Single-Flight Refresh ---------- */

export interface SingleFlightConfig {
  requests: number;
  singleFlight: boolean;
  /** El reintento con T1 vuelve a recibir 401. */
  secondUnauthorized: boolean;
  /** Las respuestas son 403 (sin permiso) en vez de 401. */
  forbidden: boolean;
  /** El usuario hace logout mientras el refresh está en vuelo. */
  logoutDuringRefresh: boolean;
}

export interface SingleFlightResult {
  lines: Line[];
  refreshCount: number;
  session: 'active' | 'logged-out';
  tokensInStore: string;
  verdict: 'ok' | 'bug';
  summary: string;
}

const names = ['A', 'B', 'C', 'D', 'E'];

export function runSingleFlight(cfg: SingleFlightConfig): SingleFlightResult {
  const lines: Line[] = [];
  const n = Math.max(1, Math.min(5, cfg.requests));
  let refreshCount = 0;
  let tokens = 'T0 / R0';
  let session: 'active' | 'logged-out' = 'active';
  const reqs = names.slice(0, n);

  if (cfg.forbidden) {
    reqs.forEach((r, i) => lines.push({ t: `t+${i * 10} ms`, text: `GET /${r} con T0 → 403 Forbidden`, tone: 'warn' }));
    lines.push({ t: 'cliente', text: 'Muestra «sin permiso» sin refresh: 403 no es un problema de autenticación.', tone: 'ok' });
    return { lines, refreshCount: 0, session, tokensInStore: tokens, verdict: 'ok', summary: '403 = autenticado pero sin permiso. Nunca se renueva el token.' };
  }

  reqs.forEach((r, i) => lines.push({ t: `t+${i * 10} ms`, text: `GET /${r} con T0 → 401 Unauthorized`, tone: 'warn' }));

  if (!cfg.singleFlight) {
    reqs.forEach((r, i) => {
      refreshCount += 1;
      if (i === 0) {
        lines.push({ t: 'refresh', text: `Petición ${r}: POST /refresh { R0 } → 200 { T1, R1 }; R0 queda invalidado`, tone: 'info' });
        tokens = 'T1 / R1';
      } else {
        lines.push({ t: 'refresh', text: `Petición ${r}: POST /refresh { R0 } → 401 (R0 de un solo uso, ya invalidado)`, tone: 'bad' });
      }
    });
    session = 'logged-out';
    tokens = '(vacío)';
    lines.push({ t: 'cliente', text: `Un refresh fallido ejecuta clearSession(): se pierde la sesión válida (T1/R1).`, tone: 'bad' });
    return { lines, refreshCount, session, tokensInStore: tokens, verdict: 'bug', summary: `Condición de carrera: ${refreshCount} refresh con un R0 de un solo uso. Usa single-flight.` };
  }

  refreshCount = 1;
  lines.push({ t: 'refresh', text: `Petición ${reqs[0]} crea refreshInFlight y llama POST /refresh { R0 }`, tone: 'info' });
  reqs.slice(1).forEach((r) => lines.push({ t: 'espera', text: `Petición ${r} espera la misma promesa refreshInFlight`, tone: 'info' }));

  if (cfg.logoutDuringRefresh) {
    session = 'logged-out';
    tokens = '(vacío)';
    lines.push({ t: 'usuario', text: 'Logout mientras el refresh está en vuelo: clearSession() y se invalida la promesa.', tone: 'warn' });
    lines.push({ t: 'refresh', text: 'Llega 200 { T1, R1 } tarde → se ignora y NO se reescriben tokens.', tone: 'ok' });
    return { lines, refreshCount, session, tokensInStore: tokens, verdict: 'ok', summary: 'La respuesta tardía no reescribe tokens tras el logout.' };
  }

  lines.push({ t: 'refresh', text: '200 { T1, R1 } → saveNewSession() guarda T1/R1 atómicamente en SecureStore; finally: refreshInFlight = null', tone: 'ok' });
  tokens = 'T1 / R1';

  if (cfg.secondUnauthorized) {
    reqs.forEach((r) => lines.push({ t: 'reintento', text: `Reintento de ${r} con T1 → 401 otra vez`, tone: 'warn' }));
    lines.push({ t: 'cliente', text: 'Segundo 401: no hay segundo refresh. clearSession() y logout (sin bucle).', tone: 'ok' });
    session = 'logged-out';
    tokens = '(vacío)';
    return { lines, refreshCount, session, tokensInStore: tokens, verdict: 'ok', summary: 'Máximo 1 reintento por petición: el segundo 401 cierra sesión sin bucle.' };
  }

  reqs.forEach((r) => lines.push({ t: 'reintento', text: `Reintento de ${r} con T1 → 200 OK`, tone: 'ok' }));
  return { lines, refreshCount, session, tokensInStore: tokens, verdict: 'ok', summary: 'refreshCount = 1: una sola renovación compartida por todas las peticiones.' };
}

/* ---------- Outbox, 409 y reintentos ---------- */

export type OutboxScenarioId = 'rate' | 'timeout-key' | 'timeout-nokey' | 'conflict';

export interface OutboxPolicy {
  stableKey: boolean;
  respectRetryAfter: boolean;
  backoffCap: boolean;
  retry409: boolean;
  markConflict: boolean;
  reconcile: boolean;
}

export interface OutboxScenario {
  id: OutboxScenarioId;
  title: string;
  situation: string;
  goal: string;
  /** Si es true la clave estable no está disponible en este escenario. */
  noKeyAvailable?: boolean;
}

export const OUTBOX_SCENARIOS: OutboxScenario[] = [
  { id: 'rate', title: 'A · GET geocoding → 429', situation: 'El proveedor responde 429 con Retry-After: 800 ms.', goal: 'Espera lo que indica el proveedor y limita los intentos.' },
  { id: 'timeout-key', title: 'B · POST cierre → timeout tras guardar', situation: 'El servidor guardó el cierre pero la respuesta se perdió. Tienes un Idempotency-Key estable y el mismo payload.', goal: 'Reintenta sin duplicar el evento.' },
  { id: 'timeout-nokey', title: 'C · POST cierre sin clave → timeout', situation: 'Mismo timeout, pero el POST salió sin Idempotency-Key estable.', goal: 'No repitas a ciegas: detén y reconcilia.', noKeyAvailable: true },
  { id: 'conflict', title: 'D · Sync con 409 Conflict', situation: 'Operación offline sobre v7; el servidor ya está en v8 y responde 409. Hay 2 operaciones más en la cola.', goal: 'Conserva el conflicto visible y no bloquees el resto de la cola.' },
];

export interface OutboxResult {
  lines: Line[];
  pass: boolean;
  problems: string[];
  serverEvents: number;
  queueBlocked: boolean;
}

export function runOutbox(id: OutboxScenarioId, p: OutboxPolicy): OutboxResult {
  const lines: Line[] = [];
  const problems: string[] = [];
  let serverEvents = 0;
  let queueBlocked = false;
  let pass = false;

  if (id === 'rate') {
    lines.push({ t: 'intento 1', text: 'GET /geocode → 429 Retry-After: 800 ms', tone: 'warn' });
    if (p.respectRetryAfter) {
      lines.push({ t: '+800 ms', text: 'Espera exactamente 800 ms y reintenta', tone: 'info' });
      lines.push({ t: 'intento 2', text: 'GET /geocode → 200 OK', tone: 'ok' });
    } else {
      lines.push({ t: '+100 ms', text: 'Reintenta de inmediato ignorando Retry-After → 429', tone: 'bad' });
      problems.push('Ignoraste Retry-After: sigues golpeando al proveedor.');
      if (p.backoffCap) lines.push({ t: 'intento 3', text: 'Backoff 1.6 s + jitter → 200 OK (llegó tarde por el error previo)', tone: 'warn' });
    }
    if (!p.backoffCap) {
      lines.push({ t: 'sin tope', text: 'Sin tope de intentos: ante fallas repetidas reintentaría indefinidamente.', tone: 'bad' });
      problems.push('Sin tope: el intento 4 debe detener y pasar a fallback.');
    } else {
      lines.push({ t: 'tope', text: 'Backoff exponencial + jitter con tope en el intento 4 (shouldRetry = false).', tone: 'ok' });
    }
    pass = p.respectRetryAfter && p.backoffCap;
  }

  if (id === 'timeout-key' || id === 'timeout-nokey') {
    serverEvents = 1;
    lines.push({ t: 'intento 1', text: 'POST /close → timeout (el servidor SÍ guardó: 1 evento)', tone: 'warn' });
    const hasKey = id === 'timeout-key' ? p.stableKey : false;
    if (hasKey) {
      lines.push({ t: 'intento 2', text: 'Reintenta con la MISMA Idempotency-Key y el mismo payload → el servidor reconoce la clave', tone: 'info' });
      lines.push({ t: 'servidor', text: '200 con el resultado original: sigue habiendo 1 evento', tone: 'ok' });
      pass = true;
    } else if (p.reconcile) {
      lines.push({ t: 'cliente', text: 'Sin clave estable: detiene el reintento y consulta el estado del servidor (reconciliar).', tone: 'ok' });
      lines.push({ t: 'servidor', text: 'GET /incidents/I-9 → ya está cerrada: no se repite el POST', tone: 'ok' });
      pass = true;
    } else {
      serverEvents = 2;
      lines.push({ t: 'intento 2', text: 'Reintenta el POST sin clave estable → el servidor crea otro evento', tone: 'bad' });
      lines.push({ t: 'servidor', text: 'Historial con 2 eventos de cierre: duplicado.', tone: 'bad' });
      problems.push('Un timeout no prueba que no se guardó: sin clave estable hay que reconciliar antes de repetir.');
    }
  }

  if (id === 'conflict') {
    lines.push({ t: 'sync op 1', text: 'POST /start sobre v7 → 409 Conflict (servidor en v8)', tone: 'warn' });
    if (p.retry409) {
      for (let i = 2; i <= 4; i++) lines.push({ t: `reintento ${i}`, text: 'Mismo POST → 409 otra vez', tone: 'bad' });
      lines.push({ t: 'cola', text: 'El bucle bloquea la cola: las operaciones 2 y 3 nunca se envían.', tone: 'bad' });
      queueBlocked = true;
      problems.push('409 no es transitorio: reintentarlo en bucle nunca funciona y bloquea la cola.');
    } else {
      lines.push({ t: 'cliente', text: 'No reintenta. La operación 1 sigue su camino sin bucle.', tone: 'ok' });
    }
    if (p.markConflict) {
      lines.push({ t: 'SQLite', text: 'Marca la operación 1 como conflict (visible en SQLite y UI) y reconcilia con v8', tone: 'ok' });
    } else {
      lines.push({ t: 'cliente', text: 'La operación no queda marcada: se pierde o se sobrescribe en silencio.', tone: 'bad' });
      problems.push('Debes dejar un estado conflict visible; nunca sobrescribir en silencio.');
    }
    if (!p.retry409) {
      lines.push({ t: 'sync op 2-3', text: 'El resto de la cola se envía con normalidad → 200 OK', tone: 'ok' });
    }
    pass = !p.retry409 && p.markConflict;
  }

  return { lines, pass, problems, serverEvents, queueBlocked };
}

/* ---------- planRetry y selectIncidentLocation ---------- */

export type Outcome = 429 | 'timeout' | 500 | 503 | 'invalid-200' | 409;

export interface RetryPlan {
  shouldRetry: boolean;
  waitMs: number;
  reason: string;
}

/** `jitter` en [0, 1) se inyecta para pruebas deterministas. */
export function planRetry(attempt: number, outcome: Outcome, retryAfterMs: number | undefined, jitter = 0): RetryPlan {
  if (outcome === 409 || outcome === 'invalid-200') {
    return { shouldRetry: false, waitMs: 0, reason: 'No es una falla transitoria: no se reintenta.' };
  }
  if (attempt >= 4) return { shouldRetry: false, waitMs: 0, reason: 'Intento 4: detener y pasar a fallback o reconciliación.' };
  if (retryAfterMs !== undefined && retryAfterMs > 0) {
    return { shouldRetry: true, waitMs: retryAfterMs, reason: 'Retry-After válido tiene prioridad.' };
  }
  const base = 800 * 2 ** (attempt - 1);
  return { shouldRetry: true, waitMs: Math.round(base + jitter * 400), reason: 'Backoff exponencial con jitter.' };
}

export type Location = { source: 'provider'; label: string; latitude: number; longitude: number } | { source: 'manual'; label: string };

export function selectIncidentLocation(r: { label?: unknown; latitude?: unknown; longitude?: unknown }, manualLabel: string): Location {
  const okNum = (v: unknown, lim: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= -lim && v <= lim;
  if (typeof r.label === 'string' && r.label.trim() !== '' && okNum(r.latitude, 90) && okNum(r.longitude, 180)) {
    return { source: 'provider', label: r.label, latitude: r.latitude, longitude: r.longitude };
  }
  return { source: 'manual', label: manualLabel };
}
