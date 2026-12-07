import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { load, save, touchStreak, recordWeak, type SaveState } from './engine/storage';
import { earnedBadges } from './engine/badges';
import { setSoundEnabled } from './engine/sound';
import type { Topic } from './types';

interface Store {
  s: SaveState;
  update: (fn: (s: SaveState) => SaveState) => void;
  award: (xp: number, topic?: Topic, ok?: boolean) => void;
  replace: (s: SaveState) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<SaveState>(() => touchStreak(load()));
  const first = useRef(true);

  useEffect(() => {
    setSoundEnabled(s.profile.soundEnabled);
    const root = document.documentElement;
    if (s.profile.theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', s.profile.theme);
  }, [s.profile.soundEnabled, s.profile.theme]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
    }
    const badges = earnedBadges(s);
    if (badges.length !== s.badges.length) {
      setS((p) => ({ ...p, badges }));
      return;
    }
    save(s);
  }, [s]);

  const update = useCallback((fn: (p: SaveState) => SaveState) => setS((p) => fn(p)), []);
  const award = useCallback((xp: number, topic?: Topic, ok?: boolean) => {
    setS((p) => {
      let n: SaveState = { ...p, profile: { ...p.profile, xp: p.profile.xp + xp } };
      if (topic !== undefined && ok !== undefined) n = recordWeak(n, topic, ok);
      return n;
    });
  }, []);
  const replace = useCallback((n: SaveState) => setS(n), []);

  const value = useMemo(() => ({ s, update, award, replace }), [s, update, award, replace]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('StoreProvider ausente');
  return v;
}
