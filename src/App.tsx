import { useEffect, useState } from 'react';
import { StoreProvider, useStore } from './store';
import { levelOf } from './engine/storage';
import { Icon, type IconName } from './components/Icons';
import { RulebookDrawer } from './components/RulebookDrawer';
import { Dashboard } from './views/Dashboard';
import { CampaignView } from './views/CampaignView';
import { LabsView } from './views/LabsView';
import { SrsView } from './views/SrsView';
import { OralView } from './views/OralView';
import { MockView } from './views/MockView';
import { FinalExamView } from './views/FinalExamView';

export type Route = 'home' | 'final' | 'campaign' | 'labs' | 'srs' | 'oral' | 'mock';

const NAV: { id: Route; label: string; short: string; icon: IconName }[] = [
  { id: 'home', label: 'Centro de mando', short: 'Inicio', icon: 'home' },
  { id: 'final', label: 'Examen Final', short: 'Final', icon: 'target' },
  { id: 'campaign', label: 'Campaña Incident Desk', short: 'Campaña', icon: 'map' },
  { id: 'labs', label: 'Simuladores en vivo', short: 'Labs', icon: 'flask' },
  { id: 'srs', label: 'Glosario SRS (78)', short: 'SRS 78', icon: 'cards' },
  { id: 'oral', label: 'Defensa oral', short: 'Oral', icon: 'mic' },
  { id: 'mock', label: 'Simulacro estilo profe', short: 'Simulacro', icon: 'clock' },
];

const MOBILE_TABS: Route[] = ['home', 'campaign', 'labs', 'srs', 'oral'];

function parseHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, '') as Route;
  return NAV.some((n) => n.id === h) ? h : 'home';
}

function Shell() {
  const { s, update } = useStore();
  const [route, setRoute] = useState<Route>(() => parseHash());
  const [rules, setRules] = useState(false);
  const [offline, setOffline] = useState(() => !navigator.onLine);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    const onNet = () => setOffline(!navigator.onLine);
    window.addEventListener('hashchange', onHash);
    window.addEventListener('online', onNet);
    window.addEventListener('offline', onNet);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('online', onNet);
      window.removeEventListener('offline', onNet);
    };
  }, []);

  const go = (r: Route) => {
    window.location.hash = `#/${r}`;
    setRoute(r);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const lv = levelOf(s.profile.xp);
  const current = NAV.find((n) => n.id === route) ?? NAV[0];

  const toggleSound = () =>
    update((p) => ({ ...p, profile: { ...p.profile, soundEnabled: !p.profile.soundEnabled } }));

  const cycleTheme = () =>
    update((p) => ({
      ...p,
      profile: {
        ...p.profile,
        theme: p.profile.theme === 'auto' ? 'dark' : p.profile.theme === 'dark' ? 'light' : 'auto',
      },
    }));

  return (
    <div className="app">
      <aside className="rail" aria-label="Navegación principal">
        <div className="brand">
          <span className="brand-mark"><Icon name="shield" size={18} /></span>
          <div>
            <div>Gatekeeper</div>
            <div className="xs faint">DMI 2026 · UTT</div>
          </div>
        </div>
        {NAV.map((n) => (
          <button
            key={n.id}
            className="nav-btn"
            aria-current={route === n.id ? 'page' : undefined}
            onClick={() => go(n.id)}
          >
            <Icon name={n.icon} size={20} />
            <span>{n.label}</span>
          </button>
        ))}
        <div className="rail-foot stack-sm">
          <button className="btn secondary block sm" onClick={() => setRules(true)}>
            <Icon name="book" size={18} /> Manual del Auditor
          </button>
          <div className="xs faint tnum">{lv.name} · {s.profile.xp} XP</div>
        </div>
      </aside>

      <div className="content-wrap">
        <header className="topbar">
          <div className="topbar-title">{current.label}</div>
          <div className="chips">
            {offline && <span className="pill warn">Sin red · Offline</span>}
            <span className="pill accent num"><Icon name="bolt" size={14} /> {s.profile.xp} XP</span>
            <span className="pill warn num"><Icon name="flame" size={14} /> {s.profile.dailyStreak}d</span>
            <button
              className="btn secondary icon-btn"
              onClick={() => setRules(true)}
              aria-label="Abrir Manual del Auditor"
              title="Manual del Auditor"
            >
              <Icon name="book" size={18} />
            </button>
            <button
              className="btn secondary icon-btn"
              onClick={toggleSound}
              aria-label={s.profile.soundEnabled ? 'Silenciar sonidos' : 'Activar sonidos'}
              title={s.profile.soundEnabled ? 'Sonido activo' : 'Sonido silenciado'}
            >
              <Icon name={s.profile.soundEnabled ? 'sound' : 'mute'} size={18} />
            </button>
            <button
              className="btn secondary sm"
              onClick={cycleTheme}
              aria-label="Cambiar tema visual"
            >
              {s.profile.theme === 'auto' ? 'Auto' : s.profile.theme === 'dark' ? 'Oscuro' : 'Claro'}
            </button>
          </div>
        </header>

        <main className="main">
          {route === 'home' && <Dashboard go={go} />}
          {route === 'final' && <FinalExamView />}
          {route === 'campaign' && <CampaignView />}
          {route === 'labs' && <LabsView />}
          {route === 'srs' && <SrsView />}
          {route === 'oral' && <OralView />}
          {route === 'mock' && <MockView />}
        </main>
      </div>

      <nav className="tabbar" aria-label="Navegación móvil">
        {MOBILE_TABS.map((id) => {
          const item = NAV.find((n) => n.id === id)!;
          return (
            <button
              key={item.id}
              className="tab"
              aria-current={route === item.id ? 'page' : undefined}
              onClick={() => go(item.id)}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>

      {rules && <RulebookDrawer onClose={() => setRules(false)} />}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
