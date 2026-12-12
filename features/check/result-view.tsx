import { Image, StyleSheet, Text, View } from 'react-native'
import Svg, { Circle, Line, Path } from 'react-native-svg'
import { colors, fonts } from '@/constants/theme'
import {
  AnalyzeResult,
  Candidate,
  SeriesPoint,
  bandColor,
  bandLabel,
  copySummary,
  formatAuthority,
  formatMinutes,
  formatPercent,
  formatSignedPercent,
  formatUsd,
  toneColor,
} from '@/utils/vibecheck'

const COMPONENTS: [string, string, number][] = [
  ['Copy count', 'count', 25],
  ['Copy speed', 'velocity', 20],
  ['Market share', 'capture', 25],
  ['Price decline', 'decay', 30],
]

function Label({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  )
}

function ScoreGauge({ score, color }: { score: number; color: string }) {
  const size = 128
  const stroke = 9
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const progress = Math.max(0, Math.min(100, score)) / 100
  return (
    <View style={styles.gaugeWrap}>
      <Svg height={size} width={size}>
        <Circle cx={size / 2} cy={size / 2} fill="none" r={radius} stroke={colors.panel2} strokeWidth={stroke} />
        <Circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          stroke={color}
          strokeDasharray={[circumference, circumference]}
          strokeDashoffset={circumference * (1 - progress)}
          strokeLinecap="round"
          strokeWidth={stroke}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.gaugeCenter}>
        <Text style={[styles.gaugeScore, { color }]}>{score}</Text>
        <Text style={styles.gaugeOut}>/100</Text>
      </View>
    </View>
  )
}

function FloodTimeline({ og, candidates }: { og?: Candidate; candidates?: Candidate[] }) {
  const rows: Candidate[] = []
  const seen = new Set<string>()
  for (const row of [og, ...(candidates || [])]) {
    if (!row?.createdAt || !row.mint || seen.has(row.mint)) continue
    seen.add(row.mint)
    rows.push(row)
  }
  if (rows.length < 2) return null
  const times = rows.map((row) => new Date(row.createdAt as string).getTime()).filter(Number.isFinite)
  if (times.length < 2) return null
  const min = Math.min(...times)
  const max = Math.max(...times)
  const span = Math.max(1, max - min)
  return (
    <View style={styles.flood}>
      <View style={styles.floodLine} />
      {rows.slice(0, 26).map((row, index) => {
        const time = new Date(row.createdAt as string).getTime()
        const left = Math.max(0, Math.min(100, ((time - min) / span) * 100))
        const isOg = index === 0
        return (
          <View
            key={`${row.mint}-${index}`}
            style={[
              styles.floodDot,
              {
                backgroundColor: isOg ? colors.lime : colors.red,
                height: isOg ? 10 : 6,
                left: `${left}%`,
                opacity: isOg ? 1 : 0.8,
                top: isOg ? 9 : 11,
                width: isOg ? 10 : 6,
              },
            ]}
          />
        )
      })}
      <Text style={styles.floodLeft}>OG</Text>
      <Text style={styles.floodRight}>+{rows.length - 1} copies</Text>
    </View>
  )
}

function DecayChart({ series }: { series: NonNullable<NonNullable<AnalyzeResult['vamp']>['decay']>['series'] }) {
  if (!series) return null
  const og = series.og || []
  const copies = (series.copies || []).filter(
    (copy): copy is { mint?: string; symbol?: string; series: SeriesPoint[] } =>
      Boolean(copy.series && copy.series.length > 1),
  )
  const all = [...og, ...copies.flatMap((copy) => copy.series)]
  if (all.length < 2) return null
  const W = 320
  const H = 96
  const pad = 8
  const minX = Math.min(...all.map((point) => point.ts))
  const maxX = Math.max(...all.map((point) => point.ts))
  const maxY = Math.max(120, ...all.map((point) => point.v))
  const x = (ts: number) => pad + ((ts - minX) / Math.max(1, maxX - minX)) * (W - pad * 2)
  const y = (value: number) => H - pad - (value / maxY) * (H - pad * 2)
  const path = (points: SeriesPoint[]) =>
    points.map((point, index) => `${index ? 'L' : 'M'}${x(point.ts).toFixed(1)} ${y(point.v).toFixed(1)}`).join(' ')
  return (
    <View style={styles.chartWrap}>
      <Svg height={H} viewBox={`0 0 ${W} ${H}`} width="100%">
        <Line
          stroke={colors.line2}
          strokeDasharray={[4, 4]}
          strokeWidth={1}
          x1={pad}
          x2={W - pad}
          y1={y(100)}
          y2={y(100)}
        />
        {copies.map((copy, index) => (
          <Path
            d={path(copy.series)}
            fill="none"
            key={`${copy.mint || index}`}
            stroke="rgba(255,107,94,0.55)"
            strokeWidth={1.6}
          />
        ))}
        {og.length > 1 ? <Path d={path(og)} fill="none" stroke={colors.lime} strokeWidth={2.4} /> : null}
      </Svg>
      <Text style={styles.chartCaption}>
        Each line starts at 100 at the first price we can see; lime is the original.
      </Text>
    </View>
  )
}

