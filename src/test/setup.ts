import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom does not draw dialogs, so these only keep track of whether one is open.
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close ??= function close() {
  if (!this.hasAttribute('open')) return
  this.removeAttribute('open')
  this.dispatchEvent(new Event('close'))
}

afterEach(() => {
  cleanup()
})

// Newer jsdom can answer media queries, older ones cannot, and the tests must
// not depend on which one is used. By default the person has asked for less
// motion, so nothing animates and every change shows at once. A test that
// wants motion sets its own `matchMedia`.
Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  writable: true,
  value: (query: string) => ({
    matches: query.includes('prefers-reduced-motion: reduce'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
})
