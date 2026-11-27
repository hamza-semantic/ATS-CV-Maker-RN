import TextRecognition from '@react-native-ml-kit/text-recognition';
import type { OcrProvider } from '../../types/ocr';

export const mlKitProvider: OcrProvider = {
  name: 'mlkit',
  async extractText(image) {
    const result = await TextRecognition.recognize(image.uri);
    return result.text;
  },
};
