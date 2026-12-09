import {useState} from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {
  errorCodes,
  isErrorWithCode,
  pick,
  saveDocuments,
  types,
} from '@react-native-documents/picker';
import {generatePDF} from 'react-native-html-to-pdf';
import {ColorButton} from '../components/ColorButton';
import {extractCvText} from '../services/ocr';
import {closePdf, pdfToImages} from '../services/pdf/pdfToImages';
import {parseCvText} from '../utils/parseCvText';
import {templates} from '../templates';
import type {CvTemplate} from '../templates';
import type {CvData} from '../types/cv';
import CreateCvScreen from './CreateCvScreen';
import PreviewScreen from './PreviewScreen';

export default function AtsScreen() {
  const [template, setTemplate] = useState<CvTemplate | null>(null);
  const [cv, setCv] = useState<CvData | null>(null);
  const [reading, setReading] = useState<'pdf' | 'photo' | null>(null);
  const [making, setMaking] = useState(false);
  const [path, setPath] = useState('');
  const [creating, setCreating] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const reset = () => {
    setCv(null);
    setPath('');
    setSaved(false);
  };

  const changeTemplate = () => {
    reset();
    setTemplate(null);
  };

  // Photo -> ML Kit lines -> parser -> CvData
  const uploadPhoto = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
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
      setReading('photo');
      reset();
      const text = await extractCvText({uri: asset.uri});
      showResult(text);
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setReading(null);
    }
  };

  // PDF -> one image per page -> ML Kit lines -> parser -> CvData
  const uploadPdf = async () => {
    let file: {uri: string; hasRequestedType: boolean} | undefined;
    try {
      [file] = await pick({type: [types.pdf]});
    } catch (e) {
      if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
        return; // user closed the picker
      }
      Alert.alert('Error', (e as Error).message);
      return;
    }

    // Some Android file apps ignore the PDF filter
    if (!file?.uri || !file.hasRequestedType) {
      Alert.alert('Wrong file', 'Please choose a PDF file');
      return;
    }

    try {
      setReading('pdf');
      reset();
      const images = await pdfToImages(file.uri);
      const pages: string[] = [];
      for (const uri of images) {
        pages.push(await extractCvText({uri}));
      }
      showResult(pages.join('\n'));
    } catch (e) {
      Alert.alert('Error', 'PDF could not be read: ' + (e as Error).message);
    } finally {
      await closePdf(file.uri);
      setReading(null);
    }
  };

  // Same last step for PDF and photo
  const showResult = (text: string) => {
    if (!text.trim()) {
      Alert.alert('No text', 'No text found in this CV');
      return;
    }
    setCv(parseCvText(text));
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
      if (!result.filePath) {
        throw new Error('The PDF file was not created');
      }
      setPath(result.filePath);
      setSaved(false);
    } catch (e) {
      Alert.alert('Error', 'PDF could not be made: ' + (e as Error).message);
    } finally {
      setMaking(false);
    }
  };

  // The PDF is made inside the app's private folder, which users cannot
  // easily open. This opens Android's "Save as" dialog, so the user can
  // copy it to Downloads, Documents, Google Drive, etc.
  const savePdf = async () => {
    if (!path || !cv) {
      return;
    }
    const name = cv.basics.name.trim().replace(/[^A-Za-z0-9]+/g, '_');
    const fileName = `${name || 'My'}_CV.pdf`;
    const uri = path.startsWith('file://') ? path : `file://${path}`;

    try {
      setSaving(true);
      await saveDocuments({
        sourceUris: [encodeURI(uri)],
        mimeType: 'application/pdf',
        fileName,
        copy: false,
      });
      setSaved(true);
      Alert.alert('Saved', `${fileName} has been saved to your phone.`);
    } catch (e) {
      if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
        return; // user closed the dialog
      }
      Alert.alert('Error', 'PDF could not be saved: ' + (e as Error).message);
    } finally {
      setSaving(false);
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

  // Step 2c: see the CV in the template before making the PDF
  if (previewing && cv && template) {
    return (
      <PreviewScreen
        html={template.render(cv)}
        onClose={() => setPreviewing(false)}
      />
    );
  }

  // Step 2b: fill a new CV step by step
  if (creating) {
    return (
      <CreateCvScreen
        onCancel={() => setCreating(false)}
        onDone={newCv => {
          reset();
          setCv(newCv);
          setCreating(false);
        }}
      />
    );
  }

  // Step 2: upload a CV (or create a new one) and make the PDF
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Your CV</Text>

      <View style={styles.selected}>
        <Text style={styles.selectedText}>Template: {template.name}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={changeTemplate}
          hitSlop={8}>
          <Text style={styles.change}>Change</Text>
        </Pressable>
      </View>

      <ColorButton
        title="Upload CV (PDF)"
        color={COLORS.green}
        onPress={uploadPdf}
        loading={reading === 'pdf'}
        disabled={reading !== null}
      />
      <View style={styles.gap} />
      <ColorButton
        title="Upload CV photo"
        color={COLORS.orange}
        onPress={uploadPhoto}
        loading={reading === 'photo'}
        disabled={reading !== null}
      />
      <View style={styles.gap} />
      <ColorButton
        title="Create new CV"
        color={COLORS.blue}
        onPress={() => setCreating(true)}
        disabled={reading !== null}
      />

      {cv ? (
        <>
          <View style={styles.gap} />
          <ColorButton
            title="Make PDF"
            color={COLORS.red}
            onPress={makePdf}
            loading={making}
            disabled={making || saving}
          />
          {path ? (
            <>
              <View style={styles.gap} />
              <ColorButton
                title="Save to phone"
                color={COLORS.purple}
                onPress={savePdf}
                loading={saving}
                disabled={making}
              />
            </>
          ) : null}
        </>
      ) : null}

      {cv ? (
        <View style={styles.result}>
          <Text style={styles.readyTitle}>✓ CV ready</Text>
          <Text style={styles.readyName}>{cv.basics.name || 'No name'}</Text>
          {cv.basics.title ? (
            <Text style={styles.readyText}>{cv.basics.title}</Text>
          ) : null}
          <Text style={styles.readyText}>{cvSummary(cv)}</Text>
          <View style={styles.pdfRow}>
            <Text
              style={[path ? styles.saved : styles.hint, styles.pdfText]}>
              {saved
                ? '✓ Saved to your phone'
                : path
                  ? 'PDF is ready. Press Save to phone to keep it in any folder.'
                  : 'Press Make PDF to create your ATS CV.'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Preview CV"
              onPress={() => setPreviewing(true)}
              disabled={making || saving}
              hitSlop={8}
              style={({pressed}) => [
                styles.openButton,
                pressed && styles.openPressed,
              ]}>
              <Text style={styles.openText}>Preview</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Text style={[styles.hint, styles.hintTop]}>
          Upload your CV as a PDF or a photo, or create a new one.
        </Text>
      )}
    </View>
  );
}

