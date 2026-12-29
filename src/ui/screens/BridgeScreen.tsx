import { useState } from 'react';
import { GAME_CONFIG, SYSTEMS, isSystemAvailable } from '../../game/content/config';
import { ROLES } from '../../game/content/yozi';
import { leadRole } from '../../game/watch';
import { sectorViews } from '../../game/exploration';
import type { CareAction, Visual } from '../../game/actions';
import type { RhythmAction } from '../../game/rhythm';
import type { PlayerState, ScreenId } from '../../game/types';
import { ROZITTA_LINES } from '../../content/quotes';
import { UI_COPY } from '../../content/copy';
import { radiogramFrom } from '../visuals';
import { playCue } from '../sound';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';
import { ShipTree } from '../components/ShipTree';
import { YoziAvatar } from '../components/YoziAvatar';
import { DiaryPanel } from '../components/DiaryPanel';
import { boughtLabels, pendingPurchases } from '../../game/purchase';

interface BridgeScreenProps {
  state: PlayerState;
  onNavigate: (screen: ScreenId) => void;
  perform: (action: RhythmAction | CareAction) => Visual[];
}

const nowIso = () => new Date().toISOString();

function newId(): string {
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  return cryptoApi?.randomUUID ? cryptoApi.randomUUID() : `rec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Bridge: ship and crew first, then the available actions, then progress. Order follows 05 hierarchy. */
export function BridgeScreen({ state, onNavigate, perform }: BridgeScreenProps) {
  const starter = state.crew[0];
  const shiftNumber = state.progress.shiftsCompleted + 1;
  const sector = sectorViews(state)[0];
  const artifactsFound = sectorViews(state).reduce((sum, view) => sum + view.foundCount, 0);
  const artifactsTotal = sectorViews(state).reduce((sum, view) => sum + view.totalCount, 0);
  const unread = state.radiogramQueue.length > 0;
  const [radiogram, setRadiogram] = useState<string | null>(null);

  function readRadiogram() {
    const text = radiogramFrom(perform({ type: 'radiogram/read', now: nowIso() }));
    if (text) {
      setRadiogram(text);
      playCue('radiogram');
    }
  }

  // A sleep is open when «Иду спать» was tapped and «Доброе утро» has not been tapped yet (D-098).
  const asleep = state.rhythmEvents.some((event) => event.type === 'sleep' && event.startAt && !event.endAt);

  function sleepStart() {
    perform({ type: 'sleep/start', id: newId(), now: nowIso() });
    playCue('tap');
  }
  function sleepEnd() {
    perform({ type: 'sleep/end', now: nowIso() });
    playCue('tap');
  }
  function walk() {
    perform({ type: 'rhythm/add', id: newId(), draft: { type: 'fresh_air', occurredAt: nowIso() }, now: nowIso() });
  }

  const greeting = asleep
    ? ROZITTA_LINES.sleeping
    : unread
      ? ROZITTA_LINES.radiogramWaiting
      : state.progress.shiftsCompleted > 0
        ? ROZITTA_LINES.bridgeGreeting
        : ROZITTA_LINES.bridgeFirstVisit;

  return (
    <div className="stack">
      <Panel>
        <ShipTree shiftsCompleted={state.progress.shiftsCompleted} />
        <p className="app__subtitle" style={{ textAlign: 'center', margin: '4px 0 0' }}>
          {UI_COPY.bridge.shiftLabel}
          {shiftNumber}
        </p>
      </Panel>

      <Rozitta message={radiogram ?? greeting} mood={radiogram ? 'happy' : 'idle'} />

      {unread || radiogram ? (
        <Panel title={UI_COPY.radiogram.title}>
          {radiogram ? (
            <>
              <p className="star-card__title" role="status" style={{ margin: 0 }}>
                {radiogram}
              </p>
              <p className="yozi-card__meta" style={{ margin: '8px 0 0' }}>
                {UI_COPY.radiogram.note}
              </p>
            </>
          ) : (
            <>
              <p className="yozi-card__meta" style={{ margin: '0 0 10px' }}>
                {UI_COPY.radiogram.unread}
              </p>
              <div className="row-actions">
                <Button variant="primary" onClick={readRadiogram}>
                  {UI_COPY.radiogram.read}
                </Button>
              </div>
            </>
          )}
        </Panel>
      ) : null}

      <Panel title={UI_COPY.bridge.crewTitle}>
        {starter ? (
          <div className="yozi-card">
            <span className={asleep ? 'yozi--asleep' : 'yozi--breathing'}>
              <YoziAvatar yozi={starter} />
              {asleep ? <span className="zzz" aria-hidden="true">z Z</span> : null}
            </span>
            <span>
              <span className="yozi-card__name" style={{ display: 'block' }}>
                {starter.name}
              </span>
              <span className="yozi-card__meta" style={{ display: 'block' }}>
                {(() => {
                  const lead = leadRole(state, nowIso());
                  return lead ? ROLES[lead].label : UI_COPY.patterns.fallbackRole;
                })()}
              </span>
            </span>
          </div>
        ) : (
          <p className="empty">{ROZITTA_LINES.crewEmpty}</p>
        )}
      </Panel>

      <Panel title={UI_COPY.bridge.systemsTitle}>
        <ul className="systems" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {SYSTEMS.map((system) => {
            const available = isSystemAvailable(system);
            const target = system.screen;
            const enabled = available && target !== null;
            const note = !available
              ? `${GAME_CONFIG.lockedLabel}. ${system.lockedReason}`
              : target === null
                ? UI_COPY.comingSoon
                : null;
            return (
              <li key={system.id}>
                <button
                  type="button"
                  className="system"
                  disabled={!enabled}
                  aria-describedby={note ? `note-${system.id}` : undefined}
                  onClick={target && enabled ? () => onNavigate(target) : undefined}
                  style={{ width: '100%' }}
                >
                  <span className="system__label">{system.label}</span>
                  <span className="system__hint">{system.hint}</span>
                  {note ? (
                    <span className="system__hint" id={`note-${system.id}`}>
                      {note}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title={UI_COPY.bridge.ritualsTitle}>
        <p className="yozi-card__meta" style={{ margin: '0 0 10px' }}>
          {asleep ? UI_COPY.bridge.asleepHint : UI_COPY.bridge.ritualsHint}
        </p>
        <div className="row-actions">
          {asleep ? (
            <Button variant="primary" onClick={sleepEnd}>{UI_COPY.bridge.wakeUp}</Button>
          ) : (
            <Button variant="primary" onClick={sleepStart}>{UI_COPY.bridge.sleepStart}</Button>
          )}
          <Button variant="secondary" onClick={walk}>{UI_COPY.bridge.walk}</Button>
        </div>
      </Panel>

      <Panel>
        <DiaryPanel state={state} perform={perform} />
      </Panel>

      <Panel title={UI_COPY.bridge.progressTitle}>
        <p className="yozi-card__meta" style={{ margin: 0 }}>
          {UI_COPY.bridge.research}: {state.progress.researchPoints}
        </p>
        <p className="yozi-card__meta" style={{ margin: '6px 0 0' }}>
          {UI_COPY.bridge.shifts}: {state.progress.shiftsCompleted}
        </p>
        {sector ? (
          <p className="yozi-card__meta" style={{ margin: '6px 0 0' }}>
            {UI_COPY.bridge.sectorLine(sector.def.name, sector.locations.filter((l) => l.status === 'complete').length, sector.locations.length)}
          </p>
        ) : null}
        <p className="yozi-card__meta" style={{ margin: '6px 0 0' }}>
          {UI_COPY.bridge.artifacts}: {artifactsFound} из {artifactsTotal}
        </p>
        <p className="yozi-card__meta" style={{ margin: '6px 0 0' }}>
          {UI_COPY.purchase.shipTitle}: {boughtLabels(state).join(', ') || UI_COPY.purchase.none}
        </p>
        {pendingPurchases(state).length > 0 ? (
          <p className="yozi-card__meta" style={{ margin: '6px 0 0' }}>
            {UI_COPY.purchase.pendingBridge}
          </p>
        ) : null}
      </Panel>
    </div>
  );
}
