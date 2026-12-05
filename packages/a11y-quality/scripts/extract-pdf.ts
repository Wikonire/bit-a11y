import pdfParse from 'pdf-parse';
import { readFileSync } from 'fs';

async function main() {
  const behig = await pdfParse(readFileSync('scripts/test/fixtures/pdf/fedlex/behig_20200701.pdf'));
  console.log('=== BehiG (first 3000 chars) ===');
  console.log(behig.text.substring(0, 3000));
  
  const behiv = await pdfParse(readFileSync('scripts/test/fixtures/pdf/fedlex/behiv_20210101.pdf'));
  console.log('=== BehiV (first 3000 chars) ===');
  console.log(behiv.text.substring(0, 3000));
}

main().catch(console.error);
