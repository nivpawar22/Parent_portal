import { describe, it, expect } from 'vitest'
import { loadModules } from './loadModules'

const { initials, formatDate, gradeColor, whatsappLink, scoreBarHtml } = loadModules()

describe('initials', () => {
  it('returns two-letter initials for a two-word name', () => {
    expect(initials('Emma Johnson')).toBe('EJ')
  })

  it('returns one letter for a single word name', () => {
    expect(initials('Sofia')).toBe('S')
  })

  it('returns only first two initials for long names', () => {
    expect(initials('Dr. Sarah Mitchell')).toBe('DS')
  })

  it('returns ? for empty/falsy input', () => {
    expect(initials('')).toBe('?')
  })

  it('uppercases the initials', () => {
    expect(initials('alice bob')).toBe('AB')
  })
})

describe('formatDate', () => {
  it('returns dash for null/undefined', () => {
    expect(formatDate('')).toBe('-')
    // @ts-ignore - testing runtime behaviour
    expect(formatDate(null)).toBe('-')
  })

  it('formats a date string into a readable label', () => {
    const result = formatDate('2024-04-15')
    // Output depends on locale; ensure it includes the year and day
    expect(result).toContain('2024')
    expect(result).toContain('15')
  })
})

describe('gradeColor', () => {
  it('maps A grades to grade-A class', () => {
    expect(gradeColor('A')).toBe('grade-A')
    expect(gradeColor('A+')).toBe('grade-A')
    expect(gradeColor('A-')).toBe('grade-A')
  })

  it('maps B grades to grade-B class', () => {
    expect(gradeColor('B')).toBe('grade-B')
    expect(gradeColor('B+')).toBe('grade-B')
    expect(gradeColor('B-')).toBe('grade-B')
  })

  it('maps C grades to grade-C class', () => {
    expect(gradeColor('C')).toBe('grade-C')
    expect(gradeColor('C+')).toBe('grade-C')
  })

  it('maps D to grade-D class', () => {
    expect(gradeColor('D')).toBe('grade-D')
  })

  it('maps F (and unknown) to grade-F class', () => {
    expect(gradeColor('F')).toBe('grade-F')
    expect(gradeColor('')).toBe('grade-F')
    // @ts-ignore
    expect(gradeColor(null)).toBe('grade-F')
  })
})

describe('whatsappLink', () => {
  it('produces a valid wa.me link with encoded message', () => {
    const link = whatsappLink('+1-555-0100', 'Hello there')
    expect(link).toContain('wa.me/15550100')
    expect(link).toContain('Hello%20there')
  })

  it('strips non-numeric characters from phone number', () => {
    const link = whatsappLink('+44 (20) 7946-0958', '')
    expect(link).toContain('wa.me/442079460958')
  })

  it('returns null for empty phone', () => {
    expect(whatsappLink('', 'msg')).toBeNull()
    // @ts-ignore
    expect(whatsappLink(null, 'msg')).toBeNull()
  })
})

describe('scoreBarHtml', () => {
  it('returns an HTML string containing the score', () => {
    const html = scoreBarHtml(85, 100)
    expect(html).toContain('85/100')
  })

  it('caps percentage at 100% even if score exceeds max', () => {
    const html = scoreBarHtml(110, 100)
    // progress fill width should be capped at 100%
    expect(html).toContain('width:100%')
  })

  it('uses green colour for high scores (>=90%)', () => {
    const html = scoreBarHtml(95, 100)
    expect(html).toContain('#10b981')
  })

  it('uses indigo colour for mid scores (75-89%)', () => {
    const html = scoreBarHtml(80, 100)
    expect(html).toContain('#6366f1')
  })

  it('uses amber colour for low-mid scores (60-74%)', () => {
    const html = scoreBarHtml(65, 100)
    expect(html).toContain('#f59e0b')
  })

  it('uses red colour for failing scores (<60%)', () => {
    const html = scoreBarHtml(50, 100)
    expect(html).toContain('#ef4444')
  })
})
