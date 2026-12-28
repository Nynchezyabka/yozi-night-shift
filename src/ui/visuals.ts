// Turns engine visual events into text. The engine never holds UI strings.
import type { NoticeCode, Visual } from '../game/actions';
import { UI_COPY } from '../content/copy';
import { ROZITTA_LINES } from '../content/quotes';

const NOTICE_TEXT: Record<NoticeCode, string> = {
  unknownItem: ROZITTA_LINES.unknownItem,
  unknownLocation: ROZITTA_LINES.unknownLocation,
  unknownArtifact: ROZITTA_LINES.unknownArtifact,
  artifactNotHere: ROZITTA_LINES.artifactNotHere,
  purchaseNotReady: ROZITTA_LINES.purchaseNotReady,
  purchaseDone: ROZITTA_LINES.purchaseDone,
  purchaseNoPoints: ROZITTA_LINES.purchaseNoPoints,
  rhythmInvalidTime: 'Проверь дату и время.',
  rhythmInvalidRange: 'Конец сна должен быть позже начала.',
  rhythmNoteTooLong: 'Заметка длиннее 140 знаков.',
  rhythmNotFound: 'Такой записи уже нет.',
  diaryPaused: UI_COPY.bridge.pausedNote,
  rhythmTypeLocked: 'Тип записи не меняется. Удали и создай заново.',
  radiogramNotFound: 'Радиограмм пока нет.',
};

/** The notice code of the first notice, or null. The UI maps codes to its own copy. */
export function noticeCodeFrom(visuals: Visual[]): NoticeCode | null {
  for (const visual of visuals) {
    if (visual.kind === 'notice') return visual.code;
  }
  return null;
}

/** The radiogram text delivered by a read action, or null. */
export function radiogramFrom(visuals: Visual[]): string | null {
  for (const visual of visuals) {
    if (visual.kind === 'radiogram') return visual.text;
  }
  return null;
}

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
