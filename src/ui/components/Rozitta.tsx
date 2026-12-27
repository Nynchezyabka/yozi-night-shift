import { rozittaGrid, ROZITTA_PALETTE, type RozittaMood } from '../assets/sprites';
import { PixelSprite } from './PixelSprite';

interface RozittaProps {
  message: string;
  mood?: RozittaMood;
}

/**
 * Pixel data cloud behind the robo-frog. Decorative only.
 * Built from square steps so it matches the pixel style.
 */
function DataCloud() {
  return (
    <svg className="rozitta__cloud" viewBox="0 0 16 10" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      <rect x="3" y="4" width="10" height="4" />
      <rect x="2" y="5" width="12" height="3" />
      <rect x="5" y="2" width="5" height="3" />
      <rect x="9" y="3" width="3" height="2" />
      <rect x="4" y="7" width="1" height="1" className="rozitta__bit" />
      <rect x="11" y="6" width="1" height="1" className="rozitta__bit" />
      <rect x="7" y="8" width="1" height="1" className="rozitta__bit" />
    </svg>
  );
}

/** Rozitta the archivist with her speech bubble. The message is plain text, never markup. */
export function Rozitta({ message, mood = 'idle' }: RozittaProps) {
  return (
    <div className="rozitta">
      <div className="rozitta__stage">
        <DataCloud />
        <div className="rozitta__sprite">
          <PixelSprite
            rows={rozittaGrid(mood)}
            palette={ROZITTA_PALETTE}
            pixelSize={5}
            label="Розитта, архивариус"
          />
        </div>
      </div>
      <p className="rozitta__bubble" role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
