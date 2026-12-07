import {useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import {generatePDF} from 'react-native-html-to-pdf';
import {Button} from '../components';
import {extractCvText} from '../services/ocr';
import {parseCvText} from '../utils/parseCvText';
import {renderAtsTemplate} from '../templates/atsTemplate';
import type {CvData} from '../types/cv';

const sampleCv: CvData = {
  basics: {
    name: 'Hamza Nasir',
    title: 'React Native Developer',
    email: 'hamza@example.com',
    phone: '+92 300 0000000',
    location: 'Karachi, Pakistan',
  },
  summary:
    'Junior React Native developer who builds mobile apps with TypeScript. Experienced in reusable components, API integration, authentication flows and on-device text recognition. Comfortable working with a team, reading existing code and shipping features step by step.',
  experience: [
    {
      company: 'Semantic Solutions',
      role: 'React Native Developer',
      start: '2026',
      end: 'Present',
      points: [
        'Built reusable components and API structure',
        'Added text recognition with ML Kit',
        'Set up axios client with interceptors and token handling',
        'Created an OCR screen with image picker and copy button',
        'Worked with the team lead on weekly reviews and task updates',
      ],
    },
    {
      company: 'Alpha Tech',
      role: 'Mobile App Intern',
      start: '2025',
      end: '2026',
      points: [
        'Developed screens for a food ordering app',
        'Connected the app to REST APIs and handled loading and error states',
        'Fixed UI bugs on different Android screen sizes',
        'Wrote simple documentation for the project setup',
        'Helped test release builds on real devices',
      ],
    },
    {
      company: 'Beta Soft',
      role: 'Junior Frontend Developer',
      start: '2024',
      end: '2025',
      points: [
        'Built responsive web pages with React and CSS',
        'Created reusable form components with validation',
        'Improved page load time by optimizing images',
        'Worked with Git and pull requests every day',
        'Fixed bugs reported by the QA team',
      ],
    },
    {
      company: 'Gamma Studio',
      role: 'Freelance Developer',
      start: '2023',
      end: '2024',
      points: [
        'Built small business websites for local clients',
        'Created a car servicing app prototype in React Native',
        'Added a bottom tab bar and theme support',
        'Prepared release builds and fixed build errors',
        'Communicated with clients to understand and change requirements',
      ],
    },
    {
      company: 'Delta Labs',
      role: 'Trainee Developer',
      start: '2022',
      end: '2023',
      points: [
        'Learned JavaScript, TypeScript and React Native basics',
        'Built a to-do app and a weather app',
        'Practiced object oriented programming in small projects',
        'Presented project demos to the training group',
      ],
    },
  ],
  education: [
    {
      school: 'Sample University',
      degree: 'BS Computer Science',
      start: '2022',
      end: '2026',
    },
    {
      school: 'Sample College',
      degree: 'Intermediate in Computer Science',
      start: '2020',
      end: '2022',
    },
  ],
  skills: [
    'React Native',
    'TypeScript',
    'JavaScript',
    'React',
    'REST APIs',
    'Axios',
    'Git',
    'GitHub',
    'ML Kit',
    'AsyncStorage',
    'HTML',
    'CSS',
  ],
};

export default function AtsScreen() {
  const [cv, setCv] = useState<CvData | null>(null);
  const [ocrText, setOcrText] = useState('');
  const [reading, setReading] = useState(false);
  const [making, setMaking] = useState(false);
  const [path, setPath] = useState('');

  // Photo -> ML Kit text -> parser -> CvData
  const pickCvPhoto = async () => {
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
      setCv(null);
      setOcrText('');
      setPath('');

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
    setCv(sampleCv);
    setOcrText('');
    setPath('');
  };

  // CvData -> ATS HTML -> PDF
  const makePdf = async () => {
    if (!cv) {
      return;
    }
    try {
      setMaking(true);
      const result = await generatePDF({
        html: renderAtsTemplate(cv),
        fileName: `ats_cv_${Date.now()}`,
        directory: 'Documents',
      });
      setPath(result.filePath ?? 'no path');
    } catch (e) {
      setPath('Error: ' + (e as Error).message);
    } finally {
      setMaking(false);
    }
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>CV to ATS PDF</Text>

      <Button title="Pick CV photo" onPress={pickCvPhoto} loading={reading} />
      <View style={styles.gap} />
      <Button title="Use sample data" onPress={useSample} loading={false} />

      {cv ? (
        <>
          <View style={styles.gap} />
          <Button title="Make ATS PDF" onPress={makePdf} loading={making} />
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
          <Text style={styles.hint}>Pick a CV photo or use sample data.</Text>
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