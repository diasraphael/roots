/** One color per top-level branch. A thought uses the color of its branch. */
const branchColors = [
  '#6fa8ff',
  '#e9b44c',
  '#c05cf0',
  '#2ec4b6',
  '#f29a4a',
  '#e0709a',
  '#b4e05a',
  '#a46bf2',
]

/** The color for the branch at this position. Colors repeat after the last. */
export function getBranchColor(branchIndex: number): string {
  return branchColors[branchIndex % branchColors.length]
}
