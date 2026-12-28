import { useState } from 'react';
import type { CareAction, Visual } from '../../game/actions';
import type { RhythmAction, RhythmDraft } from '../../game/rhythm';
import type { MealCategory, PlayerState, RhythmEvent, RhythmEventType } from '../../game/types';
import { UI_COPY } from '../../content/copy';
import { ROZITTA_LINES } from '../../content/quotes';
import { messageFrom, noticeCodeFrom } from '../visuals';
import { Button } from '../components/Button';
import { Panel } from '../components/Panel';
import { Rozitta } from '../components/Rozitta';

type PlayFn = (action: RhythmAction | CareAction) => Visual[];

interface RhythmScreenProps {
  state: PlayerState;
  perform: PlayFn;
}

const TYPE_ORDER: readonly RhythmEventType[] = ['sleep', 'meal', 'fresh_air'];
const CATEGORY_ORDER: readonly MealCategory[] = ['snack', 'dish', 'drink'];

const nowIso = () => new Date().toISOString();

function newId(): string {
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  return cryptoApi?.randomUUID ? cryptoApi.randomUUID() : `rhythm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Local date-time for <input type="datetime-local">, e.g. 2026-12-27T23:10. */
function toLocalInput(iso: string | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** ISO string from the input value, or '' when empty/invalid. */
function fromLocalInput(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

function clockOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function summaryOf(event: RhythmEvent): string {
  if (event.type === 'sleep') {
    if (event.startAt && event.endAt) return UI_COPY.rhythm.rangeLabel(clockOnly(event.startAt), clockOnly(event.endAt));
    return UI_COPY.rhythm.noRange;
  }
  if (event.type === 'meal' && event.category) return UI_COPY.rhythm.categories[event.category] ?? '';
  return '';
}

interface FormState {
  type: RhythmEventType;
  occurredAt: string;
  startAt: string;
  endAt: string;
  category: MealCategory | '';
  note: string;
}

function blankForm(): FormState {
  return { type: 'sleep', occurredAt: toLocalInput(nowIso()), startAt: '', endAt: '', category: '', note: '' };
}

function formFrom(event: RhythmEvent): FormState {
  return {
    type: event.type,
    occurredAt: toLocalInput(event.occurredAt),
    startAt: toLocalInput(event.startAt),
    endAt: toLocalInput(event.endAt),
    category: event.category ?? '',
    note: event.note ?? '',
  };
}

function draftFrom(form: FormState): RhythmDraft {
  const occurredAt = fromLocalInput(form.occurredAt);
  const draft: RhythmDraft = { type: form.type, occurredAt };
  if (form.type === 'sleep') {
    const startAt = fromLocalInput(form.startAt);
    const endAt = fromLocalInput(form.endAt);
    if (startAt) draft.startAt = startAt;
    if (endAt) draft.endAt = endAt;
  }
  if (form.type === 'meal' && form.category) draft.category = form.category;
  if (form.note.trim()) draft.note = form.note.trim();
  return draft;
}

/** Bortovoy rhythm journal: voluntary, manual, neutral. No counts, norms, ratings or evaluations. */
export function RhythmScreen({ state, perform }: RhythmScreenProps) {
  const [form, setForm] = useState<FormState>(blankForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [reply, setReply] = useState<string>(ROZITTA_LINES.rhythmIntro);
  const [error, setError] = useState<string | null>(null);

  const events = [...state.rhythmEvents].sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  // Keep the chosen type: a player who logs several meals in a row should not fall back to «Сон».
  function resetForm() {
    setForm((current) => ({ ...blankForm(), type: current.type }));
    setEditingId(null);
    setError(null);
  }

  function run(action: RhythmAction) {
    const visuals = perform(action);
    const code = noticeCodeFrom(visuals);
    if (code) {
      setError(UI_COPY.rhythm.errors[code] ?? UI_COPY.rhythm.errors.rhythmInvalidTime);
      return false;
    }
    setError(null);
    setReply(messageFrom(visuals) ?? ROZITTA_LINES.rhythmIntro);
    return true;
  }

  function save() {
    const draft = draftFrom(form);
    const ok = editingId
      ? run({ type: 'rhythm/update', id: editingId, draft, now: nowIso() })
      : run({ type: 'rhythm/add', id: newId(), draft, now: nowIso() });
    if (ok) resetForm();
  }

  function startEdit(event: RhythmEvent) {
    setEditingId(event.id);
    setForm(formFrom(event));
    setError(null);
  }

  function remove(id: string) {
    run({ type: 'rhythm/delete', id, now: nowIso() });
    setConfirmId(null);
    if (editingId === id) resetForm();
  }

  return (
    <div className="stack">
      <Rozitta message={reply} />

      <Panel title={UI_COPY.rhythm.title}>
        <p className="yozi-card__meta" style={{ margin: '0 0 12px' }}>
          {UI_COPY.rhythm.intro}
        </p>

        <div className="tabs" role="group" aria-label={UI_COPY.rhythm.addTitle}>
          {TYPE_ORDER.map((type) => (
            <button
              key={type}
              type="button"
              className="tab"
              aria-pressed={form.type === type}
              disabled={editingId !== null}
              onClick={() => update('type', type)}
            >
              {UI_COPY.rhythm.types[type]}
            </button>
          ))}
        </div>

        <h3 className="panel__title" style={{ marginTop: 14 }}>
          {editingId ? UI_COPY.rhythm.editTitle : UI_COPY.rhythm.addTitle}
        </h3>

        <div className="stack" style={{ gap: 12 }}>
          <label className="field">
            <span className="field__label">{UI_COPY.rhythm.date}</span>
            <input
              className="field__input"
              type="datetime-local"
              value={form.occurredAt}
              onChange={(event) => update('occurredAt', event.target.value)}
            />
          </label>

          {form.type === 'sleep' ? (
            <>
              <label className="field">
                <span className="field__label">{UI_COPY.rhythm.start}</span>
                <input className="field__input" type="datetime-local" value={form.startAt} onChange={(event) => update('startAt', event.target.value)} />
              </label>
              <label className="field">
                <span className="field__label">{UI_COPY.rhythm.end}</span>
                <input className="field__input" type="datetime-local" value={form.endAt} onChange={(event) => update('endAt', event.target.value)} />
              </label>
            </>
          ) : null}

          {form.type === 'meal' ? (
            <label className="field">
              <span className="field__label">{UI_COPY.rhythm.category}</span>
              <select
                className="field__input"
                value={form.category}
                onChange={(event) => update('category', event.target.value as MealCategory | '')}
              >
                <option value="">{UI_COPY.rhythm.categoryNone}</option>
                {CATEGORY_ORDER.map((category) => (
                  <option key={category} value={category}>
                    {UI_COPY.rhythm.categories[category]}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="field">
            <span className="field__label">{UI_COPY.rhythm.note}</span>
            <input
              className="field__input"
              value={form.note}
              maxLength={140}
              autoComplete="off"
              onChange={(event) => update('note', event.target.value)}
            />
          </label>

          {error ? (
            <p className="notice" role="alert" style={{ margin: 0 }}>
              {error}
            </p>
          ) : null}

          <div className="row-actions">
            {editingId ? (
              <Button variant="ghost" onClick={resetForm}>
                {UI_COPY.rhythm.cancel}
              </Button>
            ) : null}
            <Button variant="primary" onClick={save} disabled={!form.occurredAt}>
              {editingId ? UI_COPY.rhythm.saveEdit : UI_COPY.rhythm.save}
            </Button>
          </div>
        </div>
      </Panel>

      <Panel title={UI_COPY.rhythm.listTitle}>
        {events.length === 0 ? (
          <p className="empty">{UI_COPY.rhythm.empty}</p>
        ) : (
          <ul className="recipes">
            {events.map((event) => (
              <li key={event.id} className="recipe" style={{ cursor: 'default' }}>
                <span className="recipe__name">
                  {UI_COPY.rhythm.types[event.type]} · {formatTime(event.occurredAt)}
                </span>
                <span className="recipe__desc">{summaryOf(event)}</span>
                {event.note ? <span className="recipe__desc">{event.note}</span> : null}
                <span className="row-actions" style={{ marginTop: 8 }}>
                  {confirmId === event.id ? (
                    <>
                      <Button variant="ghost" onClick={() => setConfirmId(null)}>
                        {UI_COPY.rhythm.keep}
                      </Button>
                      <Button variant="secondary" onClick={() => remove(event.id)}>
                        {UI_COPY.rhythm.confirmRemove}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button variant="ghost" onClick={() => startEdit(event)}>
                        {UI_COPY.rhythm.edit}
                      </Button>
                      <Button variant="ghost" onClick={() => setConfirmId(event.id)}>
                        {UI_COPY.rhythm.remove}
                      </Button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
