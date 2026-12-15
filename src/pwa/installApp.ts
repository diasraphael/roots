import { useSyncExternalStore } from 'react'

/*
 * Installing Roots as an app. Chrome, Edge, Brave and Arc tell the page when
 * it can be installed (the "beforeinstallprompt" event) and let the page open
 * their own install dialog from a button. Firefox and Safari on a computer
 * never do, so there the button is not shown.
 */

/** The part of the browser's install event that the app uses. */
type InstallEvent = Event & {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let waitingEvent: InstallEvent | null = null
const listeners = new Set<() => void>()

function tellListeners() {
  listeners.forEach((listener) => listener())
}

/** Starts listening. The event comes once, early, so this runs on load. */
export function listenForInstall(target: Window = window) {
  const onAvailable = (event: Event) => {
    // Stops the browser's own small bar, so the button is the one way in.
    event.preventDefault()
    waitingEvent = event as InstallEvent
    tellListeners()
  }
  const onInstalled = () => {
    waitingEvent = null
    tellListeners()
  }
  target.addEventListener('beforeinstallprompt', onAvailable)
  target.addEventListener('appinstalled', onInstalled)
  return () => {
    target.removeEventListener('beforeinstallprompt', onAvailable)
    target.removeEventListener('appinstalled', onInstalled)
    waitingEvent = null
  }
}

/** Opens the browser's install dialog. Resolves true if the app was added. */
export async function installApp(): Promise<boolean> {
  const event = waitingEvent
  if (!event) return false
  // Each event can be used once. A declined install fires a new one later.
  waitingEvent = null
  tellListeners()
  await event.prompt()
  const { outcome } = await event.userChoice
  return outcome === 'accepted'
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function canInstall() {
  return waitingEvent !== null
}

/** Whether the browser is ready to install the app right now. */
export function useCanInstallApp(): boolean {
  return useSyncExternalStore(subscribe, canInstall, () => false)
}
