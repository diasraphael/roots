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

const THEME_COLORS: Record<ColorScheme, string> = {
  light: '#fbfaf6',
  dark: '#070b1e',
}

/**
 * Colors the browser's own bars, such as the address bar on a phone. The tags
 * in index.html only follow the system, so they are replaced by one that
 * follows what is being shown.
 */
function showThemeColor() {
  const tags = document.querySelectorAll('meta[name="theme-color"]')
  const [first, ...others] = Array.from(tags)
  others.forEach((tag) => tag.remove())

  const tag = first ?? document.createElement('meta')
  tag.removeAttribute('media')
  tag.setAttribute('name', 'theme-color')
  tag.setAttribute('content', THEME_COLORS[getColorScheme()])
  if (!first) document.head.append(tag)
}

function notify() {
  showThemeColor()
  listeners.forEach((listener) => listener())
}

function showScheme(scheme: ColorScheme | null) {
  const meta = getMeta()
  if (meta) meta.content = scheme ?? FOLLOW_SYSTEM
  notify()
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

// Another tab changed the choice.
function listenToStorage(event: StorageEvent) {
  if (event.key === STORAGE_KEY || event.key === null) {
    showScheme(readSavedScheme())
  }
}

function getSystemQuery() {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null
}

// The system switched, such as at sunset, while the page follows it.
function listenToSystem() {
  notify()
}

/**
 * The page listens for changes made elsewhere only while something shows the
 * scheme, and only once however many things do.
 */
function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener('storage', listenToStorage)
    getSystemQuery()?.addEventListener('change', listenToSystem)
    showThemeColor()
  }
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener('storage', listenToStorage)
      getSystemQuery()?.removeEventListener('change', listenToSystem)
    }
  }
}

/** The scheme being shown, and a way to switch to the other one. */
export function useColorScheme() {
  const colorScheme = useSyncExternalStore(subscribe, getColorScheme, () => {
    return 'dark' as ColorScheme
  })
  return { colorScheme, toggleColorScheme }
}
