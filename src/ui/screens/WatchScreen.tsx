import { useState } from 'react';
import type { CareAction, Visual } from '../../game/actions';
import type { PlayerState } from '../../game/types';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';

interface WatchScreenProps {
  state: PlayerState;
  perform: (action: CareAction) => Visual[];
}

type Phase = 'idle' | 'confirm' | 'done';

interface EndedShift {
  shiftNumber: number;
  starCardId: string;
}

const nowIso = () => new Date().toISOString();

/** Shift handover: idle → confirm → calm transition with the star card. Cancelling has no cost. */
export function WatchScreen({ state, perform }: WatchScreenProps) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [ended, setEnded] = useState<EndedShift | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const shiftNumber = state.progress.shiftsCompleted + 1;

  function confirmEnd() {
    // shiftId is taken from the state the player sees; the engine ignores it if the shift has already closed.
    const visuals = perform({ type: 'watch/endShift', shiftId: state.currentShiftId, now: nowIso() });
    const result = visuals.find((visual): visual is Extract<Visual, { kind: 'shiftEnded' }> => visual.kind === 'shiftEnded');
    if (result) {
      setEnded({ shiftNumber: result.shiftNumber, starCardId: result.starCardId });
      setPhase('done');
      setNotice(null);
    } else {
      setPhase('idle');
      setNotice(UI_COPY.watch.ignored);
    }
  }

  const message =
    phase === 'done' ? ROZITTA_LINES.watchDone : phase === 'confirm' ? ROZITTA_LINES.watchConfirm : ROZITTA_LINES.watchIntro;

  return (
    <div className="stack">
      <Rozitta message={message} />

      <Panel title={UI_COPY.watch.title}>
        {phase === 'idle' ? (
          <>
            <p className="yozi-card__meta" style={{ margin: '0 0 12px' }}>
              Смена №{shiftNumber}
            </p>
            <div className="row-actions">
              <Button variant="primary" onClick={() => setPhase('confirm')}>
                {UI_COPY.watch.start}
              </Button>
            </div>
          </>
        ) : null}

        {phase === 'confirm' ? (
          <div className="row-actions">
            <Button variant="secondary" onClick={() => setPhase('idle')}>
              {UI_COPY.watch.cancel}
            </Button>
            <Button variant="primary" onClick={confirmEnd}>
              {UI_COPY.watch.confirm}
            </Button>
          </div>
        ) : null}

        {phase === 'done' && ended ? (
          <>
            <div className="star-card" role="status">
              <p className="star-card__title">
                {UI_COPY.watch.starCard} №{ended.shiftNumber}
              </p>
              <p className="yozi-card__meta" style={{ margin: 0 }}>
                {UI_COPY.watch.starCardNote}
              </p>
            </div>
            <div className="row-actions" style={{ marginTop: 12 }}>
              <Button
                variant="primary"
                onClick={() => {
                  setPhase('idle');
                  setEnded(null);
                }}
              >
                {UI_COPY.watch.close}
              </Button>
            </div>
          </>
        ) : null}

        {notice ? (
          <p className="yozi-card__meta" style={{ marginTop: 10 }} role="status">
            {notice}
          </p>
        ) : null}
      </Panel>
    </div>
  );
}
