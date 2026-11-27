import type { OcrImage } from '../../types/ocr';
import { mlKitProvider } from './mlKitProvider';

const provider = mlKitProvider;

export function extractText(image: OcrImage): Promise<string> {
  return provider.extractText(image);
}
