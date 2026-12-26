import { YOZI_PALETTES } from '../../game/content/yozi';
import { YOZI_PALETTE, YOZI_ROWS } from '../assets/sprites';
import type { YoziState } from '../../game/types';
import { PixelSprite } from './PixelSprite';

interface YoziAvatarProps {
  yozi: YoziState;
  pixelSize?: number;
}

export function YoziAvatar({ yozi, pixelSize = 5 }: YoziAvatarProps) {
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
