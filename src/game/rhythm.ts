// Бортовой дневник: records of sleep, meals and fresh air (D-002, D-004, D-014, ред. 4 D-096..D-098).
// Pure engine. No counts, norms, ratings or evaluations of sleep or food. No streaks, no reminders.
// Sleep is started and ended by taps only (D-098). A closed sleep queues one morning radiogram (not a quality score).
import {
  DEFAULT_CARE_CONTENT,
  reactionVisual,
  researchReward,
  unchanged,
  wasRecorded,
  withResearch,
  type CareContent,
  type CareResult,
  type NoticeCode,
  type Visual,
} from './actions';
import { BEACON_RADIOGRAM, BEACON_SECTOR_ID, RADIOGRAMS } from './content/radiograms';
import type { GameEventType } from './events';
import type { ActionRecord, JournalEntry, MealCategory, PlayerState, RhythmEvent, RhythmEventType } from './types';

export const RHYTHM_NOTE_MAX_LENGTH = 140;
const MEAL_CATEGORIES: readonly MealCategory[] = ['snack', 'dish', 'drink'];

/** What the player typed. The engine trims, validates and stores only what is allowed for the type. */
export interface RhythmDraft {
  type: RhythmEventType;
  occurredAt: string;
  startAt?: string;
  endAt?: string;
  category?: MealCategory;
  note?: string;
}

export type RhythmAction =
  | { type: 'sleep/start'; id: string; now: string }
  | { type: 'sleep/end'; now: string }
  | { type: 'rhythm/add'; id: string; draft: RhythmDraft; now: string }
  | { type: 'rhythm/update'; id: string; draft: RhythmDraft; now: string }
  | { type: 'rhythm/delete'; id: string; now: string }
  | { type: 'radiogram/read'; now: string }
  | { type: 'diary/setPaused'; paused: boolean; now: string };

export type RhythmActionType = RhythmAction['type'];

function isValidIso(value: string | undefined): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

/** Returns a notice code when the draft cannot be stored, otherwise null. */
export function validateDraft(draft: RhythmDraft): NoticeCode | null {
  if (!isValidIso(draft.occurredAt)) return 'rhythmInvalidTime';
  if (draft.startAt !== undefined && draft.startAt !== '' && !isValidIso(draft.startAt)) return 'rhythmInvalidTime';
  if (draft.endAt !== undefined && draft.endAt !== '' && !isValidIso(draft.endAt)) return 'rhythmInvalidTime';
  if (draft.startAt && draft.endAt && Date.parse(draft.endAt) <= Date.parse(draft.startAt)) return 'rhythmInvalidRange';
  if (draft.note !== undefined && draft.note.trim().length > RHYTHM_NOTE_MAX_LENGTH) return 'rhythmNoteTooLong';
  return null;
}

/** Keeps only the fields that belong to the type. Sleep may carry a range; meals may carry a category. */
export function normalizeDraft(draft: RhythmDraft): Omit<RhythmEvent, 'id' | 'createdAt' | 'updatedAt'> {
  const note = draft.note?.trim();
  const base = {
    type: draft.type,
    occurredAt: draft.occurredAt,
    ...(note ? { note } : {}),
  };
  if (draft.type === 'sleep') {
    return {
      ...base,
      ...(draft.startAt ? { startAt: draft.startAt } : {}),
      ...(draft.endAt ? { endAt: draft.endAt } : {}),
    };
  }
  if (draft.type === 'meal' && draft.category && MEAL_CATEGORIES.includes(draft.category)) {
    return { ...base, category: draft.category };
  }
  return base;
}

function noticeResult(state: PlayerState, code: NoticeCode): CareResult {
  return unchanged(state, [{ kind: 'notice', code }]);
}

/** A sleep that started and has not ended yet. */
function openSleepOf(state: PlayerState): RhythmEvent | undefined {
  return [...state.rhythmEvents]
    .filter((event) => event.type === 'sleep' && event.startAt && !event.endAt)
    .sort((a, b) => Date.parse(b.startAt ?? b.occurredAt) - Date.parse(a.startAt ?? a.occurredAt))[0];
}

