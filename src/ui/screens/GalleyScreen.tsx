import { useState } from 'react';
import { hasCompletedThisShift, type CareAction, type Visual } from '../../game/actions';
import { GALLEY_ITEMS } from '../../game/content/galley';
import type { PlayerState } from '../../game/types';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { messageFrom, rewardFrom } from '../visuals';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';

interface GalleyScreenProps {
  state: PlayerState;
  perform: (action: CareAction) => Visual[];
}

const nowIso = () => new Date().toISOString();

/** Камбуз Дерева: four quick crew actions. Each press gives a reaction; the shift reward is granted once. */
export function GalleyScreen({ state, perform }: GalleyScreenProps) {
  const [reply, setReply] = useState<string>(ROZITTA_LINES.galleyIntro);
  const [reward, setReward] = useState<string | null>(null);
  const rewarded = hasCompletedThisShift(state, 'galley/use');

  function choose(itemId: string) {
    const visuals = perform({ type: 'galley/use', itemId, now: nowIso() });
    setReply(messageFrom(visuals) ?? ROZITTA_LINES.galleyIntro);
    setReward(rewardFrom(visuals));
  }

  return (
    <div className="stack">
      <Rozitta message={reply} mood={reward ? 'happy' : 'idle'} />

      <Panel title={UI_COPY.galley.title}>
        <p className="yozi-card__meta" style={{ margin: '0 0 10px' }}>
          {rewarded ? UI_COPY.galley.rewardDone : UI_COPY.galley.rewardFirst}
        </p>

        <ul className="recipes">
          {GALLEY_ITEMS.map((item) => (
            <li key={item.id}>
              <button type="button" className="recipe" onClick={() => choose(item.id)}>
                <span className="recipe__name">{item.label}</span>
                <span className="recipe__desc">{item.hint}</span>
              </button>
            </li>
          ))}
        </ul>

        <p className="yozi-card__meta" style={{ margin: '10px 0 0' }} aria-live="polite">
          {reward ?? UI_COPY.galley.journalNote}
        </p>
      </Panel>

    </div>
  );
}
