import { colors } from '@/constants/theme'

export const API_BASE = (process.env.EXPO_PUBLIC_API_URL || 'https://vibecheck-app-seven.vercel.app').replace(/\/$/, '')

const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

export interface TokenInfo {
  mint?: string
  name?: string
  symbol?: string
  priceUsd?: number
  marketCap?: number
  image?: string
}

export interface Verdict {
  code?: string
  label?: string
  tone?: string
  reason?: string
  confidence?: string
  confidenceReason?: string
}

export interface SeriesPoint {
  ts: number
  v: number
}

export interface Candidate {
  mint?: string
  symbol?: string
  name?: string
  createdAt?: string
  isTarget?: boolean
  relation?: string
  liquidity?: number
  volume24h?: number
}

export interface Decay {
  known?: boolean
  samples?: number
  medianDrawdownPct?: number | null
  window?: string
  hundredUsd?: { copiesMedianAtPeak?: number | null }
  series?: {
    og?: SeriesPoint[] | null
    copies?: { mint?: string; symbol?: string; series?: SeriesPoint[] }[]
  }
}

export interface Vamp {
  known?: boolean
  scanAvailable?: boolean
  score?: number | null
  band?: string
  summary?: string
  copies?: number
  copyVolumeShare?: number | null
  timeToFirstCloneMinutes?: number | null
  clonesIn24h?: number | null
  components?: Record<string, number>
  decay?: Decay
}

export interface Controls {
  known?: boolean
  mintAuthority?: string
  freezeAuthority?: string
  honeypot?: string
  top10Share?: number | null
  developerHoldingPct?: number | null
  gtVerified?: boolean
  reason?: string
  caveat?: string
}

export interface Operator {
  known?: boolean
  signal?: string
  sharedCount?: number
  examples?: { symbol?: string; developer?: string }[]
  reason?: string
  caveat?: string
}

export interface AnalyzeResult {
  ok: boolean
  token?: TokenInfo
  verdict?: Verdict
  vamp?: Vamp
  controls?: Controls
  operator?: Operator
  target?: Candidate
  candidates?: Candidate[]
  og?: Candidate
  asOf?: string
  dataSource?: string
  disclaimer?: string
  error?: { message?: string }
}

export function isMint(value: string): boolean {
  return MINT_RE.test(value.trim())
}

export function buildAnalyzeUrl(input: string): string {
  const value = input.trim()
  const param = isMint(value) ? 'mint' : 'query'
  return `${API_BASE}/api/analyze?${param}=${encodeURIComponent(value)}`
}

export function extractMintFromQr(data: string): string | null {
  const value = String(data || '').trim()
  if (!value) return null
  if (isMint(value)) return value
  try {
    const url = new URL(value)
    const fromParam = url.searchParams.get('mint')
    if (fromParam && isMint(fromParam)) return fromParam
    for (const segment of url.pathname.split('/')) {
      if (isMint(segment)) return segment
    }
  } catch {
    // Not a URL; fall through to a raw mint scan.
  }
  const candidates = value.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g) || []
  return candidates.find(isMint) ?? null
}

export function bandColor(band?: string): string {
  if (band === 'severe') return colors.red
  if (band === 'high') return colors.orange
  if (band === 'elevated') return colors.amber
  if (band === 'low') return colors.lime
  return colors.dim
}

export function toneColor(tone?: string): string {
  if (tone === 'bad') return colors.red
  if (tone === 'warn') return colors.amber
  if (tone === 'good') return colors.lime
  return colors.dim
}

export function bandLabel(band?: string): string {
  if (band === 'severe') return 'Severe'
  if (band === 'high') return 'High pressure'
  if (band === 'elevated') return 'Elevated'
  if (band === 'low') return 'Low pressure'
  return 'Unknown'
}

function numeric(value?: number | null): number {
  return value === null || value === undefined ? NaN : Number(value)
}

export function formatUsd(value?: number | null): string {
  const n = numeric(value)
  if (!Number.isFinite(n) || n <= 0) return '—'
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`
  return `$${n.toFixed(2)}`
}

export function formatPercent(value?: number | null, digits = 0): string {
  const n = numeric(value)
  if (!Number.isFinite(n)) return '—'
  return `${(n * 100).toFixed(digits)}%`
}

export function formatSignedPercent(value?: number | null, digits = 0): string {
  const n = numeric(value)
  if (!Number.isFinite(n)) return '—'
  return `${n > 0 ? '+' : ''}${n.toFixed(digits)}%`
}

export function formatMinutes(value?: number | null): string {
  const n = numeric(value)
  if (!Number.isFinite(n)) return '—'
  if (n < 60) return `${Math.round(n)} min`
  if (n < 1440) return `${(n / 60).toFixed(1)}h`
  return `${(n / 1440).toFixed(1)}d`
}

export function formatAuthority(value?: string): string {
  if (value === 'active') return 'Active'
  if (value === 'revoked') return 'Revoked'
  return 'Unknown'
}

export function copySummary(vamp: Vamp): string {
  if (vamp.scanAvailable === false) return 'The copy scan was rate-limited.'
  const copies = vamp.copies ?? 0
  if (!copies) return 'No same-symbol copies were found in the pools we could see.'
  const parts = [`${copies} same-symbol cop${copies === 1 ? 'y' : 'ies'} found`]
  const minutes = vamp.timeToFirstCloneMinutes
  if (minutes !== null && minutes !== undefined) {
    parts.push(
      minutes < 60
        ? `first copy ${Math.round(minutes)} min after launch`
        : minutes < 1440
          ? `first copy ${(minutes / 60).toFixed(1)}h after launch`
          : `first copy ${(minutes / 1440).toFixed(1)}d after launch`,
    )
  }
  if (vamp.copyVolumeShare !== null && vamp.copyVolumeShare !== undefined) {
    parts.push(`copies hold ${Math.round(vamp.copyVolumeShare * 100)}% of the 24h volume we saw`)
  }
  const drawdown = vamp.decay?.medianDrawdownPct
  if (drawdown !== null && drawdown !== undefined) {
    parts.push(`the typical copy is ${Math.abs(Math.round(drawdown))}% below its highest price`)
  }
  return `${parts.join('; ')}.`
}

export function shortAddress(value?: string): string {
  if (!value) return '—'
  return value.length > 10 ? `${value.slice(0, 4)}…${value.slice(-4)}` : value
}
