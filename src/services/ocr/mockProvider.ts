import type { OcrProvider } from '../../types/ocr';

export const mockProvider: OcrProvider = {
  name: 'mock',
  async extractText() {
    await new Promise<void>(resolve => setTimeout(() => resolve(), 1000));
    return 'Sample extracted text (mock provider).';
  },
};
