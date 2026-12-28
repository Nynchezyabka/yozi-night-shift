import { PERSONALITIES, ROLES } from '../../game/content/yozi';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { roleView } from '../../game/watch';
import type { PlayerState } from '../../game/types';
import { Panel } from '../components/Panel';
import { YoziAvatar } from '../components/YoziAvatar';

interface CrewScreenProps {
  state: PlayerState;
}

const STATUS_LABEL = {
  lead: UI_COPY.patterns.lead,
  open: UI_COPY.patterns.open,
  quiet: UI_COPY.patterns.quiet,
} as const;

/**
 * Crew quarters: soft roles from 5-day patterns and personalities as descriptions.
 * Shows statuses only: no day counts, no scores, no alarms.
 */
export function CrewScreen({ state }: CrewScreenProps) {
  if (state.crew.length === 0) {
    return (
      <Panel title="Экипаж">
        <p className="empty">{ROZITTA_LINES.crewEmpty}</p>
      </Panel>
    );
  }

  const now = new Date().toISOString();
  const roles = roleView(state, now);
  const anyLead = roles.some((role) => role.status === 'lead');
  const openedPhrases = roles.filter((role) => role.status !== 'quiet').map((role) => ROLES[role.key]);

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
                  Характер: {PERSONALITIES[yozi.personalityKey]?.label ?? '—'}.{' '}
                  {PERSONALITIES[yozi.personalityKey]?.description ?? ''}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={UI_COPY.patterns.title}>
        <p className="yozi-card__meta">{UI_COPY.patterns.intro}</p>
        <ul className="stack" style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>
          {roles.map(({ key, status }) => (
            <li key={key} className="yozi-card">
              <div>
                <p className="yozi-card__name">
                  {ROLES[key].label} <span className="yozi-card__meta">· {STATUS_LABEL[status]}</span>
                </p>
                <p className="yozi-card__meta">
                  {status === 'lead' ? ROLES[key].leadLine : ROLES[key].hint}
                </p>
              </div>
            </li>
          ))}
        </ul>
        {!anyLead ? <p className="yozi-card__meta">{UI_COPY.patterns.noLead}</p> : null}

        {openedPhrases.length > 0 ? (
          <>
            <p className="yozi-card__name" style={{ marginTop: 12 }}>{UI_COPY.patterns.phrases}</p>
            <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              {openedPhrases.map((role) => (
                <li key={role.key} className="yozi-card__meta">«{role.phrase}»</li>
              ))}
            </ul>
          </>
        ) : null}
      </Panel>
    </div>
  );
}
