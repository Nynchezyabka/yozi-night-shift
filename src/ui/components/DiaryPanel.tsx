import { useState } from 'react';
import type { CareAction, Visual } from '../../game/actions';
import type { RhythmAction, RhythmDraft } from '../../game/rhythm';
import type { MealCategory, PlayerState, RhythmEvent, RhythmEventType } from '../../game/types';
import { UI_COPY } from '../../content/copy';
import { noticeCodeFrom } from '../visuals';
import { Button } from './Button';

type PlayFn = (action: RhythmAction | CareAction) => Visual[];

interface DiaryPanelProps {
  state: PlayerState;
  perform: PlayFn;
}

const TYPE_ORDER: readonly RhythmEventType[] = ['sleep', 'meal', 'fresh_air'];
const CATEGORY_ORDER: readonly MealCategory[] = ['snack', 'dish', 'drink'];
const SHOWN_ENTRIES = 8;

const nowIso = () => new Date().toISOString();

function newId(): string {
  const cryptoApi = globalThis.crypto as Crypto | undefined;
  return cryptoApi?.randomUUID ? cryptoApi.randomUUID() : `rec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function toLocalInput(iso: string | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function clock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

function dayAndClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
}

/** Neutral one-line description. Times only; no totals, no judgement. */
function lineOf(event: RhythmEvent): string {
  if (event.type === 'sleep') {
    if (event.startAt && event.endAt) return `${UI_COPY.rhythm.types.sleep}: с ${clock(event.startAt)} до ${clock(event.endAt)}`;
    if (event.startAt) return `${UI_COPY.rhythm.types.sleep}: с ${clock(event.startAt)}, утром ещё не отмечено`;
    return `${UI_COPY.rhythm.types.sleep}: проснулась в ${clock(event.occurredAt)}`;
  }
  if (event.type === 'meal' && event.category) {
    return `${UI_COPY.rhythm.categories[event.category]} · ${clock(event.occurredAt)}`;
  }
  return `${UI_COPY.rhythm.types[event.type]} · ${clock(event.occurredAt)}`;
}

interface FormState {
  type: RhythmEventType;
  occurredAt: string;
  startAt: string;
  endAt: string;
  category: MealCategory | '';
  note: string;
}

function blankForm(type: RhythmEventType = 'meal'): FormState {
  return { type, occurredAt: toLocalInput(nowIso()), startAt: '', endAt: '', category: '', note: '' };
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
  const draft: RhythmDraft = { type: form.type, occurredAt: fromLocalInput(form.occurredAt) };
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

/** Бортовой дневник on the bridge: today's neutral lines, and a quiet way to add a missed record. */
export function DiaryPanel({ state, perform }: DiaryPanelProps) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(blankForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const events = [...state.rhythmEvents].sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
  const shown = events.slice(0, SHOWN_ENTRIES);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setForm((current) => ({ ...blankForm(current.type) }));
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
    setOpen(true);
    setError(null);
  }

  function togglePause() {
    run({ type: 'diary/setPaused', paused: !state.diaryPaused, now: nowIso() });
  }

  function remove(id: string) {
    run({ type: 'rhythm/delete', id, now: nowIso() });
    setConfirmId(null);
    if (editingId === id) resetForm();
  }

  return (
    <section className="diary" aria-labelledby="diary-title">
      <h3 id="diary-title" className="panel__title">{UI_COPY.bridge.diaryTitle}</h3>

      <div className="row-actions">
        <Button variant="ghost" aria-pressed={state.diaryPaused} onClick={togglePause}>
          {state.diaryPaused ? UI_COPY.bridge.pauseOff : UI_COPY.bridge.pauseOn}
        </Button>
      </div>
      {state.diaryPaused ? <p className="yozi-card__meta">{UI_COPY.bridge.pausedNote}</p> : null}

      {shown.length === 0 ? (
        <p className="empty">{UI_COPY.bridge.diaryEmpty}</p>
      ) : (
        <ul className="diary__list">
          {shown.map((event) => (
            <li key={event.id} className="diary__item">
              <span className="diary__line">{lineOf(event)}</span>
              {event.note ? <span className="diary__note">{event.note}</span> : null}
              <span className="row-actions diary__actions">
                {confirmId === event.id ? (
                  <>
                    <Button variant="ghost" onClick={() => setConfirmId(null)}>{UI_COPY.rhythm.keep}</Button>
                    <Button variant="secondary" onClick={() => remove(event.id)}>{UI_COPY.rhythm.confirmRemove}</Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" onClick={() => startEdit(event)}>{UI_COPY.rhythm.edit}</Button>
                    <Button variant="ghost" onClick={() => setConfirmId(event.id)}>{UI_COPY.rhythm.remove}</Button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {events.length > 0 ? (
        <p className="yozi-card__meta diary__last">{UI_COPY.bridge.diaryLast(dayAndClock(events[0]!.occurredAt))}</p>
      ) : null}

      {!open ? (
        <div className="row-actions">
          <Button variant="ghost" onClick={() => setOpen(true)}>{UI_COPY.bridge.backfill}</Button>
        </div>
      ) : (
        <div className="stack diary__form" style={{ gap: 12 }}>
          <h4 className="panel__title" style={{ margin: 0 }}>
            {editingId ? UI_COPY.rhythm.editTitle : UI_COPY.bridge.backfill}
          </h4>

          <div className="tabs" role="group" aria-label={UI_COPY.bridge.backfill}>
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

          <label className="field">
            <span className="field__label">{UI_COPY.rhythm.date}</span>
            <input className="field__input" type="datetime-local" value={form.occurredAt} onChange={(e) => update('occurredAt', e.target.value)} />
          </label>

          {form.type === 'sleep' ? (
            <>
              <label className="field">
                <span className="field__label">{UI_COPY.rhythm.start}</span>
                <input className="field__input" type="datetime-local" value={form.startAt} onChange={(e) => update('startAt', e.target.value)} />
              </label>
              <label className="field">
                <span className="field__label">{UI_COPY.rhythm.end}</span>
                <input className="field__input" type="datetime-local" value={form.endAt} onChange={(e) => update('endAt', e.target.value)} />
              </label>
            </>
          ) : null}

          {form.type === 'meal' ? (
            <label className="field">
              <span className="field__label">{UI_COPY.rhythm.category}</span>
              <select className="field__input" value={form.category} onChange={(e) => update('category', e.target.value as MealCategory | '')}>
                <option value="">{UI_COPY.rhythm.categoryNone}</option>
                {CATEGORY_ORDER.map((category) => (
                  <option key={category} value={category}>{UI_COPY.rhythm.categories[category]}</option>
                ))}
              </select>
            </label>
          ) : null}

          {error ? <p className="notice" role="alert" style={{ margin: 0 }}>{error}</p> : null}

          <div className="row-actions">
            <Button variant="ghost" onClick={() => { resetForm(); setOpen(false); }}>{UI_COPY.rhythm.cancel}</Button>
            <Button variant="primary" onClick={save} disabled={!form.occurredAt}>
              {editingId ? UI_COPY.rhythm.saveEdit : UI_COPY.rhythm.save}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
