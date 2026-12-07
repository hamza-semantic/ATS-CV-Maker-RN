export interface OcrImage {
  uri: string;
  base64?: string;
}

export interface OcrProvider {
  name: string;
  extractText(image: OcrImage): Promise<string>;
  // Optional: lines in reading order (used for CV parsing)
  extractLines?(image: OcrImage): Promise<string[]>;
}