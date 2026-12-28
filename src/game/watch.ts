// 5-day watches (03 «Йози и 5-дневные вахты»). Pure logic: no React, no storage.
// Roles are read from calendar days, never from single events, and a quiet window never removes anything.
import { ROLE_ORDER } from './content/yozi';
import { WATCH_CONFIG } from './content/config';
import type { DayEvidence, PlayerState, YoziRoleKey } from './types';

/** Local calendar day as YYYY-MM-DD. Days are counted in the player's local time. */
export function dayKeyOf(iso: string): string {
  const date = new Date(iso);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function keyOfDaysAgo(now: string, daysAgo: number): string {
  const base = new Date(now);
  return dayKeyOf(new Date(base.getFullYear(), base.getMonth(), base.getDate() - daysAgo).toISOString());
}

/** The last WATCH_CONFIG.windowDays calendar days, today included. */
export function windowKeys(now: string): string[] {
  return Array.from({ length: WATCH_CONFIG.windowDays }, (_, i) => keyOfDaysAgo(now, i));
}

function emptyDay(): DayEvidence {
  return { warmStop: false, expedition: false, kinds: [] };
}

/** Which role signals a given day carries. Fresh-air diary records count for the scout. */
function dayFlags(state: PlayerState, key: string): Record<YoziRoleKey, boolean> {
  const evidence = state.gameDays[key] ?? emptyDay();
  const freshAir = state.rhythmEvents.some((event) => event.type === 'fresh_air' && dayKeyOf(event.occurredAt) === key);
  return {
    cook_gardener: evidence.warmStop,
    branch_scout: evidence.expedition || freshAir,
    alarm_gremlin: evidence.kinds.length >= WATCH_CONFIG.gremlinMinKinds,
  };
}

/** Number of different days in the current window on which each role had a signal. */
export function activeDaysByRole(state: PlayerState, now: string): Record<YoziRoleKey, number> {
  const counts: Record<YoziRoleKey, number> = { cook_gardener: 0, branch_scout: 0, alarm_gremlin: 0 };
  for (const key of windowKeys(now)) {
    const flags = dayFlags(state, key);
    for (const role of ROLE_ORDER) if (flags[role]) counts[role] += 1;
  }
  return counts;
}

/** The role that leads the current window: most active days, ties by ROLE_ORDER. Null when nothing is steady. */
export function leadRole(state: PlayerState, now: string): YoziRoleKey | null {
  const counts = activeDaysByRole(state, now);
  let best: YoziRoleKey | null = null;
  for (const role of ROLE_ORDER) {
    if (counts[role] < WATCH_CONFIG.minActiveDays) continue;
    if (best === null || counts[role] > counts[best]) best = role;
  }
  return best;
}

/**
 * Daily recalculation. Opens roles whose pattern is steady now and keeps every role opened before.
 * Drops game evidence older than keepDays. Returns the same reference when nothing changed.
 */
export function refreshPatterns(state: PlayerState, now: string): PlayerState {
  const counts = activeDaysByRole(state, now);
  const opened = ROLE_ORDER.filter((role) => state.unlockedRoles.includes(role) || counts[role] >= WATCH_CONFIG.minActiveDays);

  const cutoff = keyOfDaysAgo(now, WATCH_CONFIG.keepDays);
  const gameDays = Object.fromEntries(Object.entries(state.gameDays).filter(([key]) => key >= cutoff));
  const prunedChanged = Object.keys(gameDays).length !== Object.keys(state.gameDays).length;

  const rolesChanged = opened.length !== state.unlockedRoles.length;
  if (!rolesChanged && !prunedChanged) return state;
  return { ...state, unlockedRoles: opened, gameDays };
}

/** Records one game action for today's evidence. Booleans and distinct kinds only. */
export function recordGameEvidence(
  state: PlayerState,
  now: string,
  evidence: { kind: string; warmStop?: boolean; expedition?: boolean },
): PlayerState {
  const key = dayKeyOf(now);
  const previous = state.gameDays[key] ?? emptyDay();
  const next: DayEvidence = {
    warmStop: previous.warmStop || evidence.warmStop === true,
    expedition: previous.expedition || evidence.expedition === true,
    kinds: previous.kinds.includes(evidence.kind) ? previous.kinds : [...previous.kinds, evidence.kind],
  };
  // Nothing new today: keep the same reference so repeats stay silent (no save, no notification).
  const unchanged =
    state.gameDays[key] !== undefined &&
    next.warmStop === previous.warmStop &&
    next.expedition === previous.expedition &&
    next.kinds.length === previous.kinds.length;
  if (unchanged) return state;
  return { ...state, gameDays: { ...state.gameDays, [key]: next } };
}

export type RoleStatus = 'lead' | 'open' | 'quiet';

/** What the crew screen shows: a status per role, never a number. */
export function roleView(state: PlayerState, now: string): { key: YoziRoleKey; status: RoleStatus }[] {
  const lead = leadRole(state, now);
  return ROLE_ORDER.map((key) => ({
    key,
    status: key === lead ? 'lead' : state.unlockedRoles.includes(key) ? 'open' : 'quiet',
  }));
}
