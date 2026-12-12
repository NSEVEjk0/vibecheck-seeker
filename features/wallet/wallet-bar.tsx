import { SeekerConnectButton } from '@solana-mobile/seeker-connect-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { AppActionButton } from '@/components/app-action-button'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { colors } from '@/constants/theme'
import { shortAddress } from '@/utils/vibecheck'

export function WalletBar() {
  const { account, chain, connect, disconnect, identity, signIn, signMessages } = useSeekerWallet()

  return (
    <View style={styles.card}>
      <Text style={styles.label}>SEEKER WALLET · {chain.toUpperCase()}</Text>
      {account ? (
        <>
          <Text style={styles.address}>{shortAddress(account.address)}</Text>
          <AppActionButton
            title="Verify wallet"
            onPress={async () => {
              const result = await signIn({
                address: account.address,
                chainId: chain,
                uri: identity.uri,
              })
              return {
                description: `Signed in as ${shortAddress(result.address)}`,
                status: 'success',
                title: 'Verified',
              } as const
            }}
          />
          <AppActionButton
            title="Sign message"
            onPress={async () => {
              const signature = await signMessages(
                new TextEncoder().encode('VibeCheck: verify wallet'),
              )
              return {
                description: `Signed a message with VibeCheck (${signature.length} bytes)`,
                status: 'success',
                title: 'Signed',
              } as const
            }}
          />
          <Pressable
            onPress={() => void disconnect().catch(console.warn)}
            style={styles.disconnect}
          >
            <Text style={styles.disconnectText}>Disconnect</Text>
          </Pressable>
        </>
      ) : (
        <>
          <SeekerConnectButton
            enabled
            onPress={() => void connect().catch(console.warn)}
            style={styles.connect}
            testID="connect-with-seeker"
          />
          <Text style={styles.note}>
            Connect your Seeker wallet to verify ownership. Checking a token is read-only.
          </Text>
        </>
      )}
      <Text style={styles.note}>
        No private keys leave your wallet. The app only requests a signature.
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  address: {
    color: colors.ink,
    fontFamily: 'monospace',
    fontSize: 16,
    marginTop: 8,
  },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
    padding: 18,
  },
  connect: {
    height: 56,
  },
  disconnect: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  disconnectText: {
    color: colors.red,
    fontFamily: 'monospace',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  label: {
    color: colors.dim,
    fontFamily: 'monospace',
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  note: {
    color: colors.dim,
    fontSize: 11,
    lineHeight: 16,
  },
})
