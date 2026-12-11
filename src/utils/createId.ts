/** A new unique id, used for trees and nodes. */
export function createId(): string {
  return crypto.randomUUID()
}
