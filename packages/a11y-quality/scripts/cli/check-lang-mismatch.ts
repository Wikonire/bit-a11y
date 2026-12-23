/**
 * @bit-a11y/a11y-quality – check-lang-mismatch.ts
 * Detects language mismatches between declared lang attribute and actual content
 * WCAG 3.1.1 / 3.1.2 support
 * 
 * Modes:
 *   - element: Check only elements with explicit [lang] attribute (default)
 *   - chunk:   Check all text chunks, inheriting lang from ancestors
 */

import { readFileSync } from 'fs';
import { extname } from 'path';
import { sync as globSync } from 'glob';
import { franc, francAll } from 'franc-min';
import { iso6393 } from 'iso-639-3';
import { JSDOM } from 'jsdom';

interface FixSuggestion {
  originalText: string;
  fixedHtml: string;
  wrapperTag: 'span' | 'q' | 'cite';
  wrapperLang: string;
  startOffset: number;
  endOffset: number;
}

interface LangMismatch {
  file: string;
  element: string;
  selector: string;
  declaredLang: string;
  detectedLang: string;
  detectedLangName: string;
  confidence: number;
  textSnippet: string;
  mode: 'element' | 'chunk';
  chunkIndex?: number;
  fixSuggestions?: FixSuggestion[];
}

interface CheckOptions {
  minTextLength: number;
  confidenceThreshold: number;
  ignoreTags: string[];
  swissTolerance: boolean;
  output: 'text' | 'json';
  mode: 'element' | 'chunk';
}

