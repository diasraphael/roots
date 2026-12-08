export type Point = readonly [x: number, y: number]

export type Topic = {
  id: string
  label: string
  color: string
  /** Where the branch leaves the central figure, relative to its center. */
  origin: Point
  /** Vertical wobble for near-horizontal branches. */
  wave?: number
}

export const topics: Topic[] = [
  {
    id: 'spirituality',
    label: 'Spirituality',
    color: '#6fa8ff',
    origin: [-7, -30],
  },
  { id: 'purpose', label: 'Purpose', color: '#e9b44c', origin: [3, -30] },
  {
    id: 'creativity',
    label: 'Creativity',
    color: '#c05cf0',
    origin: [-7, -20],
  },
  { id: 'career', label: 'Career', color: '#5b8def', origin: [7, -20] },
  {
    id: 'dreams',
    label: 'Dreams',
    color: '#a46bf2',
    origin: [-9, -3],
    wave: 12,
  },
  {
    id: 'happiness',
    label: 'Happiness',
    color: '#f29a4a',
    origin: [9, -3],
    wave: -12,
  },
  { id: 'health', label: 'Health', color: '#2ec4b6', origin: [-7, 14] },
  {
    id: 'relationships',
    label: 'Relationships',
    color: '#e0709a',
    origin: [7, 14],
  },
  {
    id: 'personal-growth',
    label: 'Personal Growth',
    color: '#b4e05a',
    origin: [-4, 38],
  },
  {
    id: 'financial-freedom',
    label: 'Financial Freedom',
    color: '#3fd18a',
    origin: [4, 38],
  },
]
