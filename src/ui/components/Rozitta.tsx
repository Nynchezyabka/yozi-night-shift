import { rozittaGrid, ROZITTA_PALETTE, type RozittaMood } from '../assets/sprites';
import { PixelSprite } from './PixelSprite';

interface RozittaProps {
  message: string;
  mood?: RozittaMood;
}

/** Rozitta the archivist with her speech bubble. The message is plain text, never markup. */
export function Rozitta({ message, mood = 'idle' }: RozittaProps) {
  return (
    <div className="rozitta">
      <div className="rozitta__sprite">
        <PixelSprite
          rows={rozittaGrid(mood)}
          palette={ROZITTA_PALETTE}
          pixelSize={5}
          label="Розитта, архивариус"
        />
      </div>
      <p className="rozitta__bubble" role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
