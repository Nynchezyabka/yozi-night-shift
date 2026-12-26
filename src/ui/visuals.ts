// Turns engine visual events into text. The engine never holds UI strings.
import type { NoticeCode, Visual } from '../game/actions';
import { UI_COPY } from '../content/copy';
import { ROZITTA_LINES } from '../content/quotes';

const NOTICE_TEXT: Record<NoticeCode, string> = {
  unknownRecipe: ROZITTA_LINES.replicatorUnknown,
  unknownLocation: ROZITTA_LINES.unknownLocation,
  unknownArtifact: ROZITTA_LINES.unknownArtifact,
  artifactNotHere: ROZITTA_LINES.artifactNotHere,
};

/** The first reaction or notice as a speech line, or null. */
export function messageFrom(visuals: Visual[]): string | null {
  for (const visual of visuals) {
    if (visual.kind === 'reaction') return visual.text;
    if (visual.kind === 'notice') return NOTICE_TEXT[visual.code];
  }
  return null;
}

/** The reward chip text, e.g. «Прогресс исследований +1», or null. */
export function rewardFrom(visuals: Visual[]): string | null {
  for (const visual of visuals) {
    if (visual.kind === 'reward') return `${UI_COPY.rewardResearch} +${visual.amount}`;
  }
  return null;
}

/** The artifact id found in this action, or null. */
export function artifactIdFrom(visuals: Visual[]): string | null {
  for (const visual of visuals) {
    if (visual.kind === 'artifact') return visual.artifactId;
  }
  return null;
}
