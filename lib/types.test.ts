import { describe, expect, it } from 'vitest'
import { roleFromShareLink } from './types'

describe('role share links', () => {
  it('maps the stable shared link names to their profiles', () => {
    expect(roleFromShareLink('jorge')).toBe('Novio')
    expect(roleFromShareLink('covita')).toBe('Novia')
    expect(roleFromShareLink('COVITA')).toBe('Novia')
  })

  it('ignores unknown or missing profile values', () => {
    expect(roleFromShareLink('unknown')).toBeNull()
    expect(roleFromShareLink(null)).toBeNull()
  })
})
