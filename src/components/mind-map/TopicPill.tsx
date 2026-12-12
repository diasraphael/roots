import type { Topic } from '@/data/topics'
import type { MapLayout, Placement } from './layouts'

type TopicPillProps = {
  topic: Topic
  placement: Placement
  layout: MapLayout
}

export default function TopicPill({
  topic,
  placement,
  layout,
}: TopicPillProps) {
  const [x, y] = placement.position
  const { height, fontSize, letterSpacing } = layout.pill
  const width = layout.pill.width(topic.label)

  return (
    <g>
      <rect
        x={x - width / 2}
        y={y - height / 2}
        width={width}
        height={height}
        rx={height / 2}
        fill={topic.color}
        fillOpacity={0.14}
        stroke={topic.color}
        strokeOpacity={0.9}
        strokeWidth={1}
      />
      <text
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-ink"
        fontSize={fontSize}
        fontWeight={700}
        letterSpacing={letterSpacing}
      >
        {topic.label.toUpperCase()}
      </text>
    </g>
  )
}
