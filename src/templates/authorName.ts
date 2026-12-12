const KEY = 'roots.authorName'

/** The name last used to share a template, so it need not be typed again. */
export function readAuthorName(): string {
  try {
    return window.localStorage.getItem(KEY) ?? ''
  } catch {
    // Some browsers refuse even to look at `localStorage`.
    return ''
  }
}

export function rememberAuthorName(name: string): void {
  try {
    window.localStorage.setItem(KEY, name)
  } catch {
    // Not remembering the name is only a small inconvenience.
  }
}
