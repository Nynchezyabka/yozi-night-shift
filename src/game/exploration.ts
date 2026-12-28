// Exploration engine: land on a point, find one artifact per scene option, complete a sector for its key.
// Pure functions. Found items live in inventory and are never removed. Each artifact pays research once, ever.
import { reactionVisual, unchanged, type CareResult, type Visual } from './actions';
import { ARTIFACTS, LOCATIONS, SECTORS, type ArtifactDef, type LocationDef, type SectorDef } from './content/exploration';
import { JOURNAL_TEXT } from './content/texts';
import { REWARDS, type RewardTable } from './content/config';
import type { GameEventType } from './events';
import type { ActionRecord, JournalEntry, PlayerState } from './types';

export type ExplorationAction =
  | { type: 'expedition/land'; locationId: string; now: string }
  | { type: 'expedition/find'; locationId: string; artifactId: string; now: string };

export interface ExplorationContent {
  sectors: readonly SectorDef[];
  locations: readonly LocationDef[];
  artifacts: readonly ArtifactDef[];
  rewards: RewardTable;
}

export const DEFAULT_EXPLORATION_CONTENT: ExplorationContent = {
  sectors: SECTORS,
  locations: LOCATIONS,
  artifacts: ARTIFACTS,
  rewards: REWARDS,
};

export const artifactItemId = (artifactId: string) => `artifact-${artifactId}`;
export const locationJournalId = (locationId: string) => `journal-location-${locationId}`;
export const artifactJournalId = (artifactId: string) => `journal-artifact-${artifactId}`;
export const sectorJournalId = (sectorId: string) => `journal-sector-${sectorId}`;

export function isArtifactFound(state: PlayerState, artifactId: string): boolean {
  return state.inventory.includes(artifactItemId(artifactId));
}

export function isLocationVisited(state: PlayerState, locationId: string): boolean {
  return state.journalEntries.some((entry) => entry.id === locationJournalId(locationId));
}

function journalEntry(
  id: string,
  type: string,
  title: string,
  body: string,
  now: string,
  relatedEntityIds: string[],
): JournalEntry {
  return { id, type, title, body, createdAt: now, relatedEntityIds };
}

function applyLand(
  state: PlayerState,
  action: Extract<ExplorationAction, { type: 'expedition/land' }>,
  content: ExplorationContent,
): CareResult {
  const location = content.locations.find((item) => item.id === action.locationId);
  if (!location) return unchanged(state, [{ kind: 'notice', code: 'unknownLocation' }]);

  const reaction = reactionVisual('expeditionLand', state);
  if (isLocationVisited(state, location.id)) {
    return unchanged(state, [reaction], ['EXPEDITION_STARTED']);
  }

  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    journalEntries: [
      ...state.journalEntries,
      journalEntry(locationJournalId(location.id), 'LOCATION', location.name, location.description, action.now, [location.id]),
    ],
  };
  return {
    state: next,
    visuals: [reaction],
    events: ['EXPEDITION_STARTED', 'LOCATION_DISCOVERED', 'JOURNAL_ENTRY_ADDED'],
  };
}

