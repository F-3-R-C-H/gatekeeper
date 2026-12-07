import { Fragment } from 'react';

/** Renderiza `código` entre acentos graves como <code> sin dangerouslySetInnerHTML. */
export function Rich({ text }: { text: string }) {
  const parts = text.split('`');
  return (
    <>
      {parts.map((p, i) => (i % 2 === 1 ? <code key={i} className="inline">{p}</code> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}
