import { useEffect, useMemo, useState } from 'react';
import {
  ALL_FINAL_CASES,
  CUADERNILLO_A,
  EXAM_VARIANTS,
  type FinalExamCase,
  type FinalSubQuestion,
} from '../data/finalExam';
import {
  EXAM_GLOSSARY,
  EXAM_GLOSSARY_CAT_LABEL,
  type ExamGlossaryCat,
} from '../data/examGlossary';
import { shuffle } from '../engine/grader';
import { sfx } from '../engine/sound';
import { useStore } from '../store';
import { Icon } from '../components/Icons';
import { Rich } from '../components/Rich';
import type { Topic } from '../types';

const KEYS = ['A', 'B', 'C'] as const;

interface MappedOption {
  text: string;
  origIndex: 0 | 1 | 2;
}

function SubQuestionCard({
  q,
  topic,
  shuffleOn,
  resetSeed,
}: {
  q: FinalSubQuestion;
  topic: Topic;
  shuffleOn: boolean;
  resetSeed: number;
}) {
  const { update, award } = useStore();
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    setPicked(null);
  }, [q.id, shuffleOn, resetSeed]);

  const mapped: MappedOption[] = useMemo(() => {
    const base: MappedOption[] = [
      { text: q.options[0], origIndex: 0 },
      { text: q.options[1], origIndex: 1 },
      { text: q.options[2], origIndex: 2 },
    ];
    return shuffleOn ? shuffle(base) : base;
  }, [q, shuffleOn, resetSeed]);

  const rightPos = mapped.findIndex((m) => m.origIndex === q.answer);
  const done = picked !== null;
  const isCorrect = done && picked === rightPos;

  const choose = (pos: number) => {
    if (done) return;
    setPicked(pos);
    const ok = pos === rightPos;
    if (ok) sfx.ok();
    else sfx.bad();
    award(ok ? q.points * 3 : 0, topic, ok);
    update((st) => ({
      ...st,
      finalExam: {
        ...st.finalExam,
        answered: { ...st.finalExam.answered, [q.id]: ok },
      },
    }));
  };

  return (
    <div className="card inset stack">
      <div className="row between">
        <span className="eyebrow">Inciso {q.label}</span>
        <span className="pill num">{q.points} pts</span>
      </div>
      <h3 style={{ fontWeight: 500, lineHeight: 1.4 }}>
        <Rich text={q.prompt} />
      </h3>
      <div className="stack-sm" role="group" aria-label={`Opciones inciso ${q.label}`}>
        {mapped.map((m, pos) => {
          const cls = !done ? '' : pos === rightPos ? 'right' : pos === picked ? 'wrong' : '';
          return (
            <button key={m.origIndex} className={`opt ${cls}`} onClick={() => choose(pos)} disabled={done}>
              <span className="key">{KEYS[pos]}</span>
              <span className="txt">
                <Rich text={m.text} />
              </span>
            </button>
          );
        })}
      </div>

      {done && (
        <div className="stack-sm pop">
          <div className={`feedback ${isCorrect ? 'ok' : 'bad'}`}>
            <strong>
              {isCorrect ? 'Correcto. ' : `Incorrecto. La opción ganadora es ${KEYS[rightPos]}. `}
            </strong>
            <Rich text={q.whyRight} />
          </div>
          <div className="card flat stack-sm">
            <div className="eyebrow">Por qué fallan las otras opciones</div>
            {mapped.map((m, pos) =>
              m.origIndex === q.answer ? null : (
                <p key={m.origIndex} className="small muted">
                  <b>Opción {KEYS[pos]}:</b> <Rich text={q.whyWrong[m.origIndex]} />
                </p>
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CaseWorkbench({
  cases,
  shuffleOn,
  onOpenGuide,
}: {
  cases: FinalExamCase[];
  shuffleOn: boolean;
  onOpenGuide: (caseId: string) => void;
}) {
  const { s, update } = useStore();
  const [selectedId, setSelectedId] = useState<string>(cases[0].id);
  const [resetSeed, setResetSeed] = useState(0);

  useEffect(() => {
    if (!cases.some((c) => c.id === selectedId)) {
      setSelectedId(cases[0].id);
    }
  }, [cases, selectedId]);

  const current = cases.find((c) => c.id === selectedId) ?? cases[0];
  const currentIdx = cases.findIndex((c) => c.id === current.id);

  const totalPts = cases.reduce((acc, c) => acc + c.totalPoints, 0);
  const earnedPts = cases.reduce(
    (acc, c) =>
      acc +
      c.questions.reduce((sum, q) => sum + (s.finalExam.answered[q.id] ? q.points : 0), 0),
    0,
  );
  const totalSubs = cases.length * 2;
  const solvedSubs = cases.reduce(
    (acc, c) => acc + c.questions.filter((q) => s.finalExam.answered[q.id]).length,
    0,
  );

  const resetCurrentSet = () => {
    const ids = new Set(cases.flatMap((c) => c.questions.map((q) => q.id)));
    update((st) => {
      const next = { ...st.finalExam.answered };
      ids.forEach((id) => delete next[id]);
      return { ...st, finalExam: { ...st.finalExam, answered: next } };
    });
    setResetSeed((n) => n + 1);
  };

  return (
    <div className="stack">
      <div className="card flat stack-sm">
        <div className="row between">
          <div className="row">
            <span className="pill accent num">
              Puntaje: {earnedPts} / {totalPts} pts
            </span>
            <span className="pill num">
              Incisos correctos: {solvedSubs} / {totalSubs}
            </span>
          </div>
          <button className="btn secondary sm" onClick={resetCurrentSet}>
            <Icon name="repeat" size={16} /> Reiniciar sección
          </button>
        </div>
        <div className="bar">
          <i style={{ width: `${(earnedPts / Math.max(1, totalPts)) * 100}%` }} />
        </div>
      </div>

      <div className="case-jumper" role="tablist" aria-label="Seleccionar caso">
        {cases.map((c) => {
          const bothOk = c.questions.every((q) => s.finalExam.answered[q.id]);
          return (
            <button
              key={c.id}
              role="tab"
              aria-selected={c.id === current.id}
              aria-pressed={c.id === current.id}
              className={`case-pill ${bothOk ? 'done' : ''}`}
              onClick={() => setSelectedId(c.id)}
            >
              <span>{c.code}</span>
              {bothOk && <Icon name="check" size={15} />}
            </button>
          );
        })}
      </div>

      <article className="card stack" key={current.id}>
        <div className="row between">
          <div className="eyebrow">{current.block}</div>
          <div className="row">
            {current.isProfessorRealVariant && <span className="pill warn">Variante real del profe</span>}
            <span className="pill num">{current.totalPoints} pts</span>
          </div>
        </div>
        <h2>{current.title}</h2>
        <p className="muted">
          <Rich text={current.statement} />
        </p>

        {current.trace && (
          <pre className="code" aria-label="Traza o evidencia del caso">
            {current.trace.split('\n').map((line, idx) => (
              <span key={idx} className="code-line">
                {line === '' ? ' ' : line}
              </span>
            ))}
          </pre>
        )}

        {current.table && (
          <div className="table-wrap">
            <table className="exam-table">
              <thead>
                <tr>
                  {current.table.headers.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {current.table.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((cell, ci) => (
                      <td key={ci}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <SubQuestionCard
          q={current.questions[0]}
          topic={current.topic}
          shuffleOn={shuffleOn}
          resetSeed={resetSeed}
        />
        <SubQuestionCard
          q={current.questions[1]}
          topic={current.topic}
          shuffleOn={shuffleOn}
          resetSeed={resetSeed}
        />

        <div className="feedback ok">
          <strong>Frase lista para la defensa oral: </strong>
          <Rich text={current.guide.oralScript} />
        </div>

        <div className="row">
          <button
            className="btn secondary grow"
            onClick={() => onOpenGuide(current.id)}
          >
            <Icon name="book" size={18} /> Ver explicación profunda y practicar 30s
          </button>
        </div>

        <div className="row">
          <button
            className="btn secondary grow"
            disabled={currentIdx <= 0}
            onClick={() => setSelectedId(cases[currentIdx - 1].id)}
          >
            <Icon name="back" size={18} /> Caso anterior
          </button>
          <button
            className="btn grow"
            disabled={currentIdx >= cases.length - 1}
            onClick={() => setSelectedId(cases[currentIdx + 1].id)}
          >
            Siguiente caso <Icon name="arrow" size={18} />
          </button>
        </div>
      </article>
    </div>
  );
}

function DeepGuideCard({ c, autoFocus }: { c: FinalExamCase; autoFocus: boolean }) {
  const { s, update, award } = useStore();
  const [oralMode, setOralMode] = useState<'off' | 'speaking' | 'check'>('off');
  const [seconds, setSeconds] = useState(30);
  const [checked, setChecked] = useState<number[]>([]);
  const practiced = Boolean(s.finalExam.oralPracticed[c.id]);

  useEffect(() => {
    if (oralMode !== 'speaking') return;
    const id = window.setInterval(() => {
      setSeconds((t) => {
        if (t <= 1) {
          setOralMode('check');
          sfx.tick();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [oralMode]);

  const startPractice = () => {
    setSeconds(30);
    setChecked([]);
    setOralMode('speaking');
    sfx.tick();
  };

  const togglePoint = (idx: number) => {
    setChecked((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  };

  const finishOral = () => {
    const ok = checked.length >= Math.ceil(c.guide.oralChecklist.length * 0.66);
    if (ok) {
      sfx.ok();
      if (!practiced) award(15, c.topic, true);
      update((st) => ({
        ...st,
        finalExam: {
          ...st.finalExam,
          oralPracticed: { ...st.finalExam.oralPracticed, [c.id]: true },
        },
      }));
    } else {
      sfx.bad();
    }
    setOralMode('off');
  };

  return (
    <article
      id={`guide-${c.id}`}
      className="card stack"
      style={autoFocus ? { borderColor: 'var(--accent)' } : undefined}
    >
      <div className="row between">
        <div>
          <div className="eyebrow">
            {c.code} · {c.block}
          </div>
          <h3>{c.title}</h3>
        </div>
        <div className="row">
          {c.isProfessorRealVariant && <span className="pill warn">Variante real</span>}
          {practiced && <span className="pill ok">Defensa 30s lista</span>}
        </div>
      </div>

      {oralMode === 'off' ? (
        <>
          {c.trace && (
            <pre className="code">
              {c.trace.split('\n').map((l, i) => (
                <span key={i} className="code-line">
                  {l === '' ? ' ' : l}
                </span>
              ))}
            </pre>
          )}

          <div className="stack-sm">
            <div className="eyebrow">1 · Qué está pasando paso a paso</div>
            <ul className="tight small">
              {c.guide.stepByStep.map((line, i) => (
                <li key={i}>
                  <Rich text={line} />
                </li>
              ))}
            </ul>
          </div>

          <div className="bento cols-2">
            <div className="card inset stack-sm">
              <div className="eyebrow">2 · Finalidad de la pregunta</div>
              <p className="small">
                <Rich text={c.guide.purpose} />
              </p>
            </div>
            <div className="card inset stack-sm">
              <div className="eyebrow">3 · Qué debes entender sí o sí</div>
              <p className="small">
                <Rich text={c.guide.mustUnderstand} />
              </p>
            </div>
          </div>

          <div className="feedback warn">
            <strong>Palabra o idea trampa a evitar: </strong>
            <Rich text={c.guide.trapAlert} />
          </div>

          <div className="feedback ok">
            <strong>Cómo responderle al profesor (20 s): </strong>
            <Rich text={c.guide.oralScript} />
          </div>

          <button className="btn secondary" onClick={startPractice}>
            <Icon name="mic" size={18} /> Practicar en voz alta (30s)
          </button>
        </>
      ) : oralMode === 'speaking' ? (
        <div className="stack pop">
          <div className="row between">
            <span className="pill warn">Notas ocultas · Responde en voz alta</span>
            <span className={`timer ${seconds <= 8 ? 'low' : ''}`} style={{ fontSize: '1.75rem' }}>
              00:{String(seconds).padStart(2, '0')}
            </span>
          </div>
          <div className="card inset stack-sm">
            <div className="eyebrow">Pregunta directa del profesor</div>
            <p style={{ fontWeight: 500 }}>
              <Rich text={c.guide.oralQuestion} />
            </p>
          </div>
          <div className="row">
            <button className="btn secondary grow" onClick={() => setOralMode('off')}>
              Cancelar y ver notas
            </button>
            <button className="btn grow" onClick={() => setOralMode('check')}>
              Terminé de explicar
            </button>
          </div>
        </div>
      ) : (
        <div className="stack pop">
          <p className="small muted">Marca con honestidad qué puntos clave mencionaste en voz alta:</p>
          <div className="stack-sm">
            {c.guide.oralChecklist.map((pt, idx) => (
              <label key={idx} className="opt" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checked.includes(idx)}
                  onChange={() => togglePoint(idx)}
                  style={{ width: 20, height: 20, marginTop: 2, accentColor: 'var(--accent)', flex: 'none' }}
                />
                <span className="txt">
                  <Rich text={pt} />
                </span>
              </label>
            ))}
          </div>
          <div className="feedback ok">
            <strong>Respuesta modelo: </strong>
            <Rich text={c.guide.oralScript} />
          </div>
          <button className="btn block" onClick={finishOral}>
            Guardar práctica y volver a la ficha
          </button>
        </div>
      )}
    </article>
  );
}

function ExamGlossaryTab() {
  const { s, update, award } = useStore();
  const [view, setView] = useState<'cards' | 'list'>('cards');
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<'all' | ExamGlossaryCat>('all');
  const [onlyPending, setOnlyPending] = useState(false);
  const [deckOrder, setDeckOrder] = useState<string[]>(() => EXAM_GLOSSARY.map((t) => t.id));
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const mastery = s.finalExam.glossaryMastery ?? {};
  const cats: ExamGlossaryCat[] = ['notacion', 'http', 'ci-arch', 'session-offline', 'aws-ai'];

  const byId = useMemo(
    () => Object.fromEntries(EXAM_GLOSSARY.map((t) => [t.id, t])),
    [],
  );

  const deck = useMemo(() => {
    return deckOrder
      .map((id) => byId[id])
      .filter((item) => {
        if (!item) return false;
        if (cat !== 'all' && item.cat !== cat) return false;
        if (onlyPending && mastery[item.id] === 'mastered') return false;
        return true;
      });
  }, [deckOrder, byId, cat, onlyPending, mastery]);

  const safeIdx = deck.length > 0 ? Math.min(idx, deck.length - 1) : 0;
  const currentCard = deck[safeIdx];

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXAM_GLOSSARY.filter((item) => {
      if (cat !== 'all' && item.cat !== cat) return false;
      if (!q) return true;
      return `${item.term} ${item.meaning} ${item.where} ${item.oralPhrase}`.toLowerCase().includes(q);
    });
  }, [query, cat]);

  const stats = useMemo(() => {
    let masteredCount = 0;
    let doubtCount = 0;
    let failCount = 0;
    for (const t of EXAM_GLOSSARY) {
      const m = mastery[t.id];
      if (m === 'mastered') masteredCount += 1;
      else if (m === 'doubt') doubtCount += 1;
      else if (m === 'fail') failCount += 1;
    }
    return { masteredCount, doubtCount, failCount };
  }, [mastery]);

  const shuffleDeck = () => {
    setDeckOrder(shuffle(EXAM_GLOSSARY.map((t) => t.id)));
    setIdx(0);
    setFlipped(false);
    sfx.tick();
  };

  const gradeCard = (grade: 'fail' | 'doubt' | 'mastered') => {
    if (!currentCard) return;
    update((st) => ({
      ...st,
      finalExam: {
        ...st.finalExam,
        glossaryMastery: { ...(st.finalExam.glossaryMastery ?? {}), [currentCard.id]: grade },
      },
    }));
    if (grade === 'mastered') {
      sfx.ok();
      award(5);
    } else if (grade === 'doubt') {
      sfx.tick();
      award(2);
    } else {
      sfx.bad();
      // Si falla, la manda unos lugares adelante para repasarla pronto en la misma sesión.
      setDeckOrder((prev) => {
        const without = prev.filter((id) => id !== currentCard.id);
        const target = Math.min(without.length, safeIdx + 3);
        without.splice(target, 0, currentCard.id);
        return without;
      });
    }
    setFlipped(false);
    if (!onlyPending || grade !== 'mastered') {
      setIdx((i) => (deck.length > 0 ? (i + 1) % deck.length : 0));
    }
  };

  const resetProgress = () => {
    update((st) => ({
      ...st,
      finalExam: { ...st.finalExam, glossaryMastery: {} },
    }));
    setIdx(0);
    setFlipped(false);
  };

  const statusPill = (id: string) => {
    const m = mastery[id];
    if (m === 'mastered') return <span className="pill ok">Dominada</span>;
    if (m === 'doubt') return <span className="pill warn">Con duda</span>;
    if (m === 'fail') return <span className="pill bad">Repasar</span>;
    return <span className="pill">Nueva</span>;
  };

  return (
    <div className="stack">
      <div className="row between">
        <div className="seg" role="tablist" aria-label="Vista del glosario">
          <button
            role="tab"
            aria-selected={view === 'cards'}
            onClick={() => {
              setView('cards');
              setFlipped(false);
            }}
          >
            Flashcards ({EXAM_GLOSSARY.length})
          </button>
          <button role="tab" aria-selected={view === 'list'} onClick={() => setView('list')}>
            Lista buscable
          </button>
        </div>

        <div className="row">
          <span className="pill ok num">Dominadas {stats.masteredCount}/{EXAM_GLOSSARY.length}</span>
          {stats.failCount > 0 && <span className="pill bad num">Repasar {stats.failCount}</span>}
          {stats.doubtCount > 0 && <span className="pill warn num">Duda {stats.doubtCount}</span>}
        </div>
      </div>

      <div className="seg" role="group" aria-label="Filtrar categoría del glosario">
        <button
          aria-pressed={cat === 'all'}
          onClick={() => {
            setCat('all');
            setIdx(0);
            setFlipped(false);
          }}
        >
          Todos ({EXAM_GLOSSARY.length})
        </button>
        {cats.map((c) => {
          const count = EXAM_GLOSSARY.filter((t) => t.cat === c).length;
          return (
            <button
              key={c}
              aria-pressed={cat === c}
              onClick={() => {
                setCat(c);
                setIdx(0);
                setFlipped(false);
              }}
            >
              {EXAM_GLOSSARY_CAT_LABEL[c]} ({count})
            </button>
          );
        })}
      </div>

      {view === 'cards' ? (
        <div className="stack">
          <div className="row between">
            <label className="switch">
              <input
                type="checkbox"
                checked={onlyPending}
                onChange={(e) => {
                  setOnlyPending(e.target.checked);
                  setIdx(0);
                  setFlipped(false);
                }}
              />
              <span className="small">Solo pendientes / repasar</span>
            </label>
            <div className="row">
              <button className="btn secondary sm" onClick={shuffleDeck}>
                <Icon name="repeat" size={16} /> Barajar
              </button>
              {stats.masteredCount + stats.doubtCount + stats.failCount > 0 && (
                <button className="btn ghost sm" onClick={resetProgress}>
                  Reiniciar
                </button>
              )}
            </div>
          </div>

          {!currentCard ? (
            <div className="card stack">
              <h2>Todas dominadas en este filtro</h2>
              <p className="muted small">
                Ya marcaste como dominadas todas las flashcards de esta categoría. Puedes desactivar «Solo pendientes» o reiniciar para repasar otra vez.
              </p>
              <button className="btn secondary" onClick={() => setOnlyPending(false)}>
                Ver todas las tarjetas
              </button>
            </div>
          ) : (
            <div className="stack">
              <div className="row between">
                <span className="pill num">
                  Tarjeta {safeIdx + 1} / {deck.length}
                </span>
                <div className="row">
                  {statusPill(currentCard.id)}
                  <span className="pill">{EXAM_GLOSSARY_CAT_LABEL[currentCard.cat]}</span>
                </div>
              </div>

              <div className="bar">
                <i style={{ width: `${((safeIdx + 1) / deck.length) * 100}%` }} />
              </div>

              <button
                type="button"
                className="card flash"
                onClick={() => setFlipped((f) => !f)}
                aria-label={flipped ? 'Mostrar término' : 'Voltear tarjeta para ver significado'}
              >
                {!flipped ? (
                  <>
                    <span className="eyebrow">{currentCard.where}</span>
                    <h2>{currentCard.term}</h2>
                    <span className="xs faint">Toca la tarjeta para ver significado y frase de defensa oral</span>
                  </>
                ) : (
                  <div className="stack" style={{ width: '100%', textAlign: 'left' }}>
                    <div className="eyebrow">{currentCard.term}</div>
                    <p style={{ fontSize: '1.0625rem' }}>
                      <Rich text={currentCard.meaning} />
                    </p>
                    <div className="feedback ok small">
                      <strong>Para decirle al profe: </strong>
                      <Rich text={currentCard.oralPhrase} />
                    </div>
                  </div>
                )}
              </button>

              {flipped ? (
                <div className="grade-row">
                  <button className="btn danger" onClick={() => gradeCard('fail')}>
                    No la sabía
                  </button>
                  <button className="btn secondary" onClick={() => gradeCard('doubt')}>
                    Con duda
                  </button>
                  <button className="btn ok" onClick={() => gradeCard('mastered')}>
                    Dominada
                  </button>
                </div>
              ) : (
                <button className="btn block" onClick={() => setFlipped(true)}>
                  Voltear tarjeta
                </button>
              )}

              <div className="row">
                <button
                  className="btn secondary grow"
                  disabled={deck.length <= 1}
                  onClick={() => {
                    setIdx((i) => (i - 1 + deck.length) % deck.length);
                    setFlipped(false);
                  }}
                >
                  <Icon name="back" size={18} /> Anterior
                </button>
                <button
                  className="btn secondary grow"
                  disabled={deck.length <= 1}
                  onClick={() => {
                    setIdx((i) => (i + 1) % deck.length);
                    setFlipped(false);
                  }}
                >
                  Siguiente <Icon name="arrow" size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="stack">
          <input
            className="input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar palabra, abreviatura o código (ej. DTO, 403, k17, closedAt, typecheck)…"
            aria-label="Buscar en el glosario del examen"
          />
          <p className="xs muted tnum">
            Mostrando {filteredList.length} de {EXAM_GLOSSARY.length} términos y abreviaturas
          </p>
          <div className="stack-sm">
            {filteredList.map((item) => (
              <article key={item.id} className="card flat stack-sm">
                <div className="row between">
                  <h3>{item.term}</h3>
                  <div className="row">
                    {statusPill(item.id)}
                    <span className="pill">{EXAM_GLOSSARY_CAT_LABEL[item.cat]}</span>
                  </div>
                </div>
                <div className="xs faint">Aparece en: {item.where}</div>
                <p className="small">
                  <Rich text={item.meaning} />
                </p>
                <div className="feedback ok small">
                  <strong>Para decirle al profe: </strong>
                  <Rich text={item.oralPhrase} />
                </div>
              </article>
            ))}
            {filteredList.length === 0 && (
              <div className="empty">No se encontró ningún término con «{query}».</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function FinalExamView() {
  const { s, update } = useStore();
  const [tab, setTab] = useState<'real' | 'variants' | 'guide' | 'glossary'>('real');
  const [guideFilter, setGuideFilter] = useState<'all' | 'real' | 'variants'>('all');
  const [focusedGuideId, setFocusedGuideId] = useState<string | null>(null);

  const shuffleOn = s.finalExam.shuffleOptions;
  const setShuffleOn = (v: boolean) =>
    update((st) => ({ ...st, finalExam: { ...st.finalExam, shuffleOptions: v } }));

  const openGuideFor = (caseId: string) => {
    setFocusedGuideId(caseId);
    setGuideFilter('all');
    setTab('guide');
    window.setTimeout(() => {
      document.getElementById(`guide-${caseId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const guideList =
    guideFilter === 'real'
      ? CUADERNILLO_A
      : guideFilter === 'variants'
        ? EXAM_VARIANTS
        : ALL_FINAL_CASES;

  const practicedCount = ALL_FINAL_CASES.filter((c) => s.finalExam.oralPracticed[c.id]).length;

  return (
    <div className="stack-lg">
      <div className="page-head">
        <div className="eyebrow">Remedial de DMI · 60 puntos + defensa oral</div>
        <h1>Examen Final (Cuadernillo A + Variantes)</h1>
        <p className="muted">
          Domina los 8 casos reales del Cuadernillo A, entrena con las variantes reales del profesor (T3, R1/R2, R2 y T4) más variantes nuevas, y entiende paso a paso qué evalúa cada reactivo.
        </p>
      </div>

      <div className="row between">
        <div className="seg" role="tablist" aria-label="Secciones de examen final">
          <button role="tab" aria-selected={tab === 'real'} onClick={() => setTab('real')}>
            Examen Real (8)
          </button>
          <button role="tab" aria-selected={tab === 'variants'} onClick={() => setTab('variants')}>
            Variantes (9)
          </button>
          <button role="tab" aria-selected={tab === 'guide'} onClick={() => setTab('guide')}>
            Guía Profunda (17)
          </button>
          <button role="tab" aria-selected={tab === 'glossary'} onClick={() => setTab('glossary')}>
            Glosario ({EXAM_GLOSSARY.length})
          </button>
        </div>

        {(tab === 'real' || tab === 'variants') && (
          <label className="switch">
            <input
              type="checkbox"
              checked={shuffleOn}
              onChange={(e) => setShuffleOn(e.target.checked)}
            />
            <span className="small">Barajar opciones</span>
          </label>
        )}
      </div>

      {tab === 'real' && (
        <CaseWorkbench
          cases={CUADERNILLO_A}
          shuffleOn={shuffleOn}
          onOpenGuide={openGuideFor}
        />
      )}

      {tab === 'variants' && (
        <CaseWorkbench
          cases={EXAM_VARIANTS}
          shuffleOn={shuffleOn}
          onOpenGuide={openGuideFor}
        />
      )}

      {tab === 'guide' && (
        <div className="stack">
          <div className="row between">
            <div className="seg" role="group" aria-label="Filtrar guía profunda">
              <button aria-pressed={guideFilter === 'all'} onClick={() => setGuideFilter('all')}>
                Todos ({ALL_FINAL_CASES.length})
              </button>
              <button aria-pressed={guideFilter === 'real'} onClick={() => setGuideFilter('real')}>
                Cuadernillo A ({CUADERNILLO_A.length})
              </button>
              <button aria-pressed={guideFilter === 'variants'} onClick={() => setGuideFilter('variants')}>
                Variantes ({EXAM_VARIANTS.length})
              </button>
            </div>
            <span className="pill ok num">
              Defensas 30s listas: {practicedCount} / {ALL_FINAL_CASES.length}
            </span>
          </div>

          {guideList.map((c) => (
            <DeepGuideCard key={c.id} c={c} autoFocus={focusedGuideId === c.id} />
          ))}
        </div>
      )}

      {tab === 'glossary' && <ExamGlossaryTab />}
    </div>
  );
}