function VampCard({ vamp }: { vamp: NonNullable<AnalyzeResult['vamp']> }) {
  if (vamp.scanAvailable === false) {
    return (
      <View style={styles.card}>
        <Label>COPY PRESSURE</Label>
        <Text style={styles.body}>
          The copy scan was rate-limited. Add a CoinGecko API key to the VibeCheck backend for reliable scans.
        </Text>
      </View>
    )
  }
  const color = bandColor(vamp.band)
  const decay = vamp.decay || {}
  const score = vamp.score === null || vamp.score === undefined ? null : Number(vamp.score)
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Label>COPY PRESSURE</Label>
        <Text style={[styles.band, { color }]}>{bandLabel(vamp.band)}</Text>
      </View>
      <View style={styles.vampTop}>
        {score === null ? (
          <View style={styles.gaugeWrap}>
            <Text style={styles.gaugeMissing}>—</Text>
          </View>
        ) : (
          <ScoreGauge color={color} score={score} />
        )}
        <View style={styles.vampCopy}>
          <Text style={styles.vampSummary}>{copySummary(vamp)}</Text>
          <View style={styles.vampMetaRow}>
            <Text style={styles.vampMeta}>
              {vamp.copies ?? 0} copies · {formatPercent(vamp.copyVolumeShare)} of the volume we saw
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.statGrid}>
        <Stat label="First copy" value={formatMinutes(vamp.timeToFirstCloneMinutes)} />
        <Stat
          label="Copies in 24h"
          value={vamp.clonesIn24h === null || vamp.clonesIn24h === undefined ? '—' : String(vamp.clonesIn24h)}
        />
        <Stat label="Copies' volume" value={formatPercent(vamp.copyVolumeShare)} />
        <Stat label="Typical copy" value={formatSignedPercent(decay.medianDrawdownPct)} />
        <Stat label="$100 at high" value={formatUsd(decay.hundredUsd?.copiesMedianAtPeak)} />
      </View>
      {vamp.components ? (
        <View style={styles.breakdown}>
          {COMPONENTS.map(([label, key, weight]) => {
            const value = Math.max(0, Math.min(1, Number(vamp.components?.[key]) || 0))
            return (
              <View key={key} style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>
                  {label} · {weight}
                </Text>
                <View style={styles.breakdownBar}>
                  <View style={[styles.breakdownFill, { width: `${value * 100}%` }]} />
                </View>
                <Text style={styles.breakdownPct}>{Math.round(value * 100)}%</Text>
              </View>
            )
          })}
        </View>
      ) : null}
    </View>
  )
}

function FloodCard({ og, candidates }: { og?: Candidate; candidates?: Candidate[] }) {
  const count = (candidates || []).filter((row) => row.mint && row.createdAt).length
  if (count < 1) return null
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Label>COPY TIMELINE</Label>
        <Text style={styles.cardMeta}>{count + (og ? 1 : 0)} pools</Text>
      </View>
      <FloodTimeline candidates={candidates} og={og} />
      <Text style={styles.bodySmall}>
        Each dot is a same-ticker pool. The lime dot is the earliest credible pool; red dots are later copies.
      </Text>
    </View>
  )
}

function DecayCard({ decay }: { decay: NonNullable<AnalyzeResult['vamp']>['decay'] }) {
  if (!decay?.series) return null
  const hasCopies = (decay.series.copies || []).some((copy) => (copy.series?.length || 0) > 1)
  const hasOg = (decay.series.og?.length || 0) > 1
  if (!hasCopies && !hasOg) return null
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Label>COPY PRICE HISTORY</Label>
        <Text style={styles.cardMeta}>
          {decay.samples ?? 0} cop{(decay.samples ?? 0) === 1 ? 'y' : 'ies'} checked
        </Text>
      </View>
      <DecayChart series={decay.series} />
    </View>
  )
}

