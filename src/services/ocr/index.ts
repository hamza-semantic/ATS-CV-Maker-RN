import type { OcrImage } from '../../types/ocr';
import { mlKitProvider } from './mlKitProvider';

const provider = mlKitProvider;

// OCR screen: plain text, same as before
export function extractText(image: OcrImage): Promise<string> {
  return provider.extractText(image);
}

// CV flow: lines sorted in reading order (top to bottom, left to right)
export async function extractCvText(image: OcrImage): Promise<string> {
  if (provider.extractLines) {
    const lines = await provider.extractLines(image);
    return lines.join('\n');
  }
  return provider.extractText(image);
}