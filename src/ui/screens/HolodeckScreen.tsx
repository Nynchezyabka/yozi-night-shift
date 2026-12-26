import { useEffect, useState } from 'react';
import { HOLODECK_DURATIONS_MIN } from '../../game/content/config';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';

type Phase = 'idle' | 'running' | 'done';

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Optional holodeck pause. A local timer only: it changes no game state, never blocks the app,
 * and never checks whether the device was put away.
 */
export function HolodeckScreen() {
  const [minutes, setMinutes] = useState<number>(HOLODECK_DURATIONS_MIN[0]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'running' && secondsLeft === 0) setPhase('done');
  }, [phase, secondsLeft]);

  function start() {
    setSecondsLeft(minutes * 60);
    setPhase('running');
  }

  const message =
    phase === 'running'
      ? ROZITTA_LINES.holodeckRunning
      : phase === 'done'
        ? ROZITTA_LINES.holodeckDone
        : ROZITTA_LINES.holodeckIntro;

  return (
    <div className="stack">
      <Rozitta message={message} />

      <Panel title={UI_COPY.holodeck.title}>
        {phase === 'idle' ? (
          <>
            <p className="yozi-card__meta" style={{ margin: '0 0 10px' }}>
              {UI_COPY.holodeck.intro}
            </p>
            <div className="option-row" role="group" aria-label={UI_COPY.holodeck.intro}>
              {HOLODECK_DURATIONS_MIN.map((value) => (
                <Button
                  key={value}
                  variant="secondary"
                  aria-pressed={value === minutes}
                  onClick={() => setMinutes(value)}
                >
                  {value} {UI_COPY.holodeck.minutes}
                </Button>
              ))}
            </div>
            <div className="row-actions" style={{ marginTop: 12 }}>
              <Button variant="primary" onClick={start}>
                {UI_COPY.holodeck.start}
              </Button>
            </div>
          </>
        ) : null}

        {phase === 'running' ? (
          <>
            <p className="timer" role="timer" aria-label={UI_COPY.holodeck.timerLabel}>
              {formatTime(secondsLeft)}
            </p>
            <div className="row-actions">
              <Button variant="secondary" onClick={() => setPhase('done')}>
                {UI_COPY.holodeck.stop}
              </Button>
            </div>
          </>
        ) : null}

        {phase === 'done' ? (
          <div className="row-actions">
            <Button variant="primary" onClick={() => setPhase('idle')}>
              {UI_COPY.holodeck.back}
            </Button>
          </div>
        ) : null}
      </Panel>
    </div>
  );
}