function ControlsCard({ controls }: { controls: NonNullable<AnalyzeResult['controls']> }) {
  const active =
    controls.mintAuthority === 'active' || controls.freezeAuthority === 'active' || controls.honeypot === 'yes'
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Label>CONTRACT CONTROLS</Label>
        <Text style={[styles.band, { color: active ? colors.red : colors.lime }]}>
          {active ? 'Still active' : 'Revoked'}
        </Text>
      </View>
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Mint authority</Text>
        <Text style={styles.controlValue}>{formatAuthority(controls.mintAuthority)}</Text>
      </View>
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Freeze authority</Text>
        <Text style={styles.controlValue}>{formatAuthority(controls.freezeAuthority)}</Text>
      </View>
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Top-10 holders</Text>
        <Text style={styles.controlValue}>{formatPercent(controls.top10Share, 1)}</Text>
      </View>
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Developer holding</Text>
        <Text style={styles.controlValue}>
          {controls.developerHoldingPct === null || controls.developerHoldingPct === undefined
            ? '—'
            : `${Number(controls.developerHoldingPct).toFixed(2)}%`}
        </Text>
      </View>
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Honeypot</Text>
        <Text style={styles.controlValue}>
          {controls.honeypot === 'yes' ? 'Flagged' : controls.honeypot === 'no' ? 'No' : 'Unknown'}
        </Text>
      </View>
      <Text style={styles.bodySmall}>{controls.reason || controls.caveat || ''}</Text>
    </View>
  )
}

function OperatorCard({ operator }: { operator: NonNullable<AnalyzeResult['operator']> }) {
  return (
    <View style={styles.card}>
      <Label>DEVELOPER LINK</Label>
      <View style={styles.operatorRow}>
        <Text style={styles.operatorTitle}>Same developer address</Text>
        <Text style={styles.operatorCount}>{operator.sharedCount || 0}</Text>
      </View>
      <Text style={styles.body}>
        {operator.reason || `${operator.sharedCount || 0} sampled copies share the original developer address.`}
      </Text>
      <Text style={styles.bodySmall}>{operator.caveat || ''}</Text>
    </View>
  )
}

