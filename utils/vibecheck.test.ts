import { describe, expect, it } from 'vitest'
import {
  bandColor,
  bandLabel,
  buildAnalyzeUrl,
  extractMintFromQr,
  formatAuthority,
  formatMinutes,
  formatPercent,
  formatSignedPercent,
  formatUsd,
  isMint,
  shortAddress,
  toneColor,
} from '@/utils/vibecheck'

const MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'

describe('buildAnalyzeUrl', () => {
  it('uses mint when the input is a mint address', () => {
    expect(buildAnalyzeUrl(MINT)).toContain(`/api/analyze?mint=${MINT}`)
  })

  it('uses query for symbols and encodes them', () => {
    expect(buildAnalyzeUrl('BONK')).toContain('/api/analyze?query=BONK')
    expect(buildAnalyzeUrl('$WIF')).toContain('query=%24WIF')
  })
})

describe('extractMintFromQr', () => {
  it('accepts a raw mint', () => {
    expect(extractMintFromQr(MINT)).toBe(MINT)
  })

  it('reads a mint query parameter', () => {
    expect(extractMintFromQr(`https://vibecheck-app-seven.vercel.app/?mint=${MINT}`)).toBe(MINT)
  })

  it('reads a mint from a path segment', () => {
    expect(extractMintFromQr(`https://www.geckoterminal.com/solana/tokens/${MINT}`)).toBe(MINT)
  })

  it('finds an embedded mint in text', () => {
    expect(extractMintFromQr(`check this: ${MINT} now`)).toBe(MINT)
  })

  it('rejects a QR without a mint', () => {
    expect(extractMintFromQr('https://example.com/hello')).toBeNull()
    expect(extractMintFromQr('BONK')).toBeNull()
  })
})

describe('formatting', () => {
  it('formats USD values', () => {
    expect(formatUsd(1234)).toBe('$1.2K')
    expect(formatUsd(2_500_000)).toBe('$2.50M')
    expect(formatUsd(null)).toBe('—')
  })

  it('formats fractions and signed percentages', () => {
    expect(formatPercent(0.95)).toBe('95%')
    expect(formatPercent(null)).toBe('—')
    expect(formatSignedPercent(-66.4)).toBe('-66%')
    expect(formatSignedPercent(3.2, 1)).toBe('+3.2%')
  })

  it('formats clone timing', () => {
    expect(formatMinutes(0)).toBe('0 min')
    expect(formatMinutes(90)).toBe('1.5h')
    expect(formatMinutes(2880)).toBe('2.0d')
    expect(formatMinutes(null)).toBe('—')
  })

  it('formats authority states', () => {
    expect(formatAuthority('active')).toBe('Active')
    expect(formatAuthority('revoked')).toBe('Revoked')
    expect(formatAuthority(undefined)).toBe('Unknown')
  })

  it('shortens addresses', () => {
    expect(shortAddress(MINT)).toBe('DezX…B263')
  })
})

describe('band and tone colors', () => {
  it('maps bands to labels and colors', () => {
    expect(bandLabel('severe')).toBe('Severe')
    expect(bandColor('severe')).toBe('#ff6b5e')
    expect(toneColor('good')).toBe('#c9f76a')
  })

  it('validates mint length and alphabet', () => {
    expect(isMint(MINT)).toBe(true)
    expect(isMint('0OIl')).toBe(false)
  })
})
