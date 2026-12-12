import { Image, StyleSheet, Text, View } from 'react-native'
import { colors } from '@/constants/theme'
import {
  AnalyzeResult,
  bandColor,
  bandLabel,
  formatAuthority,
  formatMinutes,
  formatPercent,
  formatSignedPercent,
  formatUsd,
  toneColor,
} from '@/utils/vibecheck'

const COMPONENTS: [string, string, number][] = [
  ['Clone count', 'count', 25],
  ['Clone velocity', 'velocity', 20],
  ['Market capture', 'capture', 25],
  ['Clone decay', 'decay', 30],
]

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  )
}

function VampCard({ vamp }: { vamp: NonNullable<AnalyzeResult['vamp']> }) {
  if (vamp.scanAvailable === false) {
    return (
      <View style={styles.card}>
        <Text style={styles.label}>VAMP PRESSURE</Text>
        <Text style={styles.reason}>
          The clone scan was rate-limited. Add a CoinGecko API key to the VibeCheck backend for
          reliable scans.
        </Text>
      </View>
    )
  }
  const color = bandColor(vamp.band)
  const decay = vamp.decay || {}
  const score = vamp.score === null || vamp.score === undefined ? '—' : String(vamp.score)
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.label}>VAMP PRESSURE</Text>
        <Text style={[styles.band, { color }]}>{bandLabel(vamp.band)}</Text>
      </View>
      <View style={styles.scoreRow}>
        <Text style={[styles.score, { color }]}>{score}</Text>
        <Text style={styles.scoreOut}>/100</Text>
      </View>
      <View style={styles.meter}>
        <View
          style={[
            styles.meterFill,
            {
              backgroundColor: color,
              width: `${Math.max(2, Math.min(100, Number(vamp.score) || 0))}%`,
            },
          ]}
        />
      </View>
      <Text style={styles.summary}>{vamp.summary || 'No summary available.'}</Text>
      <View style={styles.statGrid}>
        <Stat label="Cloned in" value={formatMinutes(vamp.timeToFirstCloneMinutes)} />
        <Stat
          label="Clones in 24h"
          value={vamp.clonesIn24h === null || vamp.clonesIn24h === undefined ? '—' : String(vamp.clonesIn24h)}
        />
        <Stat label="Copies' volume" value={formatPercent(vamp.copyVolumeShare)} />
        <Stat label="Median clone" value={formatSignedPercent(decay.medianDrawdownPct)} />
        <Stat label="$100 at peak" value={formatUsd(decay.hundredUsd?.copiesMedianAtPeak)} />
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

function ControlsCard({ controls }: { controls: NonNullable<AnalyzeResult['controls']> }) {
  const active =
    controls.mintAuthority === 'active' ||
    controls.freezeAuthority === 'active' ||
    controls.honeypot === 'yes'
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.label}>CONTRACT CONTROLS</Text>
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
      <Text style={styles.meta}>{controls.reason || controls.caveat || ''}</Text>
    </View>
  )
}

function OperatorCard({ operator }: { operator: NonNullable<AnalyzeResult['operator']> }) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>DEVELOPER LINK</Text>
      <Text style={styles.operatorTitle}>Same developer address</Text>
      <Text style={styles.reason}>
        {operator.reason ||
          `${operator.sharedCount || 0} sampled copies share the original developer address.`}
      </Text>
      <Text style={styles.meta}>{operator.caveat || ''}</Text>
    </View>
  )
}

export function ResultView({ result }: { result: AnalyzeResult }) {
  const token = result.token || {}
  const verdict = result.verdict || {}
  const tone = toneColor(verdict.tone)
  return (
    <View style={styles.stack}>
      <View style={[styles.card, { borderColor: tone }]}>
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
            <Text style={styles.name} numberOfLines={1}>
              {token.name || '—'}
            </Text>
          </View>
          <View style={[styles.verdictPill, { borderColor: tone }]}>
            <Text style={[styles.verdictText, { color: tone }]}>{verdict.label || 'Unverified'}</Text>
          </View>
        </View>
        <Text style={styles.reason}>{verdict.reason || '—'}</Text>
        <Text style={styles.meta}>
          Confidence {String(verdict.confidence || 'low').toUpperCase()} ·{' '}
          {verdict.confidenceReason || '—'}
        </Text>
      </View>
      {result.vamp ? <VampCard vamp={result.vamp} /> : null}
      {result.controls?.known ? <ControlsCard controls={result.controls} /> : null}
      {result.operator?.known && result.operator.signal === 'same-developer' ? (
        <OperatorCard operator={result.operator} />
      ) : null}
      <View style={styles.card}>
        <Text style={styles.label}>EVIDENCE</Text>
        <Text style={styles.meta}>
          {result.asOf ? `Checked ${new Date(result.asOf).toLocaleString()}` : 'Checked just now'}
          {result.dataSource ? ` · ${result.dataSource}` : ''}
        </Text>
        <Text style={styles.meta}>
          {result.disclaimer || 'Signals, not accusations. Not financial advice.'}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  band: {
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  breakdown: {
    gap: 8,
    marginTop: 14,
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
    fontSize: 11,
    width: 118,
  },
  breakdownPct: {
    color: colors.dim,
    fontFamily: 'monospace',
    fontSize: 10,
    textAlign: 'right',
    width: 34,
  },
  breakdownRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
  },
  controlLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  controlRow: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  controlValue: {
    color: colors.ink,
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '600',
  },
  label: {
    color: colors.dim,
    fontFamily: 'monospace',
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  logo: {
    borderRadius: 12,
    height: 46,
    width: 46,
  },
  logoFallback: {
    alignItems: 'center',
    backgroundColor: colors.panel2,
    justifyContent: 'center',
  },
  logoLetter: {
    color: colors.lime,
    fontFamily: 'monospace',
    fontSize: 20,
    fontWeight: '700',
  },
  meta: {
    color: colors.dim,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  meter: {
    backgroundColor: colors.panel2,
    borderRadius: 999,
    height: 7,
    marginTop: 8,
    overflow: 'hidden',
  },
  meterFill: {
    borderRadius: 999,
    height: '100%',
  },
  name: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  operatorTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 8,
  },
  reason: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  rowBetween: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  score: {
    fontFamily: 'monospace',
    fontSize: 58,
    fontWeight: '700',
    letterSpacing: -2,
    lineHeight: 64,
  },
  scoreOut: {
    color: colors.dim,
    fontFamily: 'monospace',
    fontSize: 12,
    marginBottom: 8,
  },
  scoreRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 4,
  },
  stack: {
    gap: 12,
  },
  stat: {
    backgroundColor: colors.panel2,
    borderColor: colors.line,
    borderRadius: 12,
    borderWidth: 1,
    flexBasis: '48%',
    padding: 10,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  statLabel: {
    color: colors.dim,
    fontFamily: 'monospace',
    fontSize: 9,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  statValue: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '600',
    marginTop: 3,
  },
  summary: {
    color: colors.ink,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  symbol: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '700',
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
  verdictPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  verdictText: {
    fontFamily: 'monospace',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
})
