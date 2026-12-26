import { useState } from 'react';
import { GAME_CONFIG } from '../../game/content/config';
import { PERSONALITIES, ROLES } from '../../game/content/yozi';
import type { GameAction } from '../../game/state';
import type { PlayerState } from '../../game/types';
import { fillTemplate, ROZITTA_LINES } from '../../content/quotes';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';
import { ShipTree } from '../components/ShipTree';
import { YoziAvatar } from '../components/YoziAvatar';

interface IntroScreenProps {
  state: PlayerState;
  dispatch: (action: GameAction) => void;
}

const nowIso = () => new Date().toISOString();

/** First-launch flow: ship → Rozitta → optional name → meet the starting yozi → bridge. Resumable. */
export function IntroScreen({ state, dispatch }: IntroScreenProps) {
  const [name, setName] = useState('');
  const starter = state.crew[0];
  const step = state.progress.onboardingStep;

  return (
    <div className="stack">
      <Panel>
        <ShipTree shiftsCompleted={0} />
      </Panel>

      {step === 'name' ? (
        <>
          <Rozitta message={ROZITTA_LINES.introWelcome} />
          <Panel>
            <p className="empty" style={{ textAlign: 'left', padding: 0, marginBottom: 12 }}>
              {ROZITTA_LINES.introAskName}
            </p>
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault();
                dispatch({ type: 'onboarding/setName', name, now: nowIso() });
              }}
            >
              <label className="field">
                <span className="field__label">Имя (необязательно, до {GAME_CONFIG.maxDisplayNameLength} знаков)</span>
                <input
                  className="field__input"
                  value={name}
                  maxLength={GAME_CONFIG.maxDisplayNameLength}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="off"
                  placeholder="Например, Лиса"
                />
              </label>
              <div className="row-actions">
                <Button onClick={() => dispatch({ type: 'onboarding/setName', name: null, now: nowIso() })}>
                  Пропустить
                </Button>
                <Button variant="primary" type="submit">
                  Дальше
                </Button>
              </div>
            </form>
          </Panel>
        </>
      ) : null}

      {step === 'meet' ? (
        <>
          <Rozitta
            message={
              starter
                ? fillTemplate(ROZITTA_LINES.introMeetCrew, { name: starter.name })
                : ROZITTA_LINES.crewEmpty
            }
            mood="happy"
          />
          {starter ? (
            <Panel title="Стартовый йози">
              <div className="yozi-card">
                <YoziAvatar yozi={starter} />
                <div>
                  <p className="yozi-card__name">{starter.name}</p>
                  <p className="yozi-card__meta">
                    Роль: {ROLES[starter.roleKey].label}. {ROLES[starter.roleKey].description}
                  </p>
                  <p className="yozi-card__meta">
                    Характер: {PERSONALITIES[starter.personalityKey]?.label ?? '—'}
                  </p>
                </div>
              </div>
            </Panel>
          ) : null}
          <div className="row-actions">
            <Button variant="primary" onClick={() => dispatch({ type: 'onboarding/finish', now: nowIso() })}>
              На мостик
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
