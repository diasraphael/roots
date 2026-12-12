/** The ways a new tree can begin, shown as cards in the form. */
export const startOptions = [
  {
    id: 'blank',
    title: 'Blank tree',
    description: 'Just you at the center',
    isDisabled: false,
  },
  {
    id: 'template',
    title: 'From a template',
    description: 'Shared by others',
    isDisabled: false,
  },
  {
    id: 'import',
    title: 'Import',
    description: 'From a file',
    isDisabled: false,
  },
]

export type GlowColor = {
  id: string
  /** Name read by screen readers, since the color circle has no text. */
  label: string
  hex: string
}

/** Colors a tree can glow with. The first one is the default. */
export const glowColors: GlowColor[] = [
  { id: 'gold', label: 'Gold', hex: '#e9b44c' },
  { id: 'blue', label: 'Blue', hex: '#5b9cff' },
  { id: 'green', label: 'Green', hex: '#34c98a' },
  { id: 'violet', label: 'Violet', hex: '#a78bfa' },
  { id: 'orange', label: 'Orange', hex: '#f4a261' },
  { id: 'pink', label: 'Pink', hex: '#f472a8' },
]

/** The glow color with this id, or the default when it is not known. */
export function getGlowColor(glowColorId: string): GlowColor {
  return glowColors.find((color) => color.id === glowColorId) ?? glowColors[0]
}
