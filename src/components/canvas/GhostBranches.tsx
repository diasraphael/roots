/** Where the dashed boxes sit, as a share of the canvas. */
const ghostBoxPositions = [
  { left: '42%', top: '21%' },
  { left: '65%', top: '26%' },
  { left: '23%', top: '31%' },
  { left: '73%', top: '48%' },
  { left: '29%', top: '57%' },
]

/** Faint dashed boxes that hint at where branches will appear. */
export default function GhostBranches() {
  return (
    <div
      className="pointer-events-none absolute inset-0 hidden sm:block"
      aria-hidden="true"
    >
      {ghostBoxPositions.map((position) => (
        <div
          key={`${position.left}-${position.top}`}
          className="absolute h-9 w-28 rounded-xl border border-dashed border-white/10 bg-white/[0.02] sm:w-32"
          style={position}
        />
      ))}
    </div>
  )
}
