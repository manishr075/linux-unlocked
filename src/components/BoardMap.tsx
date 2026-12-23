import { HARDWARE_COMPONENTS } from '../data/hardware';

// Percentage projections from the two offline renders, nudged apart for touch targets.
const pins: Record<string, [number, number, number, number]> = {
  pcb: [61, 76, 61, 77],
  cpu: [51, 40, 52, 35],
  vrm: [54, 25, 54, 18],
  ram: [68, 44, 70, 36],
  gpu: [30, 59, 26, 50],
  nvme: [49, 55, 50, 50],
  io: [30, 23, 28, 17],
  bus: [39, 34, 39, 34],
};

export function BoardMap({
  exploded,
  selected,
  select,
}: {
  exploded: boolean;
  selected: string;
  select: (id: string) => void;
}) {
  const image = import.meta.env.BASE_URL + (exploded ? 'mainboard-open.webp' : 'mainboard.webp');
  return (
    <div className="board-map">
      <img
        src={image}
        width={1200}
        height={920}
        alt={exploded ? 'Exploded motherboard' : 'Assembled motherboard'}
      />
      {HARDWARE_COMPONENTS.map(({ id, shortLabel }, idx) => {
        const [x, y, openX, openY] = pins[id];
        return (
          <button
            type="button"
            aria-pressed={selected === id}
            key={id}
            title={shortLabel}
            aria-label={'0' + (idx + 1) + ' Inspect ' + shortLabel}
            onClick={() => select(id)}
            style={{ left: (exploded ? openX : x) + '%', top: (exploded ? openY : y) + '%' }}
          >
            0{idx + 1}
          </button>
        );
      })}
    </div>
  );
}
