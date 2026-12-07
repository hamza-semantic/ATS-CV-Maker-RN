import { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { OcrScreen } from './src/screens/OcrScreen';
import AtsScreen from './src/screens/AtsScreen';

type Tab = 'ocr' | 'ats';

function Main() {
  const [tab, setTab] = useState<Tab>('ocr');
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <View style={styles.screen}>
        {tab === 'ocr' ? <OcrScreen /> : <AtsScreen />}
      </View>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 8 }]}>
        <Pressable style={styles.tab} onPress={() => setTab('ocr')}>
          <Text style={[styles.label, tab === 'ocr' && styles.active]}>
            OCR
          </Text>
        </Pressable>
        <Pressable style={styles.tab} onPress={() => setTab('ats')}>
          <Text style={[styles.label, tab === 'ats' && styles.active]}>
            ATS PDF
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <Main />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  screen: { flex: 1 },
  bar: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  label: { color: '#94a3b8', fontSize: 15, fontWeight: '600' },
  active: { color: '#38bdf8' },
});

export default App;