const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const BASE = ALPHABET.length
const MID_INDEX = Math.floor(BASE / 2)

/**
 * Deterministic ASCII/code-point comparator (never localeCompare)
 */
export function compareOrderKeys(a: string, b: string): number {
  if (a === b) return 0
  return a < b ? -1 : 1
}

/**
 * Generates a lexicographical key strictly between `prev` and `next`.
 * Uses base-62 fractional indexing so moving 1 Kanban card only updates that card.
 */
export function generateKeyBetween(prev: string | null | undefined, next: string | null | undefined): string {
  const a = prev || ''
  const b = next || ''

  if (a && b && a >= b) {
    // Fallback if neighbor keys were identical or out-of-order: append midpoint to `a`
    return a + ALPHABET[MID_INDEX]
  }

  let result = ''
  let i = 0

  while (true) {
    const charA = i < a.length ? ALPHABET.indexOf(a[i]!) : 0
    const charB = b && i < b.length ? ALPHABET.indexOf(b[i]!) : BASE

    const safeA = charA < 0 ? 0 : charA
    const safeB = charB < 0 ? BASE : charB

    if (safeB - safeA > 1) {
      const mid = Math.floor((safeA + safeB) / 2)
      result += ALPHABET[mid]
      return result
    }

    result += ALPHABET[safeA]
    i++
  }
}

/**
 * Generates N evenly spaced sort keys for bulk reordering (e.g. "Sort column by Priority").
 */
export function generateSequentialKeys(count: number): string[] {
  const keys: string[] = []
  let prev: string | null = null
  for (let i = 0; i < count; i++) {
    const next = generateKeyBetween(prev, null)
    keys.push(next)
    prev = next
  }
  return keys
}
