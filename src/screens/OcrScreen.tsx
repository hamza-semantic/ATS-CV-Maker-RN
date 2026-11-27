import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { launchImageLibrary } from 'react-native-image-picker';
import { Button } from '../components';
import { extractText } from '../services/ocr';

export function OcrScreen() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const pickAndExtract = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      includeBase64: true,
      quality: 0.8,
      maxWidth: 1600,
      maxHeight: 1600,
    });

    if (result.didCancel) {
      return;
    }
    if (result.errorCode) {
      Alert.alert('Error', result.errorMessage ?? result.errorCode);
      return;
    }

    const asset = result.assets?.[0];
    if (!asset?.uri) {
      Alert.alert('Error', 'Image could not be read');
      return;
    }

    try {
      setLoading(true);
      setText('');
      setCopied(false);
      const extracted = await extractText({ uri: asset.uri, base64: asset.base64 });
      setText(extracted || 'No text found');
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const copyText = () => {
    Clipboard.setString(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const hasText = text !== '' && text !== 'No text found';

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Image to Text</Text>
      <Button title="Pick image" onPress={pickAndExtract} loading={loading} />
      {loading ? <ActivityIndicator style={styles.loader} color="#38bdf8" /> : null}
      <View style={styles.result}>
        <ScrollView contentContainerStyle={styles.resultContent}>
          <Text selectable style={styles.resultText}>
            {text}
          </Text>
        </ScrollView>
        {hasText ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Copy text"
            onPress={copyText}
            hitSlop={8}
            style={styles.copyIcon}>
            <Text style={styles.copyIconText}>{copied ? '✓' : '📋'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 24,
    paddingTop: 64,
  },
  title: {
    color: '#f8fafc',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 20,
  },
  loader: {
    marginTop: 16,
  },
  result: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    marginTop: 20,
  },
  resultContent: {
    padding: 16,
    paddingRight: 52,
  },
  resultText: {
    color: '#f8fafc',
    fontSize: 16,
    lineHeight: 24,
  },
  copyIcon: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
  },
  copyIconText: {
    color: '#f8fafc',
    fontSize: 16,
  },
});