function applyFind(
  state: PlayerState,
  action: Extract<ExplorationAction, { type: 'expedition/find' }>,
  content: ExplorationContent,
): CareResult {
  const artifact = content.artifacts.find((item) => item.id === action.artifactId);
  if (!artifact) return unchanged(state, [{ kind: 'notice', code: 'unknownArtifact' }]);
  if (artifact.locationId !== action.locationId) {
    return unchanged(state, [{ kind: 'notice', code: 'artifactNotHere' }]);
  }
  if (isArtifactFound(state, artifact.id)) {
    return unchanged(state, [reactionVisual('artifactAlready', state)]);
  }

  const events: GameEventType[] = ['ARTIFACT_DISCOVERED'];
  let journalEntries = state.journalEntries;

  // A find on a point that was never landed on still records the visit, so the journal stays consistent.
  const location = content.locations.find((item) => item.id === artifact.locationId);
  if (location && !isLocationVisited(state, location.id)) {
    journalEntries = [
      ...journalEntries,
      journalEntry(locationJournalId(location.id), 'LOCATION', location.name, location.description, action.now, [location.id]),
    ];
    events.push('LOCATION_DISCOVERED', 'JOURNAL_ENTRY_ADDED');
  }

  journalEntries = [
    ...journalEntries,
    journalEntry(artifactJournalId(artifact.id), 'ARTIFACT', artifact.name, artifact.description, action.now, [
      artifact.id,
      artifact.locationId,
    ]),
  ];
  events.push('JOURNAL_ENTRY_ADDED');

  const artifactAmount = content.rewards.artifactFound.researchPoints;
  const artifactRecord: ActionRecord = {
    id: `act-artifact:${artifact.id}`,
    shiftId: state.currentShiftId,
    actionType: 'expedition/find',
    createdAt: action.now,
    rewardIds: [`research:artifact:${artifact.id}`],
    idempotencyKey: `artifact:${artifact.id}`,
  };
  let inventory = [...state.inventory, artifactItemId(artifact.id)];
  let completedActions = [...state.completedActions, artifactRecord];

  // Sector completion: every artifact of every point of this sector is now found.
  const sector = content.sectors.find((item) => item.id === artifact.sectorId);
  const sectorReady =
    sector !== undefined &&
    sector.locationIds.length > 0 &&
    sector.locationIds.every((locationId) =>
      content.artifacts
        .filter((item) => item.locationId === locationId)
        .every((item) => item.id === artifact.id || isArtifactFound(state, item.id)),
    ) &&
    !inventory.includes(sector.keyId);

  let sectorAmount = 0;
  const visuals: Visual[] = [];
  if (sector && sectorReady) {
    sectorAmount = content.rewards.sectorComplete.researchPoints;
    inventory = [...inventory, sector.keyId];
    journalEntries = [
      ...journalEntries,
      journalEntry(
        sectorJournalId(sector.id),
        'SECTOR',
        JOURNAL_TEXT.sectorTitle(sector.name),
        JOURNAL_TEXT.sectorBody(sector.keyName),
        action.now,
        [sector.id, sector.keyId],
      ),
    ];
    completedActions = [
      ...completedActions,
      {
        id: `act-sector:${sector.id}`,
        shiftId: state.currentShiftId,
        actionType: 'expedition/find',
        createdAt: action.now,
        rewardIds: [`research:sector:${sector.id}`],
        idempotencyKey: `sector:${sector.id}`,
      },
    ];
    events.push('JOURNAL_ENTRY_ADDED');
    visuals.push(reactionVisual('sectorComplete', state));
  } else {
    visuals.push(reactionVisual('artifactFound', state));
  }

  visuals.push({ kind: 'artifact', artifactId: artifact.id });
  const total = artifactAmount + sectorAmount;
  visuals.push({ kind: 'reward', resource: 'research', amount: total });
  if (sector && sectorReady) visuals.push({ kind: 'sectorComplete', sectorId: sector.id });

  const next: PlayerState = {
    ...state,
    lastSeenAt: action.now,
    progress: { ...state.progress, researchPoints: state.progress.researchPoints + total },
    inventory,
    journalEntries,
    completedActions,
  };
  return { state: next, visuals, events };
}

export function applyExplorationAction(
  state: PlayerState,
  action: ExplorationAction,
  content: ExplorationContent = DEFAULT_EXPLORATION_CONTENT,
): CareResult {
  switch (action.type) {
    case 'expedition/land':
      return applyLand(state, action, content);
    case 'expedition/find':
      return applyFind(state, action, content);
    default: {
      const _exhaustive: never = action;
      return _exhaustive;
    }
  }
}

// ---- Read-only views for the UI. They derive everything from state and content. ----

export type LocationStatus = 'new' | 'visited' | 'partial' | 'complete';

export interface LocationView {
  def: LocationDef;
  status: LocationStatus;
  visited: boolean;
  artifacts: { def: ArtifactDef; found: boolean }[];
  foundCount: number;
}

export interface SectorView {
  def: SectorDef;
  locations: LocationView[];
  foundCount: number;
  totalCount: number;
  complete: boolean;
  /** Open: the first sector, or the previous key is held, or the sector's own signal was received (D-023). */
  open: boolean;
  keyHeld: boolean;
}

function locationView(state: PlayerState, content: ExplorationContent, locationId: string): LocationView | null {
  const def = content.locations.find((item) => item.id === locationId);
  if (!def) return null;
  const artifacts = content.artifacts
    .filter((item) => item.locationId === locationId)
    .map((item) => ({ def: item, found: isArtifactFound(state, item.id) }));
  const foundCount = artifacts.filter((item) => item.found).length;
  const visited = isLocationVisited(state, locationId);
  const status: LocationStatus =
    artifacts.length > 0 && foundCount === artifacts.length
      ? 'complete'
      : foundCount > 0
        ? 'partial'
        : visited
          ? 'visited'
          : 'new';
  return { def, status, visited, artifacts, foundCount };
}

export function sectorViews(
  state: PlayerState,
  content: ExplorationContent = DEFAULT_EXPLORATION_CONTENT,
): SectorView[] {
  const views: SectorView[] = [];
  content.sectors.forEach((sector, index) => {
    const locations = sector.locationIds
      .map((locationId) => locationView(state, content, locationId))
      .filter((view): view is LocationView => view !== null);
    const foundCount = locations.reduce((sum, location) => sum + location.foundCount, 0);
    const totalCount = locations.reduce((sum, location) => sum + location.artifacts.length, 0);
    const complete = totalCount > 0 && foundCount === totalCount;
    const previous = views[index - 1];
    // A sector opens when the previous sector's key is held; that key is granted only on full completion.
    const open = index === 0 || previous?.keyHeld === true || state.unlockedSectors.includes(sector.id);
    views.push({
      def: sector,
      locations,
      foundCount,
      totalCount,
      complete,
      open,
      keyHeld: state.inventory.includes(sector.keyId),
    });
  });
  return views;
}