const DEFAULT_OPTIONS: CheckOptions = {
  minTextLength: 30,
  confidenceThreshold: 0.5,
  ignoreTags: ['CODE', 'PRE', 'KBD', 'SAMP', 'BLOCKQUOTE', 'Q', 'VAR', 'SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'OBJECT', 'EMBED', 'CANVAS', 'SVG', 'MATH'],
  swissTolerance: true,
  output: 'text',
  mode: 'element'
};

const SWISS_LANG_MAP: Record<string, string[]> = {
  'de': ['de', 'gsw'],
  'fr': ['fr'],
  'it': ['it'],
  'rm': ['rm'],
  'en': ['en']
};



function iso3to1(iso3: string): string | null {
  const entry = iso6393.find(language => language.iso6393 === iso3);
  return entry?.iso6391 || null;
}

function isAcceptableMatch(declared: string, detected: string, swissTolerance: boolean): boolean {
  const declaredBase = (declared.split('-')[0] ?? '').toLowerCase();
  const detectedBase = detected.toLowerCase();
  
  if (declaredBase === detectedBase) return true;
  
  if (swissTolerance && SWISS_LANG_MAP[declaredBase]?.includes(detectedBase)) {
    return true;
  }
  
  return false;
}

function getSelector(element: Element): string {
  if (element.id) return `#${element.id}`;
  const path: string[] = [];
  let current: Element | null = element;
  while (current && current !== current.ownerDocument.documentElement) {
    let selector = current.tagName.toLowerCase();
    if (current.className && typeof current.className === 'string') {
      const classes = current.className.trim().split(/\s+/).filter(className => className.length > 0);
      if (classes.length > 0) selector += '.' + classes.join('.');
    }
    path.unshift(selector);
    current = current.parentElement;
  }
  return path.join(' > ');
}

function getInheritedLang(element: Element): string {
  let current: Element | null = element;
  while (current) {
    const lang = current.getAttribute('lang');
    if (lang) return (lang.split('-')[0] ?? '').toLowerCase();
    current = current.parentElement;
  }
  return 'und';
}

function shouldIgnoreElement(element: Element, ignoreTags: string[]): boolean {
  const tagName = element.tagName.toUpperCase();
  if (ignoreTags.includes(tagName)) return true;
  
  // Ignore elements with only whitespace or no text
  const text = element.textContent?.trim() || '';
  if (!text) return true;
  
  // Ignore if no alphabetic characters
  if (!/[a-zA-ZÀ-ÿ]/.test(text)) return true;
  
  return false;
}

function getWrapperForQuote(quoteChar: string): 'span' | 'q' | 'cite' {
  if (['"', '„', '“', '«', '»'].includes(quoteChar)) return 'q';
  if (['\'', '`'].includes(quoteChar)) return 'span';
  return 'span';
}

function findForeignSegments(
  text: string, 
  declaredLang: string, 
  minSegmentLength: number
): FixSuggestion[] {
  const suggestions: FixSuggestion[] = [];
  const usedRanges: Array<{ start: number; end: number }> = [];
  
  // Strategy 1: Find quoted sections that differ from declared lang
  // Match various quote styles with their content (min 20 chars inside quotes for reliability)
  const QUOTE_MIN_LENGTH = Math.max(20, minSegmentLength);
  const quotePatterns = [
    new RegExp(`"([^"]{${QUOTE_MIN_LENGTH},}?)"`, 'g'),
    new RegExp(`'([^']{${QUOTE_MIN_LENGTH},}?)'`, 'g'),
    new RegExp(`«([^»]{${QUOTE_MIN_LENGTH},}?)»`, 'g'),
    new RegExp(`»([^«]{${QUOTE_MIN_LENGTH},}?)«`, 'g'),
    new RegExp(`„([^“]{${QUOTE_MIN_LENGTH},}?)“`, 'g'),
    new RegExp(`“([^”]{${QUOTE_MIN_LENGTH},}?)”`, 'g'),
    new RegExp(`\`([^\`]{${QUOTE_MIN_LENGTH},}?)\``, 'g')
  ];
  
  for (const quoteRegex of quotePatterns) {
    let match;
    while ((match = quoteRegex.exec(text)) !== null) {
      const quotedText = match[1] ?? '';
      const startOffset = match.index + 1;
      const endOffset = startOffset + quotedText.length;
      
      // Skip if overlaps with existing suggestion
      if (usedRanges.some(range => startOffset < range.end && endOffset > range.start)) continue;
      
      const detected = franc(quotedText, { minLength: QUOTE_MIN_LENGTH });
      if (detected === 'und') continue;
      
      const detectedIso1 = iso3to1(detected);
      if (!detectedIso1 || detectedIso1 === declaredLang) continue;
      
      // Sanity check: for very short quotes, franc is unreliable
      // Only accept if quoted text is reasonably long
      if (quotedText.length < QUOTE_MIN_LENGTH) continue;
      
      // Determine quote char from the match
      const quoteChar = match[0].charAt(0);
      const wrapperTag = getWrapperForQuote(quoteChar);
      
      suggestions.push({
        originalText: match[0],
        fixedHtml: `${quoteChar}<${wrapperTag} lang="${detectedIso1}">${quotedText}</${wrapperTag}>${quoteChar}`,
        wrapperTag,
        wrapperLang: detectedIso1,
        startOffset,
        endOffset
      });
      
      usedRanges.push({ start: startOffset, end: endOffset });
    }
  }
  
  // Strategy 2: Slide window for non-quoted foreign text (only if no quote suggestions)
  // Use higher min length and require high confidence
  if (suggestions.length === 0) {
    const slideSuggestions = slideWindowDetection(text, declaredLang, minSegmentLength * 2);
    for (const fixSuggestion of slideSuggestions) {
      // Additional confidence check for slide window
      const detected = franc(fixSuggestion.originalText, { minLength: minSegmentLength * 2 });
      const detectedIso1 = iso3to1(detected);
      if (detectedIso1 && detectedIso1 !== declaredLang) {
        if (!usedRanges.some(range => fixSuggestion.startOffset < range.end && fixSuggestion.endOffset > range.start)) {
          suggestions.push(fixSuggestion);
          usedRanges.push({ start: fixSuggestion.startOffset, end: fixSuggestion.endOffset });
        }
      }
    }
  }
  
  return suggestions;
}

function slideWindowDetection(
  text: string, 
  declaredLang: string, 
  minLength: number
): FixSuggestion[] {
  const suggestions: FixSuggestion[] = [];
  const words = text.split(/\s+/);
  
  for (let windowSize = 3; windowSize <= Math.min(10, words.length); windowSize++) {
    for (let wordIndex = 0; wordIndex <= words.length - windowSize; wordIndex++) {
      const segment = words.slice(wordIndex, wordIndex + windowSize).join(' ');
      if (segment.length < minLength) continue;
      
      const detected = franc(segment, { minLength });
      if (detected === 'und') continue;
      
      const detectedIso1 = iso3to1(detected);
      if (!detectedIso1 || detectedIso1 === declaredLang) continue;
      
      const beforeText = words.slice(0, wordIndex).join(' ');
      const startOffset = beforeText.length + (wordIndex > 0 ? 1 : 0);
      const endOffset = startOffset + segment.length;
      
      suggestions.push({
        originalText: segment,
        fixedHtml: `<span lang="${detectedIso1}">${segment}</span>`,
        wrapperTag: 'span',
        wrapperLang: detectedIso1,
        startOffset,
        endOffset
      });
      
      wordIndex += windowSize - 1;
    }
  }
  
  return suggestions;
}

function* extractTextChunks(
  root: Element, 
  minLength: number, 
  ignoreTags: string[]
): Generator<{
  text: string;
  element: Element;
  inheritedLang: string;
  selector: string;
  chunkIndex: number;
}> {
  const win = root.ownerDocument.defaultView!;
  const walker = root.ownerDocument.createTreeWalker(
    root,
    win.NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        const text = node.textContent?.trim() || '';
        if (!text || text.length < 5) return win.NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return win.NodeFilter.FILTER_REJECT;
        if (shouldIgnoreElement(parent, ignoreTags)) return win.NodeFilter.FILTER_REJECT;
        return win.NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  let currentChunk = '';
  let currentElement: Element | null = null;
  let currentLang = '';
  let chunkIndex = 0;

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement!;
    const text = node.textContent!.trim();
    const lang = getInheritedLang(parent);
    
    // Same language context and same parent → accumulate
    if (lang === currentLang && currentElement === parent) {
      currentChunk += ' ' + text;
    } else {
      // Yield previous chunk if long enough
      if (currentChunk.length >= minLength && currentElement) {
        yield { 
          text: currentChunk, 
          element: currentElement, 
          inheritedLang: currentLang, 
          selector: getSelector(currentElement),
          chunkIndex: chunkIndex++
        };
      }
      currentChunk = text;
      currentElement = parent;
      currentLang = lang;
    }
  }
  
  // Last chunk
  if (currentChunk.length >= minLength && currentElement) {
    yield { 
      text: currentChunk, 
      element: currentElement, 
      inheritedLang: currentLang, 
      selector: getSelector(currentElement),
      chunkIndex: chunkIndex
    };
  }
}

function checkFileElementMode(filePath: string, options: CheckOptions): LangMismatch[] {
  const html = readFileSync(filePath, 'utf-8');
  const mismatches: LangMismatch[] = [];
  
  const dom = new JSDOM(html);
  const doc = dom.window.document;
  
  const pageLang = doc.documentElement.lang || 'und';
  const elements = Array.from(doc.querySelectorAll('[lang]:not(html)'));
  
  for (const el of elements) {
    const tagName = el.tagName.toUpperCase();
    
    if (options.ignoreTags.includes(tagName)) continue;
    
    const declaredLang = el.getAttribute('lang') || pageLang;
    const text = el.textContent?.trim() || '';
    
    if (text.length < options.minTextLength) continue;
    if (!/[a-zA-ZÀ-ÿ]/.test(text)) continue;
    
    const detectedIso3 = franc(text, { minLength: options.minTextLength });
    if (detectedIso3 === 'und') continue;
    
    const detectedIso1 = iso3to1(detectedIso3);
    if (!detectedIso1) continue;
    
    if (isAcceptableMatch(declaredLang, detectedIso1, options.swissTolerance)) continue;
    
    const allResults = francAll(text, { minLength: options.minTextLength });
    const topResult = allResults[0];
    const confidence = topResult ? topResult[1] : 0;
    
    if (confidence < options.confidenceThreshold) continue;
    
    const detectedName = iso6393.find(language => language.iso6393 === detectedIso3)?.name || detectedIso3;
    
    mismatches.push({
      file: filePath,
      element: tagName.toLowerCase(),
      selector: getSelector(el),
      declaredLang,
      detectedLang: detectedIso1,
      detectedLangName: detectedName,
      confidence,
      textSnippet: text.slice(0, 150).replace(/\s+/g, ' '),
      mode: 'element'
    });
  }
  
  return mismatches;
}

function checkFileChunkMode(filePath: string, options: CheckOptions): LangMismatch[] {
  const html = readFileSync(filePath, 'utf-8');
  const mismatches: LangMismatch[] = [];
  
  const dom = new JSDOM(html);
  const doc = dom.window.document;
  
  const pageLang = doc.documentElement.lang || 'und';
  
  // Check all text chunks in the document
  for (const chunk of extractTextChunks(doc.body || doc.documentElement, options.minTextLength, options.ignoreTags)) {
    const declaredLang = chunk.inheritedLang || pageLang;
    
    if (declaredLang === 'und') continue; // No lang anywhere in ancestry
    
    const text = chunk.text;
    
    // Skip if only whitespace/numbers/punctuation
    if (!/[a-zA-ZÀ-ÿ]/.test(text)) continue;
    
    const detectedIso3 = franc(text, { minLength: options.minTextLength });
    if (detectedIso3 === 'und') continue;
    
    const detectedIso1 = iso3to1(detectedIso3);
    if (!detectedIso1) continue;
    
    if (isAcceptableMatch(declaredLang, detectedIso1, options.swissTolerance)) continue;
    
    const allResults = francAll(text, { minLength: options.minTextLength });
    const topResult = allResults[0];
    const confidence = topResult ? topResult[1] : 0;
    
    if (confidence < options.confidenceThreshold) continue;
    
    const detectedName = iso6393.find(language => language.iso6393 === detectedIso3)?.name || detectedIso3;
    
    // Generate fix suggestions for foreign segments
    const fixSuggestions = findForeignSegments(text, declaredLang, options.minTextLength);
    
    mismatches.push({
      file: filePath,
      element: chunk.element.tagName.toLowerCase(),
      selector: chunk.selector,
      declaredLang,
      detectedLang: detectedIso1,
      detectedLangName: detectedName,
      confidence,
      textSnippet: text.slice(0, 150).replace(/\s+/g, ' '),
      mode: 'chunk',
      chunkIndex: chunk.chunkIndex,
      fixSuggestions
    });
  }
  
  return mismatches;
}

function checkFile(filePath: string, options: CheckOptions): LangMismatch[] {
  if (options.mode === 'chunk') {
    return checkFileChunkMode(filePath, options);
  }
  return checkFileElementMode(filePath, options);
}

function printTextResults(allMismatches: LangMismatch[]): void {
  if (allMismatches.length === 0) {
    console.log('Okay: No language mismatches found');
    return;
  }
  
  const byFile = new Map<string, LangMismatch[]>();
  for (const langMismatch of allMismatches) {
    if (!byFile.has(langMismatch.file)) byFile.set(langMismatch.file, []);
    byFile.get(langMismatch.file)!.push(langMismatch);
  }
  
  for (const [file, mismatches] of byFile) {
    console.log(`\nError: ${file}`);
    for (const langMismatch of mismatches) {
      const modeLabel = langMismatch.mode === 'chunk' ? ' [CHUNK]' : '';
      const chunkInfo = langMismatch.chunkIndex !== undefined ? ` (chunk #${langMismatch.chunkIndex})` : '';
      console.log(`  Element: ${langMismatch.element} (${langMismatch.selector})${modeLabel}${chunkInfo}`);
      console.log(`  Declared lang: ${langMismatch.declaredLang} (inherited)`);
      console.log(`  Detected lang: ${langMismatch.detectedLang} (${langMismatch.detectedLangName})`);
      console.log(`  Confidence: ${(langMismatch.confidence * 100).toFixed(1)}%`);
      console.log(`  Text: "${langMismatch.textSnippet}..."`);
      
      // Fix suggestions
      if (langMismatch.fixSuggestions && langMismatch.fixSuggestions.length > 0) {
        console.log(`  Fix:`);
        for (const fix of langMismatch.fixSuggestions) {
          console.log(`    Original: ${fix.originalText}`);
          console.log(`    Fixed:    ${fix.fixedHtml}`);
        }
      }
    }
  }
  
  console.log(`\nResult: ${allMismatches.length} language mismatch(es) found`);
}

function printJsonResults(allMismatches: LangMismatch[]): void {
  console.log(JSON.stringify(allMismatches, null, 2));
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage:
  tsx scripts/cli/check-lang-mismatch.ts <file|dir> [options]

Options:
  --min-length <n>        Minimum text length for detection (default: 30)
  --threshold <n>         Confidence threshold 0-1 (default: 0.5)
  --no-swiss              Disable Swiss language tolerance (de/gsw, etc.)
  --json                  Output as JSON
  --mode <mode>           Check mode: "element" (default) or "chunk"
  --help, -h              Show this help

Modes:
  element  Check only elements with explicit [lang] attribute
  chunk    Check all text chunks, inheriting lang from ancestors
           (detects missing lang attributes on language changes)

Examples:
  tsx scripts/cli/check-lang-mismatch.ts ./dist --json
  tsx scripts/cli/check-lang-mismatch.ts index.html --min-length 50
  tsx scripts/cli/check-lang-mismatch.ts ./dist --mode chunk --json
`);
    return;
  }
  
  if (args.length === 0) {
    console.log('Error: No file or directory specified');
    process.exit(1);
  }
  
  const target = args[0] ?? '';
  const options: CheckOptions = { ...DEFAULT_OPTIONS };
  
  for (let argIndex = 1; argIndex < args.length; argIndex++) {
    switch (args[argIndex]) {
      case '--min-length': {
        const raw = args[++argIndex];
        const value = raw === undefined || raw.trim() === '' ? NaN : Number(raw);
        if (!Number.isInteger(value) || value < 0) {
          console.error(`Error: --min-length requires a non-negative integer, got "${raw ?? ''}"`);
          process.exit(1);
        }
        options.minTextLength = value;
        break;
      }
      case '--threshold': {
        const raw = args[++argIndex];
        const value = raw === undefined || raw.trim() === '' ? NaN : Number(raw);
        if (!Number.isFinite(value) || value < 0 || value > 1) {
          console.error(`Error: --threshold requires a number between 0 and 1, got "${raw ?? ''}"`);
          process.exit(1);
        }
        options.confidenceThreshold = value;
        break;
      }
      case '--no-swiss':
        options.swissTolerance = false;
        break;
      case '--json':
        options.output = 'json';
        break;
      case '--mode': {
        const mode = args[++argIndex];
        if (mode !== 'element' && mode !== 'chunk') {
          console.error(`Error: --mode must be "element" or "chunk", got "${mode ?? ''}"`);
          process.exit(1);
        }
        options.mode = mode;
        break;
      }
    }
  }
  
  let files: string[] = [];
  
  if (extname(target) === '.html' || extname(target) === '.htm') {
    files = [target];
  } else {
    files = globSync('**/*.{html,htm}', { cwd: target, absolute: true });
  }
  
  if (files.length === 0) {
    console.log('Warning: No HTML files found');
    return;
  }
  
  console.log(`Info: Checking ${files.length} file(s) for language mismatches (mode: ${options.mode})...`);
  
  const allMismatches: LangMismatch[] = [];
  
  for (const file of files) {
    try {
      const mismatches = checkFile(file, options);
      allMismatches.push(...mismatches);
    } catch (error) {
      console.log(`Error: Failed to check ${file}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  
  if (options.output === 'json') {
    printJsonResults(allMismatches);
  } else {
    printTextResults(allMismatches);
  }
  
  if (allMismatches.length > 0) {
    process.exit(1);
  }
}

try {
  main();
} catch (error) {
  console.error(error);
}