/** «Иду спать»: starts a sleep record with the current time. Nothing is queued until the morning. */
function startSleep(state: PlayerState, action: Extract<RhythmAction, { type: 'sleep/start' }>): CareResult {
  if (state.rhythmEvents.some((event) => event.id === action.id)) return unchanged(state, []);
  if (openSleepOf(state)) return unchanged(state, []);
  const event: RhythmEvent = {
    id: action.id,
    type: 'sleep',
    occurredAt: action.now,
    startAt: action.now,
    createdAt: action.now,
    updatedAt: action.now,
  };
  const next: PlayerState = { ...state, lastSeenAt: action.now, rhythmEvents: [...state.rhythmEvents, event] };
  return { state: next, visuals: [reactionVisual('sleepStart', state)], events: ['RHYTHM_EVENT_ADDED'] };
}

/** «Доброе утро»: closes the open sleep (or records a wake-up alone) and queues one radiogram. */
function endSleep(state: PlayerState, action: Extract<RhythmAction, { type: 'sleep/end' }>): CareResult {
  const open = openSleepOf(state);
  if (open) {
    const closed: RhythmEvent = { ...open, endAt: action.now, updatedAt: action.now };
    const next: PlayerState = {
      ...state,
      lastSeenAt: action.now,
      rhythmEvents: state.rhythmEvents.map((event) => (event.id === open.id ? closed : event)),
      radiogramQueue: [...state.radiogramQueue, open.id],
    };
    return { state: next, visuals: [reactionVisual('sleepEnd', state)], events: ['RHYTHM_EVENT_UPDATED'] };
  }
  // Morning without an evening tap: the wake-up is still a record, without a start time and without blame.
  const id = `sleep-wake-${action.now}`;
  if (state.rhythmEvents.some((event) => event.id === id)) return unchanged(state, []);
  const event: RhythmEvent = { id, type: 'sleep', occurredAt: action.now, endAt: action.now, createdAt: action.now, updatedAt: action.now };
  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    rhythmEvents: [...state.rhythmEvents, event],
    radiogramQueue: [...state.radiogramQueue, id],
  };
  return { state: next, visuals: [reactionVisual('sleepEnd', state)], events: ['RHYTHM_EVENT_ADDED'] };
}

function addEvent(state: PlayerState, action: Extract<RhythmAction, { type: 'rhythm/add' }>): CareResult {
  const invalid = validateDraft(action.draft);
  if (invalid) return noticeResult(state, invalid);
  // Same id twice (double submit): nothing changes.
  if (state.rhythmEvents.some((event) => event.id === action.id)) return unchanged(state, []);

  const event: RhythmEvent = { id: action.id, ...normalizeDraft(action.draft), createdAt: action.now, updatedAt: action.now };
  // A closed sleep (backfill with an end or a single time) queues one radiogram. An open sleep does not.
  const isClosedSleep = event.type === 'sleep' && !(event.startAt && !event.endAt);
  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    rhythmEvents: [...state.rhythmEvents, event],
    radiogramQueue: isClosedSleep ? [...state.radiogramQueue, event.id] : state.radiogramQueue,
  };
  return {
    state: next,
    visuals: [reactionVisual(isClosedSleep ? 'sleepRecorded' : 'rhythmSaved', state)],
    events: ['RHYTHM_EVENT_ADDED'],
  };
}

function updateEvent(state: PlayerState, action: Extract<RhythmAction, { type: 'rhythm/update' }>): CareResult {
  const existing = state.rhythmEvents.find((event) => event.id === action.id);
  if (!existing) return noticeResult(state, 'rhythmNotFound');
  if (action.draft.type !== existing.type) return noticeResult(state, 'rhythmTypeLocked');
  const invalid = validateDraft(action.draft);
  if (invalid) return noticeResult(state, invalid);

  const updated: RhythmEvent = {
    ...existing,
    ...normalizeDraft(action.draft),
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: action.now,
  };
  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    rhythmEvents: state.rhythmEvents.map((event) => (event.id === existing.id ? updated : event)),
  };
  return { state: next, visuals: [reactionVisual('rhythmSaved', state)], events: ['RHYTHM_EVENT_UPDATED'] };
}

