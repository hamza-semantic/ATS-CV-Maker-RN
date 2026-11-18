import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function TestScreen() {
  const insets = useSafeAreaInsets();
  const [taps, setTaps] = useState(0);

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}>
      <Text style={styles.kicker}>MyApp</Text>
      <Text style={styles.title}>App is running</Text>
      <Text style={styles.body}>
        This screen loaded on {Platform.OS}. The JavaScript bundle is active.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Platform</Text>
        <Text style={styles.value}>{Platform.OS}</Text>
        <Text style={styles.label}>Version</Text>
        <Text style={styles.value}>{String(Platform.Version)}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => setTaps(count => count + 1)}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
        <Text style={styles.buttonText}>
          {taps === 0 ? 'Tap to test' : `Taps: ${taps}`}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0f172a',
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  kicker: {
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    color: '#f8fafc',
    fontSize: 36,
    fontWeight: '700',
    marginTop: 8,
  },
  body: {
    color: '#cbd5e1',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 12,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    marginTop: 28,
    padding: 16,
  },
  label: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    textTransform: 'uppercase',
  },
  value: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '600',
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#38bdf8',
    borderRadius: 12,
    marginTop: 28,
    paddingVertical: 14,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#0f172a',
    fontSize: 16,
    fontWeight: '700',
  },
});
