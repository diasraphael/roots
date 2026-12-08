import type { Topic } from '@/data/topics'
import { bezierPoint, bezierTangent, getBranchCurve } from './geometry'
import { url } from './ids'
import type { MapLayout, Placement } from './layouts'

type BranchProps = {
  topic: Topic
  placement: Placement
  layout: MapLayout
  index: number
  /** Id of the blur filter used for the branch glow. */
  glowId: string
}

const TWIG_POSITIONS = [0.45, 0.72]

export default function Branch({
  topic,
  placement,
  layout,
  index,
  glowId,
}: BranchProps) {
  const curve = getBranchCurve(topic, placement, layout)
  const { start, c1, c2, end } = curve
  const path = `M${start} C${c1} ${c2} ${end}`

  const twigs = TWIG_POSITIONS.map((t, i) => {
    const [px, py] = bezierPoint(curve, t)
    const [tx, ty] = bezierTangent(curve, t)
    const sign = (index + i) % 2 === 0 ? 1 : -1
    const length = 11 + i * 3
    const tip = [
      px - ty * sign * length + tx * 4,
      py + tx * sign * length + ty * 4,
    ] as const
    const control = [px + tx * length * 0.7, py + ty * length * 0.7] as const
    return { id: t, start: [px, py] as const, control, tip }
  })

  return (
    <g stroke={topic.color} fill="none" strokeLinecap="round">
      <path d={path} strokeWidth={9} opacity={0.3} filter={url(glowId)} />
      <path d={path} strokeWidth={3.2} opacity={0.95} />
      {twigs.map((twig) => (
        <g key={twig.id}>
          <path
            d={`M${twig.start} Q${twig.control} ${twig.tip}`}
            strokeWidth={1}
            opacity={0.75}
          />
          <circle
            cx={twig.tip[0]}
            cy={twig.tip[1]}
            r={2.1}
            fill={topic.color}
            stroke="none"
          />
        </g>
      ))}
    </g>
  )
}
