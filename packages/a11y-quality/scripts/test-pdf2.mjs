import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { readFileSync } from 'fs';

async function extractText(pdfBuffer) {
  const uint8 = new Uint8Array(pdfBuffer);
  const loadingTask = getDocument({ data: uint8, useWorkerFetch: false, disableWorker: true });
  const pdf = await loadingTask.promise;
  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map(item => item.str).join(' ');
    fullText += strings + '\n';
  }
  return fullText;
}

const buffer = readFileSync('scripts/test/fixtures/pdf/fedlex/behig_20200701.pdf');
const text = await extractText(buffer);
console.log('Success, text length:', text.length);
console.log(text.substring(0, 500));
