import {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {closePdf, pdfPagesForView} from '../services/pdf/pdfToImages';
import type {PageImage} from '../services/pdf/pdfToImages';

type Props = {
  path: string; // file path of the PDF (from generatePDF)
  visible: boolean;
  onClose: () => void;
};

// Shows a PDF in a popup inside the app.
// Every page is turned into an image and shown one below the other.
export function PdfViewerModal({path, visible, onClose}: Props) {
  const [pages, setPages] = useState<PageImage[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible || !path) {
      return;
    }
    const uri = path.startsWith('file://') ? path : `file://${path}`;
    let active = true;

    setPages([]);
    setError('');
    pdfPagesForView(uri)
      .then(result => {
        if (active) {
          setPages(result);
        }
      })
      .catch(e => {
        if (active) {
          setError('Could not open the PDF: ' + (e as Error).message);
        }
      });

    // When the popup closes, free memory and delete the page images
    return () => {
      active = false;
      closePdf(uri);
    };
  }, [visible, path]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose} // Android back button
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Your CV</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              hitSlop={8}
              style={({pressed}) => [styles.close, pressed && styles.pressed]}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          {error ? (
            <Text style={styles.error}>{error}</Text>
          ) : pages.length === 0 ? (
            <View style={styles.center}>
              <ActivityIndicator color="#38bdf8" size="large" />
              <Text style={styles.loading}>Opening PDF…</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.pages}>
              {pages.map((page, i) => (
                <View key={page.uri} style={styles.pageWrap}>
                  <Image
                    source={{uri: page.uri}}
                    style={[styles.page, {aspectRatio: page.width / page.height}]}
                    resizeMode="contain"
                    accessibilityLabel={`Page ${i + 1}`}
                  />
                  <Text style={styles.pageNo}>
                    Page {i + 1} of {pages.length}
                  </Text>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '92%',
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    color: '#f8fafc',
    fontSize: 20,
    fontWeight: '700',
  },
  close: {
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.7,
  },
  closeText: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '600',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    color: '#94a3b8',
    marginTop: 10,
  },
  error: {
    color: '#f87171',
    fontSize: 14,
  },
  pages: {
    paddingBottom: 24,
  },
  pageWrap: {
    marginBottom: 16,
  },
  page: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 4,
  },
  pageNo: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
});