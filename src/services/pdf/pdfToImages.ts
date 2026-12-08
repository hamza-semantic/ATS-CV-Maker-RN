import {PdfPageImage} from '@dariyd/react-native-pdf-page-image';

// ML Kit can only read images, so every PDF page is turned into a PNG first.
// scale 2.0 = sharper image = better OCR.
const SCALE = 2.0;

// A CV is usually 1-3 pages. The limit stops very big files from
// taking too long or using too much memory.
const MAX_PAGES = 5;

export async function pdfToImages(uri: string): Promise<string[]> {
  const {pageCount} = await PdfPageImage.open(uri);
  const pages = Math.min(pageCount, MAX_PAGES);

  const images: string[] = [];
  for (let page = 0; page < pages; page++) {
    const image = await PdfPageImage.generate(uri, page, SCALE);
    images.push(image.uri);
  }
  return images;
}

// Frees memory and deletes the temporary PNG files
export async function closePdf(uri: string) {
  try {
    await PdfPageImage.close(uri);
  } catch {
    // not important if this fails
  }
}