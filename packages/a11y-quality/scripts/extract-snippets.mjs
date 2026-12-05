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

const behigBuffer = readFileSync('scripts/test/fixtures/pdf/fedlex/behig_20200701.pdf');
const behivBuffer = readFileSync('scripts/test/fixtures/pdf/fedlex/behiv_20210101.pdf');

const behigText = await extractText(behigBuffer);
const behivText = await extractText(behivBuffer);

function findContext(text, search, context = 150) {
  const idx = text.indexOf(search);
  if (idx === -1) return `Nicht gefunden: "${search}"`;
  const start = Math.max(0, idx - context);
  const end = Math.min(text.length, idx + search.length + context);
  return '...' + text.substring(start, end) + '...';
}

console.log('=== BehiG: SR-Nummer (151.3) ===');
console.log(findContext(behigText, '151.3'));
console.log('\n=== BehiG: Art. 14 Abs. 2 ===');
console.log(findContext(behigText, 'Art. 14'));
console.log('\n=== BehiV: SR-Nummer (151.31) ===');
console.log(findContext(behivText, '151.31'));
console.log('\n=== BehiV: Art. 10 ===');
console.log(findContext(behivText, 'Art. 10'));
