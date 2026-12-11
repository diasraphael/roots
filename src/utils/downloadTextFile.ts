/** How long to keep the file's address alive after starting the download. */
const FILE_URL_LIFETIME_MS = 1000

/** Makes the browser save `text` as a file with the given name. */
export function downloadTextFile(fileName: string, text: string): void {
  const fileUrl = URL.createObjectURL(
    new Blob([text], { type: 'application/json' }),
  )

  const link = document.createElement('a')
  link.href = fileUrl
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()

  // Freeing the address right away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(fileUrl), FILE_URL_LIFETIME_MS)
}

/** "My Life Universe" becomes "my-life-universe.roots.json". */
export function makeTreeFileName(treeName: string): string {
  const nameForFile = treeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `${nameForFile || 'tree'}.roots.json`
}
