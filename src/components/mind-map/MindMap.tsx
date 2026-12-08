import { useId } from 'react'
import { topics } from '@/data/topics'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import Branch from './Branch'
import Figure from './Figure'
import { createMapIds } from './ids'
import { compactLayout, wideLayout } from './layouts'
import TopicPill from './TopicPill'

const description = `Mind map with you at the center, branching into ${topics
  .map((topic) => topic.label)
  .join(', ')}.`

/** Matches Tailwind's `sm` breakpoint. */
const WIDE_QUERY = '(min-width: 40rem)'

export default function MindMap({ className }: { className?: string }) {
  const isWide = useMediaQuery(WIDE_QUERY)
  const layout = isWide ? wideLayout : compactLayout
  const ids = createMapIds(useId())

  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={className}
      role="img"
      aria-label={description}
    >
      <defs>
        <filter id={ids.glow} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={3} />
        </filter>
        <filter id={ids.softGlow} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={1.2} result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={ids.aura}>
          <stop offset="0%" stopColor="#f2c96d" stopOpacity={0.7} />
          <stop offset="55%" stopColor="#f2c96d" stopOpacity={0.18} />
          <stop offset="100%" stopColor="#f2c96d" stopOpacity={0} />
        </radialGradient>
      </defs>

      {topics.map((topic, index) => (
        <Branch
          key={topic.id}
          topic={topic}
          placement={layout.placements[topic.id]}
          layout={layout}
          index={index}
          glowId={ids.glow}
        />
      ))}
      <Figure
        center={layout.center}
        auraId={ids.aura}
        softGlowId={ids.softGlow}
      />
      {topics.map((topic) => (
        <TopicPill
          key={topic.id}
          topic={topic}
          placement={layout.placements[topic.id]}
          layout={layout}
        />
      ))}
    </svg>
  )
}
