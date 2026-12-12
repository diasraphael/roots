import type { Point } from '@/data/topics'
import { url } from './ids'

type FigureProps = {
  center: Point
  /** Id of the radial gradient used for the aura. */
  auraId: string
  /** Id of the filter used for the silhouette's soft glow. */
  softGlowId: string
}

/** Glowing human silhouette, drawn around `center`. */
export default function Figure({ center, auraId, softGlowId }: FigureProps) {
  return (
    <g transform={`translate(${center[0]} ${center[1]})`}>
      <circle r={72} fill={url(auraId)} />
      <circle
        r={62}
        fill="none"
        className="stroke-figure-edge"
        strokeOpacity={0.3}
        strokeDasharray="1 4"
        strokeLinecap="round"
      />
      <g
        className="fill-figure stroke-figure-edge"
        strokeLinecap="round"
        filter={url(softGlowId)}
      >
        <circle cx={0} cy={-48} r={7.5} stroke="none" />
        <rect x={-10} y={-36} width={20} height={44} rx={9} stroke="none" />
        <path d="M-9 -30 L-15 2 M9 -30 L15 2" strokeWidth={5} fill="none" />
        <path d="M-5 4 L-6 48 M5 4 L6 48" strokeWidth={6} fill="none" />
      </g>
    </g>
  )
}
