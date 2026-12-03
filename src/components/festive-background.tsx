/**
 * Decorative winter backdrop: night-sky glow, twinkling stars, three layers of falling snow
 * and a snowy spruce forest along the bottom. Purely decorative (aria-hidden, no pointer
 * events) and sits behind all content. Motion stops for prefers-reduced-motion.
 */
export function FestiveBackground() {
  return (
    <div aria-hidden className="festive-bg pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="stars" />
      <div className="snow snow-far" />
      <div className="snow snow-mid" />
      <div className="snow snow-near" />
      <Forest />
    </div>
  );
}

type Pt = [number, number];
/** A hill ridge as cubic Bézier segments: [control 1, control 2, end], starting at `start`. */
type Ridge = { start: Pt; segments: [Pt, Pt, Pt][] };

const BACK_RIDGE: Ridge = {
  start: [0, 96],
  segments: [
    [[180, 70], [360, 104], [560, 88]],
    [[760, 72], [940, 70], [1140, 90]],
    [[1340, 110], [1340, 104], [1440, 86]],
  ],
};
const FRONT_RIDGE: Ridge = {
  start: [0, 124],
  segments: [
    [[220, 104], [420, 136], [720, 120]],
    [[1020, 104], [1180, 104], [1440, 122]],
  ],
};

function ridgePath({ start, segments }: Ridge) {
  return `M${start.join(" ")} ` + segments.map(([a, b, c]) => `C ${a.join(" ")}, ${b.join(" ")}, ${c.join(" ")}`).join(" ");
}

/** Height of the ridge at x, found by sampling the curve (the ridges are monotonic in x). */
function ridgeY({ start, segments }: Ridge, x: number) {
  let prev = start;
  for (const [c1, c2, end] of segments) {
    for (let i = 1; i <= 40; i++) {
      const t = i / 40;
      const u = 1 - t;
      const px = u * u * u * prev[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * end[0];
      const py = u * u * u * prev[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * end[1];
      if (px >= x) return py;
    }
    prev = end;
  }
  return prev[1];
}

/** How far each tree's base sinks below the ridge, so no tree floats above the snow. */
const SINK = 6;

/** Rolling snowy hills with spruce silhouettes, anchored to the bottom of the viewport. */
function Forest() {
  // [x, height] for each spruce; two rows for depth. The base is placed on its ridge.
  const back: [number, number][] = [
    [40, 46], [95, 60], [150, 40], [330, 64], [380, 48], [610, 52],
    [660, 66], [905, 58], [960, 42], [1180, 62], [1230, 46], [1390, 56],
  ];
  const front: [number, number][] = [
    [10, 70], [70, 52], [240, 80], [520, 60], [760, 74], [815, 50],
    [1060, 78], [1300, 62], [1420, 72],
  ];
  const tree = ([x, h]: [number, number], ridge: Ridge, i: number, fill: string) => {
    const y = ridgeY(ridge, x) + SINK;
    const w = h * 0.42;
    return (
      <path
        key={i}
        fill={fill}
        d={`M${x} ${y - h} L${x + w * 0.55} ${y - h * 0.55} L${x + w * 0.3} ${y - h * 0.55} L${x + w * 0.8} ${y - h * 0.18} L${x + w * 0.45} ${y - h * 0.18} L${x + w} ${y} L${x - w} ${y} L${x - w * 0.45} ${y - h * 0.18} L${x - w * 0.8} ${y - h * 0.18} L${x - w * 0.3} ${y - h * 0.55} L${x - w * 0.55} ${y - h * 0.55} Z`}
      />
    );
  };
  const back_ = ridgePath(BACK_RIDGE);
  const front_ = ridgePath(FRONT_RIDGE);
  return (
    // Height follows the width (1440:150) so the whole forest fits on wide screens; on narrow
    // screens the 110px minimum crops the sides instead of the tree tops.
    <svg
      className="absolute inset-x-0 bottom-0 w-full"
      style={{ height: "max(110px, 10.42vw)" }}
      viewBox="0 0 1440 150"
      preserveAspectRatio="xMidYMax slice"
    >
      {back.map((t, i) => tree(t, BACK_RIDGE, i, "#163a2f"))}
      <path fill="#1d3f37" d={`${back_} V150 H0 Z`} />
      {/* Moonlit snow along the ridge */}
      <path d={back_} fill="none" stroke="#3a6158" strokeOpacity="0.55" strokeWidth="5" />
      {front.map((t, i) => tree(t, FRONT_RIDGE, i, "#10291f"))}
      <path fill="#22463d" d={`${front_} V150 H0 Z`} />
      <path d={front_} fill="none" stroke="#4a7369" strokeOpacity="0.5" strokeWidth="5" />
    </svg>
  );
}

const BULB_COLOURS = ["#ff4d4d", "#ffd34d", "#4dd97a", "#5bb8ff", "#ff8ad8"];

/** A string of twinkling fairy lights draped across the top of the page. */
export function FairyLights() {
  const swags = 28;
  return (
    <div aria-hidden className="fairy-lights pointer-events-none flex h-8 overflow-hidden">
      {Array.from({ length: swags }, (_, s) => (
        <svg key={s} viewBox="0 0 120 32" className="h-8 w-[120px] shrink-0">
          <path d="M0 4 Q 60 26 120 4" fill="none" stroke="#0a1813" strokeWidth="1.6" />
          {[0.2, 0.5, 0.8].map((t, b) => {
            // Point on the quadratic curve at t, so bulbs hang from the wire.
            const x = 120 * t;
            const y = (1 - t) * (1 - t) * 4 + 2 * (1 - t) * t * 26 + t * t * 4;
            const n = s * 3 + b;
            const colour = BULB_COLOURS[n % BULB_COLOURS.length];
            return (
              <g key={b}>
                <rect x={x - 1.6} y={y - 1} width="3.2" height="3" rx="0.6" fill="#0a1813" />
                <ellipse
                  className="bulb"
                  cx={x}
                  cy={y + 5}
                  rx="2.8"
                  ry="4"
                  fill={colour}
                  style={{ color: colour, animationDelay: `${((n * 7) % 13) * 0.23}s` }}
                />
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}
