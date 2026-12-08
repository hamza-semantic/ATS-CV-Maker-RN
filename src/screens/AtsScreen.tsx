import {useState} from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {generatePDF} from 'react-native-html-to-pdf';
import {Button} from '../components';
import {extractCvText} from '../services/ocr';
import {parseCvText} from '../utils/parseCvText';
import {templates} from '../templates/index';
import type {CvTemplate} from '../templates/index';
import {sampleCv} from '../constants/sampleCv.ts';
import type {CvData} from '../types/cv';

export default function AtsScreen() {
  const [template, setTemplate] = useState<CvTemplate | null>(null);
  const [cv, setCv] = useState<CvData | null>(null);
  const [ocrText, setOcrText] = useState('');
  const [reading, setReading] = useState(false);
  const [making, setMaking] = useState(false);
  const [path, setPath] = useState('');

  const reset = () => {
    setCv(null);
    setOcrText('');
    setPath('');
  };

  const changeTemplate = () => {
    reset();
    setTemplate(null);
  };

  // Photo -> ML Kit lines -> parser -> CvData
  const uploadPhoto = async () => {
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
      setReading(true);
      reset();

      const text = await extractCvText({uri: asset.uri, base64: asset.base64});
      if (!text.trim()) {
        Alert.alert('No text', 'No text found in this image');
        return;
      }

      setOcrText(text);
      setCv(parseCvText(text));
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setReading(false);
    }
  };

  const useSample = () => {
    reset();
    setCv(sampleCv);
  };

  // CvData -> selected template HTML -> PDF
  const makePdf = async () => {
    if (!cv || !template) {
      return;
    }
    try {
      setMaking(true);
      const result = await generatePDF({
        html: template.render(cv),
        fileName: `cv_${template.id}_${Date.now()}`,
        directory: 'Documents',
      });
      setPath(result.filePath ?? 'no path');
    } catch (e) {
      setPath('Error: ' + (e as Error).message);
    } finally {
      setMaking(false);
    }
  };

  // Step 1: choose a template
  if (!template) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>Choose a template</Text>
        {templates.map(t => (
          <Pressable
            key={t.id}
            accessibilityRole="button"
            accessibilityLabel={`Select ${t.name}`}
            onPress={() => setTemplate(t)}
            style={({pressed}) => [styles.card, pressed && styles.cardPressed]}>
            <Text style={styles.cardTitle}>{t.name}</Text>
            <Text style={styles.cardText}>{t.description}</Text>
            <Text style={styles.cardAction}>Select →</Text>
          </Pressable>
        ))}
      </View>
    );
  }

  // Step 2: upload a CV and make the PDF
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Upload your CV</Text>

      <View style={styles.selected}>
        <Text style={styles.selectedText}>Template: {template.name}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={changeTemplate}
          hitSlop={8}>
          <Text style={styles.change}>Change</Text>
        </Pressable>
      </View>

      <Button title="Upload CV photo" onPress={uploadPhoto} loading={reading} />
      <View style={styles.gap} />
      <Button title="Use sample data (test)" onPress={useSample} loading={false} />

      {cv ? (
        <>
          <View style={styles.gap} />
          <Button title="Make PDF" onPress={makePdf} loading={making} />
        </>
      ) : null}

      {path ? (
        <Text selectable style={styles.path}>
          {path}
        </Text>
      ) : null}

      <ScrollView
        style={styles.result}
        contentContainerStyle={styles.resultContent}>
        {cv ? (
          <>
            <Text style={styles.heading}>Parsed data</Text>
            <Text selectable style={styles.mono}>
              {JSON.stringify(cv, null, 2)}
            </Text>
          </>
        ) : (
          <Text style={styles.hint}>Upload a CV photo or use sample data.</Text>
        )}

        {ocrText ? (
          <>
            <Text style={styles.heading}>OCR text</Text>
            <Text selectable style={styles.mono}>
              {ocrText}
            </Text>
          </>
        ) : null}
      </ScrollView>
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
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 16,
    marginBottom: 12,
  },
  cardPressed: {
    borderColor: '#38bdf8',
  },
  cardTitle: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '700',
  },
  cardText: {
    color: '#cbd5e1',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  cardAction: {
    color: '#38bdf8',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 12,
  },
  selected: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  selectedText: {
    color: '#cbd5e1',
    fontSize: 15,
  },
  change: {
    color: '#38bdf8',
    fontSize: 15,
    fontWeight: '600',
  },
  gap: {
    height: 10,
  },
  path: {
    color: '#38bdf8',
    fontSize: 13,
    marginTop: 12,
  },
  result: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    marginTop: 16,
  },
  resultContent: {
    padding: 16,
  },
  heading: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 8,
  },
  mono: {
    color: '#cbd5e1',
    fontSize: 12,
    fontFamily: 'monospace',
    lineHeight: 18,
  },
  hint: {
    color: '#94a3b8',
    fontSize: 14,
  },
});