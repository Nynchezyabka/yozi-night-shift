import { useState } from 'react';
import { hasCompletedThisShift, type CareAction, type Visual } from '../../game/actions';
import type { PlayerState } from '../../game/types';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { messageFrom, rewardFrom } from '../visuals';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';

interface RecirculationScreenProps {
  state: PlayerState;
  perform: (action: CareAction) => Visual[];
}

const nowIso = () => new Date().toISOString();

/** Recirculation: one refill per shift. No litres, no water norm. */
export function RecirculationScreen({ state, perform }: RecirculationScreenProps) {
  const [reply, setReply] = useState<string>(ROZITTA_LINES.recirculationIntro);
  const [reward, setReward] = useState<string | null>(null);
  const done = hasCompletedThisShift(state, 'recirculation/refill');

  function refill() {
    if (done) return;
    const visuals = perform({ type: 'recirculation/refill', now: nowIso() });
    setReply(messageFrom(visuals) ?? ROZITTA_LINES.recirculationIntro);
    setReward(rewardFrom(visuals));
  }

  return (
    <div className="stack">
      <Rozitta message={reply} mood={reward ? 'happy' : 'idle'} />

      <Panel title={UI_COPY.recirculation.title}>
        <div className="tank" aria-live="polite">
          <svg
            className="tank__svg"
            viewBox="0 0 120 80"
            role="img"
            aria-label={done ? UI_COPY.recirculation.statusDone : UI_COPY.recirculation.statusReady}
          >
            <rect x="20" y="8" width="80" height="64" rx="14" fill="#22163a" stroke="#4b3a7a" strokeWidth="2" />
            <rect
              x="26"
              y="14"
              width="68"
              height="52"
              rx="10"
              fill={done ? '#7fe8d0' : '#3c2d5e'}
              opacity={done ? 0.85 : 0.6}
            />
          </svg>
          <p className="yozi-card__meta" style={{ margin: 0 }}>
            {done ? UI_COPY.recirculation.statusDone : UI_COPY.recirculation.statusReady}
          </p>
        </div>

        <div className="row-actions">
          <Button
            variant="primary"
            disabled={done}
            disabledReason={done ? UI_COPY.recirculation.disabledDone : undefined}
            onClick={refill}
          >
            {UI_COPY.recirculation.refill}
          </Button>
        </div>

        {reward ? <p className="reward-chip">{reward}</p> : null}
      </Panel>
    </div>
  );
}
