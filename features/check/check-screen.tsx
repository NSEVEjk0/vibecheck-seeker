import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Haptics from 'expo-haptics'
import { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, fonts } from '@/constants/theme'
import { ResultView } from '@/features/check/result-view'
import { ScanModal } from '@/features/check/scan-modal'
import { WalletBar } from '@/features/wallet/wallet-bar'
import { AnalyzeResult, buildAnalyzeUrl, extractMintFromQr, isMint } from '@/utils/vibecheck'

const RECENT_KEY = 'vibecheck:recent:v1'
type Recent = { mint: string; symbol: string }

function Icon({ color = colors.muted, name, size = 20 }: { color?: string; name: string; size?: number }) {
  return <Text style={[styles.icon, { color, fontSize: size }]}>{name}</Text>
}

export function CheckScreen() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<AnalyzeResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scanVisible, setScanVisible] = useState(false)
  const [recent, setRecent] = useState<Recent[]>([])

  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY)
      .then((raw) => {
        const parsed = raw ? JSON.parse(raw) : []
        if (Array.isArray(parsed)) setRecent(parsed.slice(0, 5))
      })
      .catch(() => {})
  }, [])

  const remember = useCallback((token?: { mint?: string; symbol?: string; name?: string }) => {
    if (!token?.mint || !isMint(token.mint)) return
    const entry: Recent = {
      mint: token.mint,
      symbol: token.symbol || token.name || 'Token',
    }
    setRecent((previous) => {
      const next = [entry, ...previous.filter((item) => item.mint !== entry.mint)].slice(0, 5)
      AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {})
      return next
    })
  }, [])

  const runCheck = useCallback(
    async (value?: string) => {
      const query = String(value ?? input).trim()
      if (!query) {
        setError('Enter a Solana mint or symbol first.')
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {})
        return
      }
      setInput(query)
      setLoading(true)
      setError(null)
      void Haptics.selectionAsync().catch(() => {})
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
        remember(body.token)
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
        Keyboard.dismiss()
      } catch (err) {
        const message =
          err instanceof Error && err.name === 'AbortError'
            ? 'The check timed out. Try again.'
            : err instanceof Error
              ? err.message
              : 'Could not reach the checker.'
        setError(message)
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {})
      } finally {
        clearTimeout(timer)
        setLoading(false)
      }
    },
    [input, remember],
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
    <SafeAreaView edges={['top', 'bottom']} style={styles.safe}>
      <View pointerEvents="none" style={styles.glow} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardDismissMode="on-drag"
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
            <View style={styles.netDot} />
            <Text style={styles.netText}>SEEKER</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrow}>SOLANA ORIGINAL VS COPY</Text>
          </View>
          <Text style={styles.h1}>
            See how much the{'\n'}
            <Text style={styles.h1Accent}>copies have taken.</Text>
          </Text>
          <Text style={styles.lede}>
            Paste a mint or scan a QR. VibeCheck finds the original pool, shows what share of volume and liquidity the
            copies hold, and how far the typical copy has fallen from its highest price.
          </Text>
        </View>

        <View style={styles.searchCard}>
          <Text style={styles.cardLabel}>CHECK A TOKEN</Text>
          <View style={styles.inputRow}>
            <Icon color={colors.dim} name="search" size={20} />
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={setInput}
              onSubmitEditing={() => void runCheck()}
              placeholder="Mint address or symbol"
              placeholderTextColor={colors.dim}
              returnKeyType="search"
              spellCheck={false}
              style={styles.input}
              value={input}
            />
          </View>
          <View style={styles.actions}>
            <Pressable
              disabled={loading}
              onPress={() => void runCheck()}
              style={({ pressed }) => [styles.primary, pressed && styles.pressed, loading && styles.disabled]}
            >
              {loading ? (
                <ActivityIndicator color={colors.bg} size="small" />
              ) : (
                <>
                  <Text style={styles.primaryText}>Check token</Text>
                  <Icon color={colors.bg} name="arrow_forward" size={18} />
                </>
              )}
            </Pressable>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {})
                setScanVisible(true)
              }}
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            >
              <Icon color={colors.ink} name="qr_code_scanner" size={18} />
              <Text style={styles.secondaryText}>Scan</Text>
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
          {recent.length ? (
            <View style={styles.recentRow}>
              <Text style={styles.sampleLabel}>RECENT</Text>
              {recent.map((item) => (
                <Pressable
                  key={item.mint}
                  onPress={() => {
                    setInput(item.mint)
                    void runCheck(item.mint)
                  }}
                  style={styles.sampleChip}
                >
                  <Text style={styles.sampleText}>{item.symbol}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={styles.hintRow}>
            <Icon color={colors.lime2} name="verified_user" size={14} />
            <Text style={styles.searchHint}>Read-only · no wallet needed to check</Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={colors.lime} />
            <Text style={styles.stateText}>Pulling pools, candles, and CoinGecko categories…</Text>
          </View>
        ) : null}

        {error ? (
          <View style={[styles.stateCard, styles.errorCard]}>
            <View style={styles.errorHead}>
              <Icon color={colors.red} name="error" size={18} />
              <Text style={styles.errorTitle}>Unable to check that token</Text>
            </View>
            <Text style={styles.stateText}>{error}</Text>
            <Pressable onPress={() => void runCheck()} style={styles.retry}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {result ? (
          <Animated.View entering={FadeInDown.duration(320)}>
            <ResultView result={result} />
          </Animated.View>
        ) : null}

        <WalletBar />

        <View style={styles.footer}>
          <View style={styles.attribution}>
            <Pressable
              accessibilityLabel="Data powered by CoinGecko"
              accessibilityRole="link"
              onPress={() => void Linking.openURL('https://www.coingecko.com')}
              style={styles.attributionLink}
            >
              <Image resizeMode="contain" source={require('../../assets/coingecko-logo.png')} style={styles.cgLogo} />
              <Text style={styles.attributionText}>Data powered by CoinGecko</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="On-chain data powered by GeckoTerminal"
              accessibilityRole="link"
              onPress={() => void Linking.openURL('https://www.geckoterminal.com')}
              style={styles.attributionLink}
            >
              <Image
                resizeMode="contain"
                source={require('../../assets/geckoterminal-logo.png')}
                style={styles.gtLogo}
              />
              <Text style={styles.attributionText}>On-chain data powered by GeckoTerminal</Text>
            </Pressable>
          </View>
          <Text style={styles.footerText}>Signals, not accusations; not a security audit or financial advice.</Text>
          <Text style={styles.footerMono}>VIBECHECK · SEEKER</Text>
        </View>
      </ScrollView>

      <ScanModal onClose={() => setScanVisible(false)} onScan={handleScan} visible={scanVisible} />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  brand: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  brandCheck: {
    color: colors.bg,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.lime,
    borderRadius: 9,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  brandName: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 18,
    letterSpacing: -0.4,
  },
  cardLabel: {
    color: colors.dim,
    fontFamily: fonts.labelMedium,
    fontSize: 9,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  content: {
    gap: 16,
    paddingBottom: 30,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  disabled: {
    opacity: 0.55,
  },
  errorCard: {
    borderColor: 'rgba(255,107,94,0.45)',
  },
  errorHead: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  errorTitle: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  eyebrow: {
    color: colors.muted,
    fontFamily: fonts.labelMedium,
    fontSize: 9,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  eyebrowDot: {
    backgroundColor: colors.lime,
    borderRadius: 999,
    height: 5,
    width: 5,
  },
  eyebrowRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  attribution: {
    gap: 6,
  },
  attributionLink: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  attributionText: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 10,
  },
  cgLogo: {
    height: 16,
    width: 73,
  },
  gtLogo: {
    height: 15,
    width: 15,
  },
  footer: {
    gap: 8,
    paddingTop: 8,
  },
  footerMono: {
    color: colors.dim,
    fontFamily: fonts.label,
    fontSize: 9,
    letterSpacing: 1,
  },
  footerText: {
    color: colors.dim,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  glow: {
    backgroundColor: 'rgba(201,247,106,0.055)',
    borderRadius: 999,
    height: 320,
    position: 'absolute',
    right: -120,
    top: -130,
    width: 320,
  },
  h1: {
    color: colors.ink,
    fontFamily: fonts.display,
    fontSize: 41,
    letterSpacing: -1.8,
    lineHeight: 43,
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
    gap: 11,
    paddingTop: 14,
  },
  hintRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  icon: {
    fontFamily: 'MaterialSymbols_400Regular',
    lineHeight: 22,
  },
  input: {
    color: colors.ink,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    paddingVertical: 2,
  },
  inputRow: {
    alignItems: 'center',
    backgroundColor: colors.panel2,
    borderColor: colors.line2,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 9,
    marginTop: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  lede: {
    color: colors.muted,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  netDot: {
    backgroundColor: colors.lime,
    borderRadius: 999,
    height: 5,
    width: 5,
  },
  netPill: {
    alignItems: 'center',
    borderColor: colors.line2,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  netText: {
    color: colors.muted,
    fontFamily: fonts.label,
    fontSize: 9,
    letterSpacing: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
  primary: {
    alignItems: 'center',
    backgroundColor: colors.lime,
    borderRadius: 13,
    flex: 1,
    flexDirection: 'row',
    gap: 8,
    height: 50,
    justifyContent: 'center',
  },
  primaryText: {
    color: colors.bg,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  recentRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  retry: {
    alignSelf: 'flex-start',
    borderColor: colors.line2,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  retryText: {
    color: colors.ink,
    fontFamily: fonts.label,
    fontSize: 10,
    letterSpacing: 0.4,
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
    fontFamily: fonts.label,
    fontSize: 8,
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
    fontFamily: fonts.label,
    fontSize: 9,
    letterSpacing: 0.2,
  },
  searchCard: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  searchHint: {
    color: colors.dim,
    fontFamily: fonts.body,
    fontSize: 10,
  },
  secondary: {
    alignItems: 'center',
    borderColor: colors.line2,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    height: 50,
    paddingHorizontal: 16,
  },
  secondaryText: {
    color: colors.ink,
    fontFamily: fonts.label,
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  stateCard: {
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 16,
  },
  stateText: {
    color: colors.muted,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
})
