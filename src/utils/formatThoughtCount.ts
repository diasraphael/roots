/** "1 thought", "2 thoughts". */
export function formatThoughtCount(count: number): string {
  return count === 1 ? '1 thought' : `${count} thoughts`
}
