import { describe, expect, it } from 'vitest'
import { isProfileColor, isRoleColors } from './profileColors'

describe('profile colors', () => {
  it('accepts supported palette values and rejects unknown values', () => {
    expect(isProfileColor('emerald')).toBe(true)
    expect(isProfileColor('not-a-color')).toBe(false)
    expect(isProfileColor(null)).toBe(false)
  })

  it('validates colors for both profiles before saving', () => {
    expect(isRoleColors({ Novio: 'cyan', Novia: 'rose' })).toBe(true)
    expect(isRoleColors({ Novio: 'cyan', Novia: 'unknown' })).toBe(false)
  })
})
