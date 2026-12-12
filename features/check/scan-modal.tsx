import { CameraView, useCameraPermissions } from 'expo-camera'
import { useEffect, useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { colors } from '@/constants/theme'

export function ScanModal({
  visible,
  onClose,
  onScan,
}: {
  visible: boolean
  onClose: () => void
  onScan: (data: string) => void
}) {
  const [permission, requestPermission] = useCameraPermissions()
  const [handled, setHandled] = useState(false)

  useEffect(() => {
    if (!visible) setHandled(false)
  }, [visible])

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={
              handled
                ? undefined
                : ({ data }) => {
                    setHandled(true)
                    onScan(data)
                  }
            }
          />
        ) : (
          <View style={styles.center}>
            <Text style={styles.title}>Scan a mint QR</Text>
            <Text style={styles.text}>
              Camera access is needed to scan a Solana mint from a QR code.
            </Text>
            <Pressable style={styles.primary} onPress={() => void requestPermission()}>
              <Text style={styles.primaryText}>Allow camera</Text>
            </Pressable>
          </View>
        )}
        <View style={styles.topBar}>
          <Text style={styles.topTitle}>SCAN A MINT</Text>
          <Pressable style={styles.close} onPress={onClose}>
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
        {permission?.granted ? (
          <Text style={styles.hint}>Point the camera at a QR containing a Solana mint address.</Text>
        ) : null}
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 28,
  },
  close: {
    backgroundColor: 'rgba(8,11,7,0.75)',
    borderColor: colors.line2,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  closeText: {
    color: colors.ink,
    fontFamily: 'monospace',
    fontSize: 11,
    textTransform: 'uppercase',
  },
  hint: {
    bottom: 42,
    color: colors.ink,
    fontSize: 12,
    left: 24,
    position: 'absolute',
    right: 24,
    textAlign: 'center',
  },
  primary: {
    backgroundColor: colors.lime,
    borderRadius: 12,
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryText: {
    color: colors.bg,
    fontSize: 14,
    fontWeight: '700',
  },
  root: {
    backgroundColor: colors.bg,
    flex: 1,
  },
  text: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  title: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '700',
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: 20,
    position: 'absolute',
    right: 20,
    top: 54,
  },
  topTitle: {
    color: colors.ink,
    fontFamily: 'monospace',
    fontSize: 11,
    letterSpacing: 1,
  },
})
