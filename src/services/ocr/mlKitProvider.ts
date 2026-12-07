import TextRecognition from '@react-native-ml-kit/text-recognition';
import type {OcrProvider} from '../../types/ocr';

type Box = {text: string; top: number; left: number; height: number};

// ML Kit returns text in blocks, and the block order is not always
// top to bottom (a right-side date can come at the very end).
// This puts the lines in reading order: rows from top to bottom,
// and inside one row from left to right.
export function sortLines(boxes: Box[]): string[] {
  const sorted = [...boxes].sort((a, b) => a.top - b.top);
  const rows: Box[][] = [];

  for (const box of sorted) {
    const row = rows[rows.length - 1];
    if (row) {
      const first = row[0];
      const centerA = first.top + first.height / 2;
      const centerB = box.top + box.height / 2;
      const limit = Math.min(first.height, box.height) / 2;
      if (Math.abs(centerA - centerB) <= limit) {
        row.push(box);
        continue;
      }
    }
    rows.push([box]);
  }

  return rows.flatMap(row =>
    row.sort((a, b) => a.left - b.left).map(b => b.text),
  );
}

export const mlKitProvider: OcrProvider = {
  name: 'mlkit',

  // Used by the OCR screen (same as before)
  async extractText(image) {
    const result = await TextRecognition.recognize(image.uri);
    return result.text;
  },

  // Used by the CV flow: one line per item, in reading order
  async extractLines(image) {
    const result = await TextRecognition.recognize(image.uri);
    const boxes: Box[] = [];

    for (const block of result.blocks ?? []) {
      for (const line of block.lines ?? []) {
        if (!line.frame) {
          // No position info: fall back to ML Kit's own order
          return result.text.split('\n');
        }
        boxes.push({
          text: line.text,
          top: line.frame.top,
          left: line.frame.left,
          height: line.frame.height,
        });
      }
    }

    return sortLines(boxes);
  },
};