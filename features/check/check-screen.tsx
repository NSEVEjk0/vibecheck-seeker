import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '@/constants/theme'
import { ResultView } from '@/features/check/result-view'
import { ScanModal } from '@/features/check/scan-modal'
import { WalletBar } from '@/features/wallet/wallet-bar'
import {
  AnalyzeResult,
  buildAnalyzeUrl,
  extractMintFromQr,
  isMint,
} from '@/utils/vibecheck'

export function CheckScreen() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<AnalyzeResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scanVisible, setScanVisible] = useState(false)

  const runCheck = useCallback(
    async (value?: string) => {
      const query = String(value ?? input).trim()
      if (!query) {
        setError('Enter a Solana mint or symbol first.')
        return
      }
      setInput(query)
      setLoading(true)
      setError(null)
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 30_000)
      try {
        const res = await fetch(buildAnalyzeUrl(query), {
          headers: { accept: 'application/json' },
          signal: controller.signal,
        })
        const body = (await res.json().catch(() => null)) as AnalyzeResult | null
        if (!res.ok || !body?.ok) {
          throw new Error(body?.error?.message || `The checker returned ${res.status}.`)
        }
        setResult(body)
        Keyboard.dismiss()
      } catch (err) {
        const message =
          err instanceof Error && err.name === 'AbortError'
            ? 'The check timed out. Try again.'
            : err instanceof Error
              ? err.message
              : 'Could not reach the checker.'
        setError(message)
      } finally {
        clearTimeout(timer)
        setLoading(false)
      }
    },
    [input],
  )

  function handleScan(data: string) {
    setScanVisible(false)
    const mint = extractMintFromQr(data)
    if (!mint) {
      setError('That QR did not contain a Solana mint address.')
      return
    }
    void runCheck(mint)
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Text style={styles.brandCheck}>✓</Text>
            </View>
            <Text style={styles.brandName}>VibeCheck</Text>
          </View>
          <View style={styles.netPill}>
            <Text style={styles.netText}>SOLANA</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>SOLANA COPYCAT ECONOMICS</Text>
          <Text style={styles.h1}>
            Know what the{'\n'}
            <Text style={styles.h1Accent}>copycat costs.</Text>
          </Text>
          <Text style={styles.lede}>
            Paste a mint or scan a QR. VibeCheck finds the original pool, scores the clone flood,
            and shows what the copies cost.
          </Text>
        </View>

        <View style={styles.searchCard}>
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setInput}
            onSubmitEditing={() => void runCheck()}
            placeholder="Paste a Solana mint or type a symbol"
            placeholderTextColor={colors.dim}
            returnKeyType="search"
            spellCheck={false}
            style={styles.input}
            value={input}
          />
          <View style={styles.actions}>
            <Pressable
              disabled={loading}
              onPress={() => void runCheck()}
              style={({ pressed }) => [
                styles.primary,
                pressed && styles.pressed,
                loading && styles.disabled,
              ]}
            >
              <Text style={styles.primaryText}>{loading ? 'Checking…' : 'Check token'}</Text>
            </Pressable>
            <Pressable
              onPress={() => setScanVisible(true)}
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryText}>Scan QR</Text>
            </Pressable>
          </View>
          <View style={styles.samples}>
            <Text style={styles.sampleLabel}>TRY</Text>
            {['BONK', 'WIF'].map((sample) => (
              <Pressable
                key={sample}
                onPress={() => {
                  setInput(sample)
                  void runCheck(sample)
                }}
                style={styles.sampleChip}
              >
                <Text style={styles.sampleText}>{sample}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.searchHint}>
            Mint address or symbol · public on-chain and CoinGecko data · no wallet needed
          </Text>
        </View>

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={colors.lime} />
            <Text style={styles.stateText}>Pulling pools, candles, and CoinGecko categories…</Text>
          </View>
        ) : null}

        {error ? (
          <View style={[styles.stateCard, styles.errorCard]}>
            <Text style={styles.errorTitle}>Unable to check that token</Text>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable onPress={() => void runCheck()} style={styles.retry}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {result ? <ResultView result={result} /> : null}

        <WalletBar />

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Data by CoinGecko API. Pool data served through GeckoTerminal. Signals, not
            accusations; not a security audit or financial advice.
          </Text>
          <Text style={styles.footerMono}>VIBECHECK · SEEKER</Text>
        </View>
      </ScrollView>

      <ScanModal
        onClose={() => setScanVisible(false)}
        onScan={handleScan}
        visible={scanVisible}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  brand: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  brandCheck: {
    color: colors.bg,
    fontSize: 15,
    fontWeight: '900',
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.lime,
    borderRadius: 9,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  brandName: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  content: {
    gap: 16,
    paddingBottom: 26,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  disabled: {
    opacity: 0.55,
  },
  errorCard: {
    borderColor: 'rgba(255,107,94,0.45)',
  },
  errorTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  eyebrow: {
    color: colors.muted,
    fontFamily: 'monospace',
    fontSize: 9,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  footer: {
    gap: 8,
    paddingTop: 6,
  },
  footerMono: {
    color: colors.dim,
    fontFamily: 'monospace',
    fontSize: 9,
    letterSpacing: 1,
  },
  footerText: {
    color: colors.dim,
    fontSize: 11,
    lineHeight: 16,
  },
  h1: {
    color: colors.ink,
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: -1.6,
    lineHeight: 44,
  },
  h1Accent: {
    color: colors.lime,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hero: {
    gap: 10,
    paddingTop: 12,
  },
  input: {
    backgroundColor: colors.panel2,
    borderColor: colors.line2,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  lede: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
  netPill: {
    borderColor: colors.line2,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  netText: {
    color: colors.dim,
    fontFamily: 'monospace',
    fontSize: 9,
    letterSpacing: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
  primary: {
    alignItems: 'center',
    backgroundColor: colors.lime,
    borderRadius: 12,
    flex: 1,
    paddingVertical: 13,
  },
  primaryText: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: '700',
  },
  retry: {
    alignSelf: 'flex-start',
    borderColor: colors.line2,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  retryText: {
    color: colors.ink,
    fontFamily: 'monospace',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  safe: {
    backgroundColor: colors.bg,
    flex: 1,
  },
  sampleChip: {
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sampleLabel: {
    color: colors.dim,
    fontFamily: 'monospace',
    fontSize: 9,
    letterSpacing: 1,
  },
  samples: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  sampleText: {
    color: colors.muted,
    fontFamily: 'monospace',
    fontSize: 10,
  },
  searchCard: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  searchHint: {
    color: colors.dim,
    fontSize: 10,
    marginTop: 10,
  },
  secondary: {
    alignItems: 'center',
    borderColor: colors.line2,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  secondaryText: {
    color: colors.ink,
    fontFamily: 'monospace',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  stateCard: {
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 16,
  },
  stateText: {
    color: colors.muted,
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
})
