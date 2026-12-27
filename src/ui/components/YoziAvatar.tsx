import { YOZI_PALETTES } from '../../game/content/yozi';
import { YOZI_PALETTE, YOZI_ROWS } from '../assets/sprites';
import { ART, artUrl } from '../assets/art';
import type { YoziState } from '../../game/types';
import { PixelSprite } from './PixelSprite';

/** Painted art by yozi id. Creatures without art fall back to the pixel grid. */
const YOZI_ART: Record<string, string> = {
  'yozi-starter-01': ART.yoziTishaIdle,
};

interface YoziAvatarProps {
  yozi: YoziState;
  pixelSize?: number;
}

export function YoziAvatar({ yozi, pixelSize = 5 }: YoziAvatarProps) {
  const art = YOZI_ART[yozi.id];
  if (art) {
    return <img className="yozi-art" src={artUrl(art)} alt={`Йози ${yozi.name}`} draggable={false} />;
  }
  const body = YOZI_PALETTES[yozi.appearance.paletteKey]?.body ?? '#5fd1c0';
  return (
    <PixelSprite
      rows={YOZI_ROWS}
      palette={YOZI_PALETTE(body)}
      pixelSize={pixelSize}
      label={`Йози ${yozi.name}`}
    />
  );
}
