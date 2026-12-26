import { useState } from 'react';
import { hasCompletedThisShift, type CareAction, type Visual } from '../../game/actions';
import { RECIPE_CATEGORIES, RECIPES, type RecipeCategory } from '../../game/content/replicator';
import { SYNTH_ANIMATION_MS } from '../../game/content/config';
import type { PlayerState } from '../../game/types';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { messageFrom, rewardFrom } from '../visuals';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';

interface ReplicatorScreenProps {
  state: PlayerState;
  perform: (action: CareAction) => Visual[];
}

const nowIso = () => new Date().toISOString();

/** Replicator: category → recipe → confirm → synthesis animation → crew reaction. */
export function ReplicatorScreen({ state, perform }: ReplicatorScreenProps) {
  const [category, setCategory] = useState<RecipeCategory>('snack');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<string>(ROZITTA_LINES.replicatorIntro);
  const [reward, setReward] = useState<string | null>(null);

  const recipes = RECIPES.filter((recipe) => recipe.category === category);
  const selected = RECIPES.find((recipe) => recipe.id === selectedId) ?? null;
  const rewarded = hasCompletedThisShift(state, 'replicator/use');

  function synthesize() {
    // Guard against double taps; the engine's idempotency key is the real protection.
    if (!selected || busy) return;
    setBusy(true);
    const visuals = perform({ type: 'replicator/use', recipeId: selected.id, now: nowIso() });
    setReply(messageFrom(visuals) ?? ROZITTA_LINES.replicatorIntro);
    setReward(rewardFrom(visuals));
    window.setTimeout(() => setBusy(false), SYNTH_ANIMATION_MS);
  }

  return (
    <div className="stack">
      <Rozitta message={reply} mood={reward ? 'happy' : 'idle'} />

      <Panel title={UI_COPY.replicator.title}>
        <p className="yozi-card__meta" style={{ margin: '0 0 10px' }}>
          {rewarded ? UI_COPY.replicator.rewardDone : UI_COPY.replicator.rewardFirst}
        </p>

        <div className="tabs" role="group" aria-label={UI_COPY.replicator.categories}>
          {RECIPE_CATEGORIES.map((item) => (
            <button
              key={item.key}
              type="button"
              className="tab"
              aria-pressed={item.key === category}
              onClick={() => {
                setCategory(item.key);
                setSelectedId(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {recipes.length === 0 ? (
          <p className="empty">{UI_COPY.replicator.empty}</p>
        ) : (
          <ul className="recipes">
            {recipes.map((recipe) => (
              <li key={recipe.id}>
                <button
                  type="button"
                  className="recipe"
                  aria-pressed={recipe.id === selectedId}
                  onClick={() => setSelectedId(recipe.id)}
                >
                  <span className="recipe__name">{recipe.name}</span>
                  <span className="recipe__desc">{recipe.description}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className={busy ? 'is-busy' : undefined}>
        <div className="row-actions" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <p className="yozi-card__meta" style={{ margin: 0 }} aria-live="polite">
            {busy ? UI_COPY.replicator.synthesizing : (reward ?? (selected ? selected.name : UI_COPY.replicator.pickFirst))}
          </p>
          <Button
            variant="primary"
            disabled={!selected || busy}
            disabledReason={busy ? UI_COPY.replicator.busy : UI_COPY.replicator.pickFirst}
            onClick={synthesize}
          >
            {UI_COPY.replicator.synthesize}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
