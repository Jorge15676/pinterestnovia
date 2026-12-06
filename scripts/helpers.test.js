import { describe, expect, it } from 'vitest'
import { parsePinterestCookies } from './helpers'

describe('parsePinterestCookies', () => {
  it('parses a cookie JSON array', () => {
    expect(parsePinterestCookies('[{"name":"session","value":"sample"}]')).toEqual([
      { name: 'session', value: 'sample' },
    ])
  })

  it('accepts a quoted value copied from the .env.local assignment', () => {
    expect(
      parsePinterestCookies(`PINTEREST_COOKIES='[{"name":"session","value":"sample"}]'`),
    ).toEqual([{ name: 'session', value: 'sample' }])
  })

  it('rejects malformed or non-array cookie data with a clear error', () => {
    expect(() => parsePinterestCookies('not-json')).toThrow(
      'PINTEREST_COOKIES debe contener un array JSON de cookies.',
    )
    expect(() => parsePinterestCookies('{"name":"session","value":"sample"}')).toThrow(
      'PINTEREST_COOKIES debe contener un array JSON de cookies.',
    )
  })
})
