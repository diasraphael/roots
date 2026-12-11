import { useId, type ReactNode } from 'react'
import Figure from '@/components/mind-map/Figure'
import { createMapIds } from '@/components/mind-map/ids'

type CenterFigureProps = {
  /** The name shown under the figure, like "Me". */
  label: string
  /** Color of the soft glow behind the figure, like "#e9b44c". */
  glowColor: string
  /** A button shown beside the name, like the one that adds a branch. */
  nameAction?: ReactNode
}

/** The glowing figure at the middle of the canvas, with its name below. */
export default function CenterFigure({
  label,
  glowColor,
  nameAction,
}: CenterFigureProps) {
  const ids = createMapIds(useId())

  return (
    <div className="flex flex-col items-center">
      <div className="relative grid size-52 place-items-center">
        {/* A soft halo in the tree's glow color, fading to nothing at the edge.
            It is a layer of its own, so only the glow breathes, not the figure. */}
        <div
          className="halo-breathe absolute inset-0"
          style={{
            background: `radial-gradient(circle, ${glowColor}33 0%, transparent 65%)`,
          }}
          aria-hidden="true"
        />
        <svg
          viewBox="20 20 160 160"
          className="relative size-44"
          role="img"
          aria-label={`${label}, at the center of the tree`}
        >
          <defs>
            <filter
              id={ids.softGlow}
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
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
          <Figure
            center={[100, 100]}
            auraId={ids.aura}
            softGlowId={ids.softGlow}
          />
        </svg>
      </div>
      <div className="relative -mt-6">
        <p
          className="rounded-md bg-night-950/90 px-2 font-serif text-xl font-semibold tracking-[0.3em] text-gold-200 uppercase"
          style={{ filter: `drop-shadow(0 0 8px ${glowColor}88)` }}
        >
          {label}
        </p>
        {/* Beside the name, so the name itself stays centered. */}
        {nameAction && (
          <div className="absolute top-1/2 left-full ml-1 -translate-y-1/2">
            {nameAction}
          </div>
        )}
      </div>
    </div>
  )
}
