import { useEffect, useState, useSyncExternalStore } from 'react';
import { GAME_CONFIG } from './game/content/config';
import { createNewPlayerState } from './game/state';
import { loadState, type KeyValueStorage } from './game/persistence';
import { createGameStore, type GameStore } from './game/store';
import type { ScreenId } from './game/types';
import { ROZITTA_LINES } from './content/quotes';
import { UI_COPY } from './content/copy';
import { BridgeScreen } from './ui/screens/BridgeScreen';
import { CrewScreen } from './ui/screens/CrewScreen';
import { HolodeckScreen } from './ui/screens/HolodeckScreen';
import { JournalScreen } from './ui/screens/JournalScreen';
import { MapScreen } from './ui/screens/MapScreen';
import { IntroScreen } from './ui/screens/IntroScreen';
import { RecirculationScreen } from './ui/screens/RecirculationScreen';
import { GalleyScreen } from './ui/screens/GalleyScreen';
import { RhythmScreen } from './ui/screens/RhythmScreen';
import { WatchScreen } from './ui/screens/WatchScreen';
import { Button } from './ui/components/Button';

const nowIso = () => new Date().toISOString();

function newPlayerId(): string {
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  return cryptoApi?.randomUUID ? cryptoApi.randomUUID() : `local-${Date.now().toString(36)}`;
}

/** Real localStorage when the browser allows it; otherwise a store whose calls fail visibly. */
function getBrowserStorage(): KeyValueStorage {
  try {
    const storage = window.localStorage;
    storage.getItem('yozi-night-shift/probe');
    return storage;
  } catch {
    return {
      getItem() {
        throw new Error('локальное хранилище недоступно');
      },
      setItem() {
        throw new Error('локальное хранилище недоступно');
      },
    };
  }
}

type Ready = { store: GameStore; notice: string | null };

type Boot = { status: 'loading' } | { status: 'failed' } | ({ status: 'ready' } & Ready);

/**
 * Loads the save exactly once per page. StrictMode runs effects twice in development;
 * without this memo the second run would read the already-repaired save and lose the recovery notice.
 */
let bootPromise: Promise<Ready> | null = null;

function bootGame(): Promise<Ready> {
  if (!bootPromise) {
    bootPromise = Promise.resolve().then(() => {
      const storage = getBrowserStorage();
      const result = loadState(
        storage,
        () => createNewPlayerState({ now: nowIso(), playerId: newPlayerId() }),
        nowIso,
      );
      const store = createGameStore(result.state, storage);
      store.dispatch({ type: 'session/visit', now: nowIso() });

      let notice: string | null = null;
      if (result.status === 'recovered') {
        notice = result.backupKey ? ROZITTA_LINES.saveRecovered : ROZITTA_LINES.storageUnavailable;
      }
      return { store, notice };
    });
  }
  return bootPromise;
}

export function App() {
  const [boot, setBoot] = useState<Boot>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    bootGame().then(
      (ready) => {
        if (active) setBoot({ status: 'ready', ...ready });
      },
      () => {
        if (active) setBoot({ status: 'failed' });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">Йози: Ночная смена</h1>
        <p className="app__subtitle">{GAME_CONFIG.shipName}</p>
      </header>

      {boot.status === 'loading' ? (
        <p className="loading" role="status">
          Загрузка архива…
        </p>
      ) : null}

      {boot.status === 'failed' ? (
        <div className="notice" role="alert">
          Не получилось открыть игру. Обнови страницу, и всё начнётся заново.
        </div>
      ) : null}

      {boot.status === 'ready' ? <Game store={boot.store} notice={boot.notice} /> : null}
    </div>
  );
}

/** Navigation icons: simple line glyphs, decorative (labels carry the meaning). */
const NAV_ICON = {
  bridge: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 10v9.5h13V10" />
      <path d="M10 19.5v-5h4v5" />
    </svg>
  ),
  crew: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5" />
      <circle cx="17" cy="9.5" r="2.4" />
      <path d="M16 14.6c2.4.1 4 1.7 4.6 4.4" />
    </svg>
  ),
  journal: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M6 4.5h10.5a1.5 1.5 0 0 1 1.5 1.5v13.5H7.5A1.5 1.5 0 0 1 6 18Z" />
      <path d="M6 18a1.5 1.5 0 0 1 1.5-1.5H18" />
      <path d="M9.5 8.5h5M9.5 11.5h5" />
    </svg>
  ),
};

function Game({ store, notice }: { store: GameStore; notice: string | null }) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const saveStatus = useSyncExternalStore(store.subscribe, store.getSaveStatus);
  const [screen, setScreen] = useState<ScreenId>('bridge');
  const [dismissed, setDismissed] = useState(false);
  const onboarding = state.progress.onboardingStep !== 'done';
  const isSystemScreen = screen !== 'bridge' && screen !== 'crew' && screen !== 'journal';

  const visibleNotice =
    saveStatus.kind === 'error' ? ROZITTA_LINES.saveError : !dismissed && notice ? notice : null;

  return (
    <>
      {visibleNotice ? (
        <div className="notice" role="alert" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ flex: 1 }}>{visibleNotice}</span>
          {saveStatus.kind !== 'error' ? (
            <Button variant="ghost" onClick={() => setDismissed(true)}>
              Понятно
            </Button>
          ) : null}
        </div>
      ) : null}

      {onboarding ? (
        <IntroScreen state={state} dispatch={store.dispatch} />
      ) : (
        <>
          {isSystemScreen ? (
            <div className="back-row">
              <Button variant="ghost" onClick={() => setScreen('bridge')}>
                {UI_COPY.backToBridge}
              </Button>
            </div>
          ) : null}

          {screen === 'bridge' ? <BridgeScreen state={state} onNavigate={setScreen} perform={store.perform} /> : null}
          {screen === 'crew' ? <CrewScreen state={state} /> : null}
          {screen === 'galley' ? <GalleyScreen state={state} perform={store.perform} /> : null}
          {screen === 'rhythm' ? <RhythmScreen state={state} perform={store.perform} /> : null}
          {screen === 'recirculation' ? <RecirculationScreen state={state} perform={store.perform} /> : null}
          {screen === 'watch' ? <WatchScreen state={state} perform={store.perform} /> : null}
          {screen === 'holodeck' ? <HolodeckScreen /> : null}
          {screen === 'map' ? <MapScreen state={state} perform={store.perform} /> : null}
          {screen === 'journal' ? <JournalScreen state={state} /> : null}

          {isSystemScreen ? null : (
            <nav className="nav" aria-label="Основная навигация">
              <ul className="nav__list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                <li className="nav__item">
                  <Button variant="ghost" onClick={() => setScreen('bridge')} aria-current={screen === 'bridge' ? 'page' : undefined}>
                    <span className="nav__icon">{NAV_ICON.bridge}</span>
                    Мостик
                  </Button>
                </li>
                <li className="nav__item">
                  <Button variant="ghost" onClick={() => setScreen('crew')} aria-current={screen === 'crew' ? 'page' : undefined}>
                    <span className="nav__icon">{NAV_ICON.crew}</span>
                    Экипаж
                  </Button>
                </li>
                <li className="nav__item">
                  <Button variant="ghost" onClick={() => setScreen('journal')} aria-current={screen === 'journal' ? 'page' : undefined}>
                    <span className="nav__icon">{NAV_ICON.journal}</span>
                    Журнал
                  </Button>
                </li>
              </ul>
            </nav>
          )}
        </>
      )}
    </>
  );
}
