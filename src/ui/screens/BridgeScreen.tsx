import { GAME_CONFIG, SYSTEMS, isSystemAvailable } from '../../game/content/config';
import { ROLES } from '../../game/content/yozi';
import { sectorViews } from '../../game/exploration';
import type { PlayerState, ScreenId } from '../../game/types';
import { ROZITTA_LINES } from '../../content/quotes';
import { UI_COPY } from '../../content/copy';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';
import { ShipTree } from '../components/ShipTree';
import { YoziAvatar } from '../components/YoziAvatar';

interface BridgeScreenProps {
  state: PlayerState;
  onNavigate: (screen: ScreenId) => void;
}

/** Bridge: ship and crew first, then the available actions, then progress. Order follows 05 hierarchy. */
export function BridgeScreen({ state, onNavigate }: BridgeScreenProps) {
  const starter = state.crew[0];
  const shiftNumber = state.progress.shiftsCompleted + 1;
  const sector = sectorViews(state)[0];
  const artifactsFound = sectorViews(state).reduce((sum, view) => sum + view.foundCount, 0);
  const artifactsTotal = sectorViews(state).reduce((sum, view) => sum + view.totalCount, 0);

  return (
    <div className="stack">
      <Panel>
        <ShipTree shiftsCompleted={state.progress.shiftsCompleted} />
        <p className="app__subtitle" style={{ textAlign: 'center', margin: '4px 0 0' }}>
          {UI_COPY.bridge.shiftLabel}
          {shiftNumber}
        </p>
      </Panel>

      <Rozitta
        message={state.progress.shiftsCompleted > 0 ? ROZITTA_LINES.bridgeGreeting : ROZITTA_LINES.bridgeFirstVisit}
      />

      <Panel title={UI_COPY.bridge.crewTitle}>
        {starter ? (
          <div className="yozi-card">
            <YoziAvatar yozi={starter} />
            <span>
              <span className="yozi-card__name" style={{ display: 'block' }}>
                {starter.name}
              </span>
              <span className="yozi-card__meta" style={{ display: 'block' }}>
                {ROLES[starter.roleKey].label}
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
      </Panel>
    </div>
  );
}
