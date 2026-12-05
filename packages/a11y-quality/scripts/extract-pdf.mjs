import { PDFParse } from 'pdf-parse';
import { readFileSync } from 'fs';

async function main() {
  const parser = new PDFParse({ verbosity: 0 });
  const data = readFileSync('scripts/test/fixtures/pdf/fedlex/behig_20200701.pdf');
  await parser.load(data, { filename: 'behig.pdf' });
  const behigText = await parser.getText();
  console.log('=== BehiG (first 3000 chars) ===');
  console.log(behigText.substring(0, 3000));
  
  const parser2 = new PDFParse({ verbosity: 0 });
  const data2 = readFileSync('scripts/test/fixtures/pdf/fedlex/behiv_20210101.pdf');
  await parser2.load(data2, { filename: 'behiv.pdf' });
  const behivText = await parser2.getText();
  console.log('=== BehiV (first 3000 chars) ===');
  console.log(behivText.substring(0, 3000));
  
  await parser.destroy();
  await parser2.destroy();
}

main().catch(console.error);
