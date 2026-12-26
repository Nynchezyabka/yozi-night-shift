import { useState } from 'react';
import { sectorViews } from '../../game/exploration';
import type { PlayerState } from '../../game/types';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';

type Tab = 'artifacts' | 'places' | 'records';

const TABS: readonly { key: Tab; label: string }[] = [
  { key: 'artifacts', label: UI_COPY.journal.tabArtifacts },
  { key: 'places', label: UI_COPY.journal.tabPlaces },
  { key: 'records', label: UI_COPY.journal.tabRecords },
];

interface JournalScreenProps {
  state: PlayerState;
}

/** Journal: artifacts (found ones show details, the rest show where to look), places and records. */
export function JournalScreen({ state }: JournalScreenProps) {
  const [tab, setTab] = useState<Tab>('artifacts');
  const views = sectorViews(state);
  const locations = views.flatMap((view) => view.locations);
  const artifacts = locations.flatMap((location) =>
    location.artifacts.map((item) => ({ ...item, place: location.def.name })),
  );
  const foundCount = artifacts.filter((item) => item.found).length;
  const places = locations.filter((location) => location.visited || location.foundCount > 0);
  const records = [...state.journalEntries].reverse();

  return (
    <div className="stack">
      <Rozitta message={ROZITTA_LINES.journalIntro} />

      <div className="tabs" role="group" aria-label={UI_COPY.journal.title}>
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className="tab"
            aria-pressed={tab === item.key}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'artifacts' ? (
        <Panel>
          <p className="yozi-card__meta" style={{ margin: '0 0 10px' }} aria-live="polite">
            {UI_COPY.journal.foundOf(foundCount, artifacts.length)}
          </p>
          {foundCount === 0 ? <p className="empty">{UI_COPY.journal.artifactsEmpty}</p> : null}
          <ul className="recipes">
            {artifacts.map((item) => (
              <li key={item.def.id} className="artifact">
                {item.found ? (
                  <>
                    <span className="recipe__name">{item.def.name}</span>
                    <span className="recipe__desc">
                      {UI_COPY.journal.categoryLabels[item.def.category]}. {item.def.description}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="recipe__name">{UI_COPY.journal.notFound}</span>
                    <span className="recipe__desc">{UI_COPY.journal.findHint(item.place)}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {tab === 'places' ? (
        <Panel>
          {places.length === 0 ? (
            <p className="empty">{UI_COPY.journal.placesEmpty}</p>
          ) : (
            <ul className="recipes">
              {places.map((location) => (
                <li key={location.def.id} className="artifact">
                  <span className="recipe__name">{location.def.name}</span>
                  <span className="recipe__desc">
                    {UI_COPY.map.status[location.status]} · {UI_COPY.map.artifactsCount(location.foundCount, location.artifacts.length)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : null}

      {tab === 'records' ? (
        <Panel>
          {records.length === 0 ? (
            <p className="empty">{UI_COPY.journal.recordsEmpty}</p>
          ) : (
            <ul className="recipes">
              {records.map((entry) => (
                <li key={entry.id} className="artifact">
                  <span className="recipe__desc">{UI_COPY.journal.typeLabels[entry.type] ?? entry.type}</span>
                  <span className="recipe__name">{entry.title}</span>
                  <span className="recipe__desc">{entry.body}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
