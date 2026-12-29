import { useState } from 'react';
import type { CareAction, Visual } from '../../game/actions';
import { GALLEY_ITEMS } from '../../game/content/galley';
import type { PlayerState } from '../../game/types';
import { ROZITTA_LINES } from '../../content/quotes';
import { messageFrom } from '../visuals';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';
import { playCue } from '../sound';

interface GalleyScreenProps {
  state: PlayerState;
  perform: (action: CareAction) => Visual[];
}

const nowIso = () => new Date().toISOString();

function newId(): string {
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  return cryptoApi?.randomUUID ? cryptoApi.randomUUID() : `rec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Камбуз Дерева: four warm buttons. Each press is a diary record with the current time, plus a reaction. */
export function GalleyScreen({ perform }: GalleyScreenProps) {
  const [reply, setReply] = useState<string>(ROZITTA_LINES.galleyIntro);
  const [steam, setSteam] = useState(0);
  const [last, setLast] = useState<string | null>(null);

  function choose(itemId: string, label: string) {
    const now = nowIso();
    const visuals = perform({ type: 'galley/use', itemId, id: newId(), now });
    setReply(messageFrom(visuals) ?? ROZITTA_LINES.galleyIntro);
    setSteam((n) => n + 1);
    playCue('steam');
    const time = new Date(now).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    setLast(`${time} — ${label}`);
  }

  return (
    <div className="stack">
      <Rozitta message={reply} mood={last ? 'happy' : 'idle'} />

      <Panel title="Камбуз Дерева">
        <div className="galley__steam" key={steam} aria-hidden="true" data-active={steam > 0 ? 'true' : 'false'} />
        <ul className="recipes">
          {GALLEY_ITEMS.map((item) => (
            <li key={item.id}>
              <button type="button" className="recipe" onClick={() => choose(item.id, item.label)}>
                <span className="recipe__name">{item.label}</span>
                <span className="recipe__desc">{item.hint}</span>
              </button>
            </li>
          ))}
        </ul>

        <p className="yozi-card__meta" style={{ margin: '10px 0 0' }} aria-live="polite">
          {last ? `Записано в дневник: ${last}` : 'Каждое нажатие сразу попадает в бортовой дневник.'}
        </p>
      </Panel>
    </div>
  );
}
