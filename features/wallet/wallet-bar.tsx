import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { colors, fonts } from '@/constants/theme'
import { formatError } from '@/utils/format-error'
import { shortAddress } from '@/utils/vibecheck'

type Busy = 'connect' | 'verify' | 'sign' | 'disconnect' | null
type Status = { tone: 'good' | 'bad'; text: string } | null

export function WalletBar() {
  const { account, chain, connect, disconnect, identity, signIn, signMessages } = useSeekerWallet()
  const [busy, setBusy] = useState<Busy>(null)
  const [status, setStatus] = useState<Status>(null)

  async function run(kind: Busy, action: () => Promise<void>) {
    if (busy) return
    setBusy(kind)
    setStatus(null)
    try {
      await action()
    } catch (error) {
      setStatus({ text: formatError(error), tone: 'bad' })
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {})
    } finally {
      setBusy(null)
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.labelRow}>
          <View style={[styles.dot, account ? styles.dotOn : null]} />
          <Text style={styles.label}>SEEKER WALLET · {chain.toUpperCase()}</Text>
        </View>
        <Text style={[styles.pill, account ? styles.pillOn : null]}>{account ? 'CONNECTED' : 'NOT CONNECTED'}</Text>
      </View>

      {account ? (
        <>
          <Text style={styles.address}>{shortAddress(account.address)}</Text>
          <View style={styles.row}>
            <Pressable
              disabled={Boolean(busy)}
              onPress={() =>
                run('verify', async () => {
                  const result = await signIn({
                    address: account.address,
                    chainId: chain,
                    uri: identity.uri,
                  })
                  setStatus({ text: `Signed in as ${shortAddress(result.address)}`, tone: 'good' })
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
                })
              }
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            >
              {busy === 'verify' ? (
                <ActivityIndicator color={colors.lime} size="small" />
              ) : (
                <>
                  <Text style={styles.actionIcon}>verified_user</Text>
                  <Text style={styles.actionText}>Verify</Text>
                </>
              )}
            </Pressable>
            <Pressable
              disabled={Boolean(busy)}
              onPress={() =>
                run('sign', async () => {
                  const signature = await signMessages(new TextEncoder().encode('VibeCheck: verify wallet'))
                  setStatus({
                    text: `Signed a message with VibeCheck (${signature.length} bytes)`,
                    tone: 'good',
                  })
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
                })
              }
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            >
              {busy === 'sign' ? (
                <ActivityIndicator color={colors.lime} size="small" />
              ) : (
                <>
                  <Text style={styles.actionIcon}>draw</Text>
                  <Text style={styles.actionText}>Sign message</Text>
                </>
              )}
            </Pressable>
          </View>
          <Pressable
            disabled={Boolean(busy)}
            onPress={() =>
              run('disconnect', async () => {
                await disconnect()
                setStatus({ text: 'Wallet disconnected.', tone: 'good' })
              })
            }
          >
            <Text style={styles.disconnect}>Disconnect</Text>
          </Pressable>
        </>
      ) : (
        <Pressable
          disabled={Boolean(busy)}
          onPress={() =>
            run('connect', async () => {
              const next = await connect()
              setStatus({ text: `Connected ${shortAddress(next.address)}`, tone: 'good' })
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {})
            })
          }
          style={({ pressed }) => [styles.connect, pressed && styles.pressed]}
        >
          {busy === 'connect' ? (
            <ActivityIndicator color={colors.bg} />
          ) : (
            <>
              <Text style={styles.connectIcon}>account_balance_wallet</Text>
              <Text style={styles.connectText}>Connect Seeker wallet</Text>
            </>
          )}
        </Pressable>
      )}

      {status ? (
        <Text style={[styles.status, status.tone === 'good' ? styles.statusGood : styles.statusBad]}>
          {status.text}
        </Text>
      ) : null}
      <Text style={styles.note}>
        Checking is read-only. Connecting only verifies ownership; no private keys leave your wallet.
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    alignItems: 'center',
    borderColor: colors.line2,
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 7,
    height: 44,
    justifyContent: 'center',
  },
  actionIcon: {
    color: colors.lime,
    fontFamily: 'MaterialSymbols_400Regular',
    fontSize: 17,
    lineHeight: 20,
  },
  actionText: {
    color: colors.ink,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  address: {
    color: colors.ink,
    fontFamily: fonts.heading,
    fontSize: 20,
    letterSpacing: -0.3,
    marginTop: 10,
  },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
    padding: 18,
  },
  connect: {
    alignItems: 'center',
    backgroundColor: colors.lime,
    borderRadius: 13,
    flexDirection: 'row',
    gap: 9,
    height: 52,
    justifyContent: 'center',
    marginTop: 2,
  },
  connectIcon: {
    color: colors.bg,
    fontFamily: 'MaterialSymbols_400Regular',
    fontSize: 20,
  },
  connectText: {
    color: colors.bg,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
  },
  disconnect: {
    color: colors.red,
    fontFamily: fonts.label,
    fontSize: 10,
    letterSpacing: 0.4,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  dot: {
    backgroundColor: colors.dim,
    borderRadius: 999,
    height: 6,
    width: 6,
  },
  dotOn: {
    backgroundColor: colors.lime,
  },
  head: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    color: colors.dim,
    fontFamily: fonts.labelMedium,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  labelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  note: {
    color: colors.dim,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  pill: {
    borderColor: colors.line2,
    borderRadius: 999,
    borderWidth: 1,
    color: colors.dim,
    fontFamily: fonts.label,
    fontSize: 8,
    letterSpacing: 0.5,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  pillOn: {
    borderColor: 'rgba(201,247,106,0.4)',
    color: colors.lime,
  },
  pressed: {
    opacity: 0.8,
  },
  row: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 2,
  },
  status: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  statusBad: {
    color: colors.red,
  },
  statusGood: {
    color: colors.lime,
  },
})
