/**
 * Whether movement on the page is wanted. It is not for someone who asked
 * their system for less motion, and it cannot be told where the browser has
 * no way to ask, as in the test browser, so there is none.
 */
export function canAnimate(): boolean {
  if (typeof window.matchMedia !== 'function') return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
