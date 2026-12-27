import { ART, artUrl } from '../assets/art';

interface ShipTreeProps {
  /** Number of completed shifts; the ship visibly grows with it (presentation only). */
  shiftsCompleted: number;
}

/** The Tree-Ship: painted art. Growth is a gentle scale-up, capped so the layout never shifts much. */
export function ShipTree({ shiftsCompleted }: ShipTreeProps) {
  const scale = Math.min(1 + shiftsCompleted * 0.01, 1.12);
  return (
    <img
      className="ship-tree"
      src={artUrl(ART.shipTree)}
      alt="Корабль-Дерево: корпус из коры, крона-купол и светящиеся окна"
      style={{ transform: `scale(${scale})` }}
      draggable={false}
    />
  );
}
