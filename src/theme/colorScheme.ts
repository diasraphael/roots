import { useSyncExternalStore } from 'react'

/*
 * Light or dark. The page follows the system by default. Pressing the theme
 * button picks the other one, and the choice is kept in this browser. It is
 * shown to the CSS as the content of <meta name="color-scheme">, which is
 * "light dark" (follow the system), "light" or "dark".
 */

export type ColorScheme = 'light' | 'dark'

const STORAGE_KEY = 'color-scheme'
const FOLLOW_SYSTEM = 'light dark'

const listeners = new Set<() => void>()

function getMeta(): HTMLMetaElement | null {
  return document.querySelector('meta[name="color-scheme"]')
}

function getSystemScheme(): ColorScheme {
  const prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  return prefersDark ? 'dark' : 'light'
}

/** The saved choice, or null while the page follows the system. */
function readSavedScheme(): ColorScheme | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    // Some browsers refuse storage, such as in private mode.
    return null
  }
}

function saveScheme(scheme: ColorScheme | null) {
  try {
    if (scheme === null) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, scheme)
  } catch {
    // The choice still applies to this visit, it is only not remembered.
  }
}

/** The scheme being shown now. */
export function getColorScheme(): ColorScheme {
  const content = getMeta()?.content
  return content === 'light' || content === 'dark' ? content : getSystemScheme()
}

function showScheme(scheme: ColorScheme | null) {
  const meta = getMeta()
  if (meta) meta.content = scheme ?? FOLLOW_SYSTEM
  listeners.forEach((listener) => listener())
}

/**
 * Switches to the other scheme from the one being shown. When that is what
 * the system uses anyway, the saved choice is dropped, so the page follows
 * the system again. Otherwise it is saved.
 */
export function toggleColorScheme() {
  const target: ColorScheme = getColorScheme() === 'dark' ? 'light' : 'dark'
  const isSystemChoice = target === getSystemScheme()
  saveScheme(isSystemChoice ? null : target)
  showScheme(isSystemChoice ? null : target)
}

function subscribe(listener: () => void) {
  listeners.add(listener)

  // Another tab changed the choice.
  function listenToStorage(event: StorageEvent) {
    if (event.key === STORAGE_KEY || event.key === null) {
      showScheme(readSavedScheme())
    }
  }
  window.addEventListener('storage', listenToStorage)

  // The system switched, such as at sunset, while the page follows it.
  const systemQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null
  systemQuery?.addEventListener('change', listener)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listenToStorage)
    systemQuery?.removeEventListener('change', listener)
  }
}

/** The scheme being shown, and a way to switch to the other one. */
export function useColorScheme() {
  const colorScheme = useSyncExternalStore(subscribe, getColorScheme, () => {
    return 'dark' as ColorScheme
  })
  return { colorScheme, toggleColorScheme }
}
