/** Ids for the SVG defs a mind map references. Unique per map instance. */
export type MapIds = {
  glow: string
  softGlow: string
  aura: string
}

/**
 * Build defs ids from a React `useId()` value. Non-alphanumeric characters
 * (colons, guillemets) are stripped so the ids are safe inside `url(#...)`.
 */
export function createMapIds(reactId: string): MapIds {
  const base = `mind-map-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  return {
    glow: `${base}-glow`,
    softGlow: `${base}-soft-glow`,
    aura: `${base}-aura`,
  }
}

export const url = (id: string) => `url(#${id})`
