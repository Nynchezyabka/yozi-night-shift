import { useState } from 'react';
import type { Visual } from '../../game/actions';
import { SYNTH_ANIMATION_MS } from '../../game/content/config';
import { PURCHASE_COST } from '../../game/content/config';
import { DEFAULT_EXPLORATION_CONTENT, sectorViews, type LocationStatus, type LocationView, type SectorView } from '../../game/exploration';
import { PURCHASE_OPTIONS, pendingPurchases } from '../../game/purchase';
import type { PlayAction } from '../../game/play';
import type { PlayerState } from '../../game/types';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { artifactIdFrom, messageFrom, noticeCodeFrom, rewardFrom } from '../visuals';
import { playCue } from '../sound';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';

interface MapScreenProps {
  state: PlayerState;
  perform: (action: PlayAction) => Visual[];
}

const nowIso = () => new Date().toISOString();

const MARKER_FILL: Record<LocationStatus, string> = {
  new: '#2a1d4a',
  visited: '#3c2d5e',
  partial: '#2f7f6f',
  complete: '#7fe8d0',
};

// Decorative background stars on the map (not interactive).
const STARS: readonly [number, number][] = [[8, 12], [90, 10], [14, 88], [86, 80], [50, 8], [60, 95], [36, 52], [78, 50]];

function artifactName(id: string | null): string | null {
  if (!id) return null;
  return DEFAULT_EXPLORATION_CONTENT.artifacts.find((item) => item.id === id)?.name ?? null;
}

/**
 * Excursion: sector map, points, landing and a scene with the point's objects.
 * Every finish is saved; repeated presses only give a reaction.
 */