function deleteEvent(state: PlayerState, action: Extract<RhythmAction, { type: 'rhythm/delete' }>): CareResult {
  if (!state.rhythmEvents.some((event) => event.id === action.id)) return noticeResult(state, 'rhythmNotFound');
  // Deleting a sleep record also removes its unread radiogram. Nothing else is affected.
  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    rhythmEvents: state.rhythmEvents.filter((event) => event.id !== action.id),
    radiogramQueue: state.radiogramQueue.filter((id) => id !== action.id),
  };
  return { state: next, visuals: [], events: ['RHYTHM_EVENT_DELETED'] };
}

function readRadiogram(state: PlayerState, action: Extract<RhythmAction, { type: 'radiogram/read' }>, content: CareContent): CareResult {
  const [sleepId, ...rest] = state.radiogramQueue;
  if (!sleepId) return noticeResult(state, 'radiogramNotFound');

  const radiogramCount = state.journalEntries.filter((entry) => entry.type === 'RADIOGRAM').length;
  // The first radiogram reveals the beacon route once (D-023); later ones rotate through the texts.
  const beaconFirst = !state.unlockedSectors.includes(BEACON_SECTOR_ID);
  const text = beaconFirst ? BEACON_RADIOGRAM : (RADIOGRAMS[radiogramCount % RADIOGRAMS.length] ?? RADIOGRAMS[0] ?? '');

  const journalId = `journal-radiogram-${sleepId}`;
  const journalEntries: JournalEntry[] = state.journalEntries.some((entry) => entry.id === journalId)
    ? state.journalEntries
    : [
        ...state.journalEntries,
        {
          id: journalId,
          type: 'RADIOGRAM',
          title: 'Утренняя радиограмма',
          body: text,
          createdAt: action.now,
          relatedEntityIds: [sleepId],
        },
      ];

  // One reward per radiogram, even if the id were ever queued twice.
  const rewardKey = `radiogram:${sleepId}`;
  const rewarded = wasRecorded(state, rewardKey);
  const amount = rewarded ? 0 : content.rewards.radiogramRead.researchPoints;
  const record: ActionRecord = {
    id: `act-${rewardKey}`,
    shiftId: state.currentShiftId,
    actionType: 'radiogram/read',
    createdAt: action.now,
    rewardIds: rewarded ? [] : [`research:${rewardKey}`],
    idempotencyKey: rewardKey,
  };
  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    progress: amount > 0 ? withResearch(state, amount) : state.progress,
    radiogramQueue: rest,
    unlockedSectors: beaconFirst ? [...state.unlockedSectors, BEACON_SECTOR_ID] : state.unlockedSectors,
    journalEntries,
    completedActions: rewarded ? state.completedActions : [...state.completedActions, record],
  };
  const visuals: Visual[] = [{ kind: 'radiogram', text }];
  if (amount > 0) visuals.push(researchReward(amount));
  const events: GameEventType[] = ['RADIOGRAM_READ'];
  if (journalEntries !== state.journalEntries) events.push('JOURNAL_ENTRY_ADDED');
  return { state: next, visuals, events };
}

export function applyRhythmAction(
  state: PlayerState,
  action: RhythmAction,
  content: CareContent = DEFAULT_CARE_CONTENT,
): CareResult {
  switch (action.type) {
    case 'sleep/start':
      return startSleep(state, action);
    case 'sleep/end':
      return endSleep(state, action);
    case 'rhythm/add':
      return addEvent(state, action);
    case 'rhythm/update':
      return updateEvent(state, action);
    case 'rhythm/delete':
      return deleteEvent(state, action);
    case 'radiogram/read':
      return readRadiogram(state, action, content);
    case 'diary/setPaused':
      return { state: { ...state, lastSeenAt: action.now, diaryPaused: action.paused }, visuals: [], events: [] };
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}
