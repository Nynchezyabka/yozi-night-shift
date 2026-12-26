interface ShipTreeProps {
  /** Number of completed shifts; the ship visibly grows with it (presentation only). */
  shiftsCompleted: number;
}

/** The Tree-Ship as a simple vector: trunk with a hull ring, canopy and cabin lights. */
export function ShipTree({ shiftsCompleted }: ShipTreeProps) {
  const canopyScale = Math.min(1 + shiftsCompleted * 0.04, 1.2);
  return (
    <svg
      className="ship-tree"
      viewBox="0 0 200 150"
      role="img"
      aria-label="Корабль-Дерево: корпус из коры, крона-купол и светящиеся окна"
    >
      <defs>
        <radialGradient id="ship-glow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#7fe8d0" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#7fe8d0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="68" r="80" fill="url(#ship-glow)" />
      <g transform={`translate(100 62) scale(${canopyScale}) translate(-100 -62)`}>
        <ellipse cx="100" cy="42" rx="58" ry="34" fill="#2f7f6f" />
        <ellipse cx="78" cy="48" rx="26" ry="18" fill="#3c9d86" />
        <ellipse cx="124" cy="46" rx="24" ry="17" fill="#3c9d86" />
      </g>
      <path d="M92 70 L108 70 L114 128 L86 128 Z" fill="#4b3a2a" />
      <path d="M98 74 L102 74 L104 124 L96 124 Z" fill="#6a5238" />
      <ellipse cx="100" cy="112" rx="58" ry="12" fill="none" stroke="#f5c451" strokeWidth="4" />
      <ellipse cx="100" cy="112" rx="58" ry="12" fill="none" stroke="#3b2650" strokeWidth="1" strokeDasharray="4 6" />
      <rect x="80" y="104" width="6" height="4" fill="#f5c451" />
      <rect x="114" y="104" width="6" height="4" fill="#f5c451" />
      <rect x="95" y="60" width="4" height="4" fill="#f5c451" />
      <rect x="100" y="54" width="4" height="4" fill="#7fe8d0" />
      <rect x="55" y="118" width="90" height="3" fill="#2a1d4a" />
    </svg>
  );
}
