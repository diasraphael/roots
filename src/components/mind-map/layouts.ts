import type { Point } from '@/data/topics'

/** Which edge of the label pill the branch connects to. */
export type PillSide = 'top' | 'bottom' | 'left' | 'right'

export type Placement = {
  /** Center of the label pill in layout coordinates. */
  position: Point
  side: PillSide
}

export type MapLayout = {
  width: number
  height: number
  /** Center of the figure. */
  center: Point
  pill: {
    height: number
    fontSize: number
    letterSpacing: number
    width: (label: string) => number
  }
  /** Placement for each topic, keyed by topic id. */
  placements: Record<string, Placement>
}

/** Landscape layout for tablets and desktops. */
export const wideLayout: MapLayout = {
  width: 500,
  height: 400,
  center: [250, 200],
  pill: {
    height: 22,
    fontSize: 7.2,
    letterSpacing: 0.6,
    // Every label has the same width, as in the design.
    width: () => 90,
  },
  placements: {
    spirituality: { position: [185, 18], side: 'bottom' },
    purpose: { position: [310, 18], side: 'bottom' },
    creativity: { position: [83, 84], side: 'right' },
    career: { position: [412, 84], side: 'left' },
    dreams: { position: [45, 195], side: 'right' },
    happiness: { position: [442, 195], side: 'left' },
    health: { position: [83, 306], side: 'right' },
    relationships: { position: [412, 306], side: 'left' },
    'personal-growth': { position: [162, 372], side: 'top' },
    'financial-freedom': { position: [347, 372], side: 'top' },
  },
}

/**
 * Portrait layout for phones. Labels are much larger relative to the
 * canvas so they stay readable when the map is scaled to a narrow screen.
 */
export const compactLayout: MapLayout = {
  width: 360,
  height: 520,
  center: [180, 260],
  pill: {
    height: 26,
    fontSize: 10.5,
    letterSpacing: 0.8,
    width: (label) => label.length * 8 + 26,
  },
  placements: {
    spirituality: { position: [92, 32], side: 'bottom' },
    purpose: { position: [268, 32], side: 'bottom' },
    creativity: { position: [70, 150], side: 'right' },
    career: { position: [290, 150], side: 'left' },
    dreams: { position: [70, 260], side: 'right' },
    happiness: { position: [290, 260], side: 'left' },
    health: { position: [70, 370], side: 'right' },
    relationships: { position: [290, 370], side: 'left' },
    'personal-growth': { position: [92, 488], side: 'top' },
    'financial-freedom': { position: [268, 488], side: 'top' },
  },
}