export function ResultView({ result }: { result: AnalyzeResult }) {
  const token = result.token || {}
  const verdict = result.verdict || {}
  const tone = toneColor(verdict.tone)
  const og = result.og
  const verdictLabel = verdict.label === 'Late copycat signal' ? 'Late copy' : verdict.label || 'Unverified'
  const verdictReason = (verdict.reason || '—').replace(
    'The ticker may be the same; the market is not.',
    'The ticker may be the same, but the market is different.',
  )
  return (
    <View style={styles.stack}>
      <View style={[styles.card, styles.verdictCard, { borderColor: tone }]}>
        <View style={styles.tokenRow}>
          {token.image ? (
            <Image source={{ uri: token.image }} style={styles.logo} />
          ) : (
            <View style={[styles.logo, styles.logoFallback]}>
              <Text style={styles.logoLetter}>{(token.symbol || '?').slice(0, 1)}</Text>
            </View>
          )}
          <View style={styles.tokenInfo}>
            <Text style={styles.symbol}>{token.symbol || 'Token'}</Text>
            <Text numberOfLines={1} style={styles.name}>
              {token.name || '—'}
            </Text>
          </View>
          <View style={[styles.verdictPill, { borderColor: tone }]}>
            <Text style={[styles.verdictText, { color: tone }]}>{verdictLabel}</Text>
          </View>
        </View>
        <Text style={styles.reason}>{verdictReason}</Text>
        <View style={styles.confidenceRow}>
          <Text style={styles.confidenceDot}>●</Text>
          <Text style={styles.confidence}>Confidence {String(verdict.confidence || 'low').toUpperCase()}</Text>
          <Text style={styles.confidenceNotes} numberOfLines={2}>
            {verdict.confidenceReason || ''}
          </Text>
        </View>
      </View>
      {result.vamp ? <VampCard vamp={result.vamp} /> : null}
      <FloodCard candidates={result.candidates} og={og} />
      {result.vamp?.decay ? <DecayCard decay={result.vamp.decay} /> : null}
      {result.controls?.known ? <ControlsCard controls={result.controls} /> : null}
      {result.operator?.known && result.operator.signal === 'same-developer' ? (
        <OperatorCard operator={result.operator} />
      ) : null}
      <View style={styles.card}>
        <Label>EVIDENCE</Label>
        <Text style={styles.bodySmall}>
          {result.asOf ? `Checked ${new Date(result.asOf).toLocaleString()}` : 'Checked just now'}
          {result.dataSource ? ` · ${result.dataSource}` : ''}
        </Text>
        <Text style={styles.bodySmall}>{result.disclaimer || 'Signals, not accusations. Not financial advice.'}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  band: {
    fontFamily: fonts.labelMedium,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  body: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  bodySmall: {
    color: colors.dim,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  breakdown: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    gap: 9,
    marginTop: 16,
    paddingTop: 14,
  },
  breakdownBar: {
    backgroundColor: colors.panel2,
    borderRadius: 999,
    flex: 1,
    height: 5,
    overflow: 'hidden',
  },
  breakdownFill: {
    backgroundColor: colors.lime,
    borderRadius: 999,
    height: '100%',
  },
  breakdownLabel: {
    color: colors.muted,
    fontFamily: fonts.label,
    fontSize: 10,
    letterSpacing: 0.2,
    width: 116,
  },
  breakdownPct: {
    color: colors.dim,
    fontFamily: fonts.label,
    fontSize: 9,
    textAlign: 'right',
    width: 34,
  },
  breakdownRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  cardMeta: {
    color: colors.dim,
    fontFamily: fonts.label,
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  chartCaption: {
    color: colors.dim,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 6,
  },
  chartWrap: {
    marginTop: 12,
  },
  confidence: {
    color: colors.muted,
    fontFamily: fonts.labelMedium,
    fontSize: 10,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  confidenceDot: {
    color: colors.lime,
    fontSize: 8,
    marginTop: 1,
  },
  confidenceNotes: {
    color: colors.dim,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 14,
  },
  confidenceRow: {
    alignItems: 'flex-start',
    borderTopColor: colors.line,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 7,
    marginTop: 14,
    paddingTop: 12,
  },
  controlLabel: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
  },
  controlRow: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 9,
  },
  controlValue: {
    color: colors.ink,
    fontFamily: fonts.labelMedium,
    fontSize: 11,
    letterSpacing: 0.2,
  },
  flood: {
    height: 54,
    marginTop: 18,
    position: 'relative',
  },
  floodDot: {
    borderRadius: 999,
    marginLeft: -3,
    position: 'absolute',
  },
  floodLeft: {
    bottom: 0,
    color: colors.lime,
    fontFamily: fonts.label,
    fontSize: 9,
    left: 0,
    letterSpacing: 0.5,
    position: 'absolute',
  },
  floodLine: {
    backgroundColor: colors.line2,
    height: 1,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 14,
  },
  floodRight: {
    bottom: 0,
    color: colors.red,
    fontFamily: fonts.label,
    fontSize: 9,
    letterSpacing: 0.5,
    position: 'absolute',
    right: 0,
  },
  gaugeCenter: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  gaugeMissing: {
    color: colors.dim,
    fontFamily: fonts.display,
    fontSize: 46,
  },
  gaugeOut: {
    color: colors.dim,
    fontFamily: fonts.label,
    fontSize: 10,
    marginTop: -2,
  },
  gaugeScore: {
    fontFamily: fonts.display,
    fontSize: 40,
    letterSpacing: -1.5,
    lineHeight: 44,
  },
  gaugeWrap: {
    alignItems: 'center',
    height: 128,
    justifyContent: 'center',
    width: 128,
  },
  label: {
    color: colors.dim,
    fontFamily: fonts.labelMedium,
    fontSize: 9,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  logo: {
    borderRadius: 14,
    height: 50,
    width: 50,
  },
  logoFallback: {
    alignItems: 'center',
    backgroundColor: colors.panel2,
    justifyContent: 'center',
  },
  logoLetter: {
    color: colors.lime,
    fontFamily: fonts.heading,
    fontSize: 21,
  },
  name: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 12,
    marginTop: 2,
  },
  operatorCount: {
    color: colors.lime,
    fontFamily: fonts.display,
    fontSize: 24,
  },
  operatorRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  operatorTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  reason: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  rowBetween: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stack: {
    gap: 12,
  },
  stat: {
    backgroundColor: colors.panel2,
    borderColor: colors.line,
    borderRadius: 13,
    borderWidth: 1,
    flexBasis: '48%',
    padding: 11,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  statLabel: {
    color: colors.dim,
    fontFamily: fonts.label,
    fontSize: 8,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  statValue: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 17,
    marginTop: 3,
  },
  symbol: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 21,
    letterSpacing: -0.3,
  },
  tokenInfo: {
    flex: 1,
    minWidth: 0,
  },
  tokenRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  vampCopy: {
    flex: 1,
    gap: 8,
    minWidth: 0,
  },
  vampMeta: {
    color: colors.dim,
    fontFamily: fonts.label,
    fontSize: 9,
    letterSpacing: 0.3,
    lineHeight: 14,
  },
  vampMetaRow: {
    flexDirection: 'row',
  },
  vampSummary: {
    color: colors.ink,
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    lineHeight: 19,
  },
  vampTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    marginTop: 12,
  },
  verdictCard: {
    borderWidth: 1,
  },
  verdictPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  verdictText: {
    fontFamily: fonts.labelMedium,
    fontSize: 8,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
})
