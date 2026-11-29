import { describe, expect, it } from 'vitest'

import { customTitle, slotSetInputSchema } from '../../shared/planningApi'

describe('customTitle', () => {
  it('uses the text when there is any', () => {
    expect(customTitle('tacos', null)).toBe('tacos')
    expect(customTitle('tacos', 'https://x.com/a')).toBe('tacos')
  })

  it('falls back to the link host without www.', () => {
    expect(customTitle(null, 'https://www.instagram.com/reel/abc/')).toBe('instagram.com')
  })

  it('falls back to Link when the url does not parse', () => {
    expect(customTitle(null, 'not a url')).toBe('Link')
  })
})

describe('slotSetInputSchema with custom meals', () => {
  it('accepts text only, trimmed', () => {
    const r = slotSetInputSchema.safeParse({ kind: 'custom', freeText: ' tacos ' })
    expect(r.success).toBe(true)
    if (r.success) {
      expect(r.data.freeText).toBe('tacos')
      expect(r.data.linkUrl).toBeNull()
      expect(r.data.recipeId).toBeNull()
    }
  })

  it('accepts a link only', () => {
    expect(
      slotSetInputSchema.safeParse({ kind: 'custom', linkUrl: 'https://x.com/a' }).success,
    ).toBe(true)
  })

  it('accepts text and a link', () => {
    expect(
      slotSetInputSchema.safeParse({
        kind: 'custom',
        freeText: 'tacos',
        linkUrl: 'https://x.com/a',
      }).success,
    ).toBe(true)
  })

  it('rejects custom with neither field', () => {
    expect(slotSetInputSchema.safeParse({ kind: 'custom' }).success).toBe(false)
  })

  it('rejects text on a recipe slot', () => {
    expect(
      slotSetInputSchema.safeParse({ kind: 'recipe', recipeId: 'x', freeText: 'tacos' }).success,
    ).toBe(false)
  })

  it('rejects a non-http link', () => {
    expect(
      slotSetInputSchema.safeParse({ kind: 'custom', linkUrl: 'ftp://x.com/a' }).success,
    ).toBe(false)
  })

  it('rejects a malformed link without throwing', () => {
    const parse = () => slotSetInputSchema.safeParse({ kind: 'custom', linkUrl: 'not a url' })
    expect(parse).not.toThrow()
    expect(parse().success).toBe(false)
  })

  it('rejects text over 120 characters', () => {
    expect(
      slotSetInputSchema.safeParse({ kind: 'custom', freeText: 'a'.repeat(121) }).success,
    ).toBe(false)
  })

  it('still accepts eat_out with both fields null', () => {
    expect(
      slotSetInputSchema.safeParse({ kind: 'eat_out', freeText: null, linkUrl: null }).success,
    ).toBe(true)
  })
})
