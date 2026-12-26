import { SYSTEMS, GAME_CONFIG, isSystemAvailable } from '../../game/content/config';
import { ROZITTA_LINES } from '../../content/quotes';
import type { PlayerState, ScreenId } from '../../game/types';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';
import { ShipTree } from '../components/ShipTree';
import { YoziAvatar } from '../components/YoziAvatar';
import { ROLES } from '../../game/content/yozi';

interface BridgeScreenProps {
  state: PlayerState;
  onNavigate: (screen: ScreenId) => void;
}

/** Bridge: ship and crew first, then the available actions, then progress. Order follows 05 hierarchy. */
export function BridgeScreen({ state, onNavigate }: BridgeScreenProps) {
  const starter = state.crew[0];
  const shiftNumber = state.progress.shiftsCompleted + 1;

  return (
    <div className="stack">
      <Panel>
        <ShipTree shiftsCompleted={state.progress.shiftsCompleted} />
        <p className="app__subtitle" style={{ textAlign: 'center', margin: '4px 0 0' }}>
          Смена №{shiftNumber}
        </p>
      </Panel>

      <Rozitta message={ROZITTA_LINES.bridgeGreeting} />

      <Panel title="Экипаж">
        {starter ? (
          <button
            type="button"
            className="yozi-card"
            style={{ width: '100%', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}
            onClick={() => onNavigate('crew')}
          >
            <YoziAvatar yozi={starter} />
            <span>
              <span className="yozi-card__name" style={{ display: 'block' }}>
                {starter.name}
              </span>
              <span className="yozi-card__meta" style={{ display: 'block' }}>
                {ROLES[starter.roleKey].label}
              </span>
            </span>
          </button>
        ) : (
          <p className="empty">{ROZITTA_LINES.crewEmpty}</p>
        )}
      </Panel>

      <Panel title="Системы корабля">
        <ul className="systems" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {SYSTEMS.map((system) => {
            const available = isSystemAvailable(system);
            return (
              <li key={system.id}>
                <button
                  type="button"
                  className="system"
                  disabled={!available}
                  aria-describedby={available ? undefined : `lock-${system.id}`}
                  style={{ width: '100%' }}
                >
                  <span className="system__label">{system.label}</span>
                  <span className="system__hint">{system.hint}</span>
                  {available ? null : (
                    <span className="system__hint" id={`lock-${system.id}`}>
                      {GAME_CONFIG.lockedLabel}. {system.lockedReason}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Прогресс">
        <p className="yozi-card__meta" style={{ margin: 0 }}>
          Завершено смен: {state.progress.shiftsCompleted}
        </p>
        <p className="yozi-card__meta" style={{ margin: '6px 0 0' }}>
          Сектора: пока ни один не открыт. Экспедиции появятся позже.
        </p>
      </Panel>
    </div>
  );
}