// "2 jobs · 1 education · 12 skills"
function cvSummary(cv: CvData) {
  const count = (n: number, word: string) =>
    `${n} ${word}${n === 1 ? '' : 's'}`;
  const parts = [
    count(cv.experience.length, 'job'),
    `${cv.education.length} education`,
    count(cv.skills.length, 'skill'),
  ];
  if (cv.projects.length) {
    parts.push(count(cv.projects.length, 'project'));
  }
  if (cv.certifications.length) {
    parts.push(count(cv.certifications.length, 'certification'));
  }
  return parts.join(' · ');
}

const COLORS = {
  green: '#16a34a',
  orange: '#ea580c',
  blue: '#2563eb',
  red: '#dc2626',
  purple: '#7c3aed',
};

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
  result: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 16,
    marginTop: 20,
  },
  readyTitle: {
    color: '#4ade80',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  readyName: {
    color: '#f8fafc',
    fontSize: 20,
    fontWeight: '700',
  },
  readyText: {
    color: '#cbd5e1',
    fontSize: 14,
    marginTop: 4,
  },
  saved: {
    color: '#38bdf8',
    fontSize: 14,
    marginTop: 12,
  },
  pdfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
  },
  pdfText: {
    flex: 1,
    marginTop: 0,
    marginRight: 12,
  },
  openButton: {
    backgroundColor: '#0e7490',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  openPressed: {
    opacity: 0.7,
  },
  openText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  hintTop: {
    marginTop: 20,
  },
  hint: {
    color: '#94a3b8',
    fontSize: 14,
  },
});