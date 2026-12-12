import type { CSSProperties } from 'react'

/**
 * Gives an element a color from the data, to be used by the `tint-text` class,
 * which keeps the color readable on both a dark and a light page.
 */
export function tint(color: string | undefined): CSSProperties {
  if (!color) return {}
  return { '--tint': color } as CSSProperties
}