export function MapScreen({ state, perform }: MapScreenProps) {
  const sectors = sectorViews(state);
  const [activeSectorId, setActiveSectorId] = useState<string | null>(null);
  const primary: SectorView | undefined = sectors.find((item) => item.def.id === activeSectorId) ?? sectors[0];
  const openSectors = sectors.filter((item) => item.open);
  const pendingSectorId = pendingPurchases(state)[0] ?? null;
  const next: SectorView | undefined = sectors[1];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<string>(ROZITTA_LINES.mapIntro);
  const [reward, setReward] = useState<string | null>(null);
  const [foundName, setFoundName] = useState<string | null>(null);

  const selected: LocationView | null = primary?.locations.find((item) => item.def.id === selectedId) ?? null;

  function run(action: PlayAction) {
    // Guard against double taps; the engine's idempotency is the real protection.
    if (busy) return;
    setBusy(true);
    const visuals = perform(action);
    setReply(messageFrom(visuals) ?? ROZITTA_LINES.mapIntro);
    setReward(rewardFrom(visuals));
    setFoundName(artifactName(artifactIdFrom(visuals)));
    if (artifactIdFrom(visuals)) playCue('find');
    window.setTimeout(() => setBusy(false), SYNTH_ANIMATION_MS);
  }

  function buy(optionId: string) {
    if (!pendingSectorId || busy) return;
    setBusy(true);
    const visuals = perform({ type: 'purchase/buy', sectorId: pendingSectorId, optionId, now: nowIso() });
    setReply(messageFrom(visuals) ?? ROZITTA_LINES.mapIntro);
    if (noticeCodeFrom(visuals) === null) playCue('purchase');
    window.setTimeout(() => setBusy(false), SYNTH_ANIMATION_MS);
  }

  return (
    <div className="stack">
      <Rozitta message={reply} mood={reward ? 'happy' : 'idle'} />

      {pendingSectorId ? (
        <Panel title={UI_COPY.purchase.title}>
          <p className="yozi-card__meta" style={{ margin: '0 0 10px' }}>
            {UI_COPY.purchase.hint}
          </p>
          <ul className="recipes">
            {PURCHASE_OPTIONS.map((option) => (
              <li key={option.id}>
                <button
                  type="button"
                  className="recipe"
                  disabled={busy || state.progress.researchPoints < PURCHASE_COST}
                  onClick={() => buy(option.id)}
                >
                  <span className="recipe__name">{option.label}</span>
                  <span className="recipe__desc">
                    {option.hint} · {UI_COPY.purchase.cost(PURCHASE_COST)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {state.progress.researchPoints < PURCHASE_COST ? (
            <p className="yozi-card__meta" style={{ margin: '8px 0 0' }}>
              {UI_COPY.purchase.notEnough}
            </p>
          ) : null}
        </Panel>
      ) : null}

      {openSectors.length > 1 ? (
        <div className="stack" aria-label={UI_COPY.map.sectorLabel}>
          {openSectors.map((item) => (
            <button
              key={item.def.id}
              type="button"
              className="recipe"
              aria-pressed={item.def.id === primary?.def.id}
              onClick={() => {
                setActiveSectorId(item.def.id);
                setSelectedId(null);
              }}
            >
              <span className="recipe__name">{item.def.name}</span>
            </button>
          ))}
        </div>
      ) : null}

      {primary ? (
        <Panel title={`${UI_COPY.map.sectorLabel}: ${primary.def.name}`}>
          <p className="yozi-card__meta" style={{ margin: '0 0 10px' }}>
            {primary.def.description}
          </p>
          <p className="yozi-card__meta" style={{ margin: '0 0 10px' }} aria-live="polite">
            {UI_COPY.map.foundOf(primary.foundCount, primary.totalCount)}
          </p>

          <svg viewBox="0 0 100 100" className="star-map" aria-hidden="true" focusable="false">
            <rect x="0" y="0" width="100" height="100" rx="8" fill="#140c24" />
            {STARS.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" fill="#d2c6ee" opacity="0.6" />
            ))}
            {primary.locations.map((location, index) => (
              <g key={location.def.id}>
                <circle
                  cx={location.def.map.x}
                  cy={location.def.map.y}
                  r="7"
                  fill={MARKER_FILL[location.status]}
                  stroke="#f5c451"
                  strokeWidth="1.5"
                />
                <text x={location.def.map.x} y={location.def.map.y + 2} textAnchor="middle" fontSize="6" fill="#f4eeff">
                  {index + 1}
                </text>
              </g>
            ))}
          </svg>

          <p className="panel__title" style={{ marginTop: 12 }}>
            {UI_COPY.map.points}
          </p>
          {primary.locations.length === 0 ? (
            <p className="empty">{UI_COPY.map.pointsEmpty}</p>
          ) : (
            <ul className="recipes">
              {primary.locations.map((location, index) => (
                <li key={location.def.id}>
                  <button
                    type="button"
                    className="recipe"
                    aria-pressed={location.def.id === selectedId}
                    onClick={() => setSelectedId(location.def.id)}
                  >
                    <span className="recipe__name">
                      {index + 1}. {location.def.name}
                    </span>
                    <span className="recipe__desc">
                      {UI_COPY.map.status[location.status]} · {UI_COPY.map.artifactsCount(location.foundCount, location.artifacts.length)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : (
        <Panel>
          <p className="empty">{UI_COPY.map.pointsEmpty}</p>
        </Panel>
      )}

      {selected ? (
        <Panel title={UI_COPY.map.detailTitle}>
          <p className="recipe__name" style={{ margin: '0 0 4px' }}>
            {selected.def.name}
          </p>
          <p className="yozi-card__meta" style={{ margin: '0 0 12px' }}>
            {selected.def.description}
          </p>
          <div className="row-actions">
            <Button
              variant={selected.visited ? 'secondary' : 'primary'}
              disabled={busy}
              onClick={() => run({ type: 'expedition/land', locationId: selected.def.id, now: nowIso() })}
            >
              {UI_COPY.map.land}
            </Button>
          </div>

          <p className="panel__title" style={{ marginTop: 14 }}>
            {UI_COPY.map.scene}
          </p>
          {selected.visited ? (
            <ul className="recipes">
              {selected.artifacts.map(({ def, found }) => (
                <li key={def.id}>
                  <button
                    type="button"
                    className="recipe"
                    disabled={found || busy}
                    onClick={() =>
                      run({ type: 'expedition/find', locationId: selected.def.id, artifactId: def.id, now: nowIso() })
                    }
                  >
                    <span className="recipe__name">
                      {found ? `${UI_COPY.map.foundMark} ${UI_COPY.map.alreadyFound}: ${def.name}` : def.sceneLabel}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">{UI_COPY.map.needLanding}</p>
          )}

          {reward ? <p className="reward-chip">{reward}</p> : null}
          {foundName ? (
            <p className="reward-chip">
              {UI_COPY.map.chipFound}: {foundName}
            </p>
          ) : null}
        </Panel>
      ) : (
        <Panel>
          <p className="empty">{UI_COPY.map.selectHint}</p>
        </Panel>
      )}

      {next ? (
        <Panel title={next.def.name}>
          {next.open ? (
            <p className="yozi-card__meta" style={{ margin: 0 }}>
              {UI_COPY.map.open}
            </p>
          ) : (
            <p className="yozi-card__meta" style={{ margin: 0 }}>
              {UI_COPY.map.locked}. {next.def.unlockCondition}
            </p>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
