export type StartOption = {
  id: 'blank' | 'template' | 'import'
  title: string
  description: string
}

export const startOptions: StartOption[] = [
  { id: 'blank', title: 'Blank tree', description: 'Just you at the center' },
  {
    id: 'template',
    title: 'From a template',
    description: 'Guided first branches',
  },
  { id: 'import', title: 'Import', description: 'From a file' },
]

export type GlowColor = { id: string; label: string; value: string }

export const glowColors: GlowColor[] = [
  { id: 'gold', label: 'Gold', value: '#e9b44c' },
  { id: 'blue', label: 'Blue', value: '#5b9cff' },
  { id: 'green', label: 'Green', value: '#34c98a' },
  { id: 'violet', label: 'Violet', value: '#a78bfa' },
  { id: 'orange', label: 'Orange', value: '#f4a261' },
  { id: 'pink', label: 'Pink', value: '#f472a8' },
]
