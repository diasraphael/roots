import { describe, expect, it } from 'vitest'
import { estimateCardHeight } from '@/models/cardSize'

const idea = { kind: 'idea' as const, title: 'Sleep', description: '' }

describe('estimateCardHeight', () => {
  it('is the same for any short title with no description', () => {
    expect(estimateCardHeight({ ...idea, title: 'Food' })).toBe(
      estimateCardHeight(idea),
    )
  })

  it('grows with a longer title', () => {
    const long = { ...idea, title: 'Why do I stay up so late every night?' }
    expect(estimateCardHeight(long)).toBeGreaterThan(estimateCardHeight(idea))
  })

  it('grows with a description, and with a longer one', () => {
    const short = { ...idea, description: 'Seven hours' }
    const long = { ...idea, description: 'Seven hours. '.repeat(20) }
    expect(estimateCardHeight(short)).toBeGreaterThan(estimateCardHeight(idea))
    expect(estimateCardHeight(long)).toBeGreaterThan(estimateCardHeight(short))
  })

  it('counts the lines a description is broken into', () => {
    const one = { ...idea, description: 'One' }
    const three = { ...idea, description: 'One\nTwo\nThree' }
    expect(estimateCardHeight(three)).toBeGreaterThan(estimateCardHeight(one))
  })

  it('ignores a description of only spaces', () => {
    expect(estimateCardHeight({ ...idea, description: '   ' })).toBe(
      estimateCardHeight(idea),
    )
  })
})
