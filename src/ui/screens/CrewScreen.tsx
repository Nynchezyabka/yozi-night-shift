import { PERSONALITIES, ROLES } from '../../game/content/yozi';
import { ROZITTA_LINES } from '../../content/quotes';
import type { PlayerState } from '../../game/types';
import { Panel } from '../components/Panel';
import { YoziAvatar } from '../components/YoziAvatar';

interface CrewScreenProps {
  state: PlayerState;
}

/** Crew quarters: roles and personalities as soft descriptions. No needs, scores or status alarms. */
export function CrewScreen({ state }: CrewScreenProps) {
  if (state.crew.length === 0) {
    return (
      <Panel title="Экипаж">
        <p className="empty">{ROZITTA_LINES.crewEmpty}</p>
      </Panel>
    );
  }

  return (
    <div className="stack">
      <Panel title="Экипаж">
        <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {state.crew.map((yozi) => (
            <li key={yozi.id} className="yozi-card">
              <YoziAvatar yozi={yozi} />
              <div>
                <p className="yozi-card__name">{yozi.name}</p>
                <p className="yozi-card__meta">
                  Роль: {ROLES[yozi.roleKey].label}. {ROLES[yozi.roleKey].description}
                </p>
                <p className="yozi-card__meta">
                  Характер: {PERSONALITIES[yozi.personalityKey]?.label ?? '—'}.{' '}
                  {PERSONALITIES[yozi.personalityKey]?.description ?? ''}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
