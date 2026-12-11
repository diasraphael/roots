/** Makes the browser save `text` as a file with the given name. */
export function downloadTextFile(fileName: string, text: string): void {
  const fileUrl = URL.createObjectURL(
    new Blob([text], { type: 'application/json' }),
  )

  const link = document.createElement('a')
  link.href = fileUrl
  link.download = fileName
  link.click()

  URL.revokeObjectURL(fileUrl)
}

/** "My Life Universe" becomes "my-life-universe.roots.json". */
export function makeTreeFileName(treeName: string): string {
  const nameForFile = treeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `${nameForFile || 'tree'}.roots.json`
}
