import { useId, useState, type CSSProperties } from 'react'

/** One glowing line from a parent to a child. */
export type LinkShape = {
  /** The id of the child, which also tells links apart. */
  id: string
  /** The curve, as the text of an SVG path. */
  path: string
  color: string
  width: number
}

type LinkLayerProps = {
  links: LinkShape[]
}

/**
 * Draws the links as glowing lines, from the middle of the canvas, so (0, 0)
 * is the middle. Links draw themselves out as thoughts are added. The ones
 * there when the layer first appears just appear, since drawing a big tree
 * all at once is slow.
 */
export default function LinkLayer({ links }: LinkLayerProps) {
  const glowFilterId = useId()
  const [openingIds] = useState(() => new Set(links.map(({ id }) => id)))

  return (
    <svg
      className="fade-in pointer-events-none absolute top-1/2 left-1/2 overflow-visible"
      width={1}
      height={1}
      aria-hidden="true"
    >
      <defs>
        <filter id={glowFilterId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={6} />
        </filter>
      </defs>

      {links.map(({ id, path, color, width }) => {
        // The same curve for the style, which is the one that can move smoothly.
        const pathStyle = { '--link-path': `path("${path}")` } as CSSProperties
        return (
          <g
            key={id}
            fill="none"
            stroke={color}
            strokeLinecap="round"
            className={openingIds.has(id) ? undefined : 'link-draw'}
          >
            {/* A wide blurred copy underneath makes the line glow. */}
            <path
              d={path}
              className="link-morph"
              style={pathStyle}
              pathLength={1}
              strokeWidth={width + 8}
              opacity={0.4}
              filter={`url(#${glowFilterId})`}
            />
            <path
              d={path}
              className="link-morph"
              style={pathStyle}
              pathLength={1}
              strokeWidth={width}
              opacity={0.95}
            />
          </g>
        )
      })}
    </svg>
  )
}
