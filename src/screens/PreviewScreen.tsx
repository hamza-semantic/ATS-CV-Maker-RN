import {useEffect, useRef} from 'react';
import {BackHandler, Pressable, StyleSheet, Text, View} from 'react-native';
import {WebView} from 'react-native-webview';

type Props = {
  html: string; // the same HTML that is used for the PDF
  onClose: () => void;
};

// A4 page width in CSS pixels. The page is drawn at this width and the
// WebView shrinks it to fit the phone, so it looks like the real PDF page.
// The user can pinch to zoom.
const PAGE_WIDTH = 794;

const PREVIEW_HEAD = `
  <meta name="viewport" content="width=${PAGE_WIDTH}">
  <style>
    html { background: #e2e8f0; }
    body {
      width: ${PAGE_WIDTH}px;
      box-sizing: border-box;
      padding: 32px;          /* same as @page margin in the PDF */
      background: #ffffff;
      min-height: 1123px;     /* at least one A4 page tall */
    }
  </style>`;

// Adds the preview-only lines into the template's <head>
const toPreviewHtml = (html: string) =>
  html.includes('</head>')
    ? html.replace('</head>', `${PREVIEW_HEAD}</head>`)
    : PREVIEW_HEAD + html;

export default function PreviewScreen({html, onClose}: Props) {
  // Android back button closes the preview
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onCloseRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Preview</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close preview"
          onPress={onClose}
          hitSlop={8}
          style={({pressed}) => [styles.close, pressed && styles.pressed]}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
      <Text style={styles.hint}>
        This is how your ATS CV will look. Pinch to zoom.
      </Text>

      <View style={styles.paper}>
        <WebView
          originWhitelist={['*']}
          source={{html: toPreviewHtml(html)}}
          javaScriptEnabled={false}
          setBuiltInZoomControls
          setDisplayZoomControls={false}
          style={styles.webview}
        />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: '#f8fafc',
    fontSize: 28,
    fontWeight: '700',
  },
  close: {
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  pressed: {
    opacity: 0.7,
  },
  closeText: {
    color: '#f8fafc',
    fontSize: 15,
    fontWeight: '600',
  },
  hint: {
    color: '#94a3b8',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 12,
  },
  paper: {
    flex: 1,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
  },
  webview: {
    flex: 1,
    backgroundColor: '#e2e8f0',
  },
});