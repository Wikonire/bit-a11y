import pdfParse from 'pdf-parse';
import { readFileSync } from 'fs';

const buffer = readFileSync('scripts/test/fixtures/pdf/fedlex/behig_20200701.pdf');
const data = await pdfParse(buffer);
console.log('Success, text length:', data.text.length);
