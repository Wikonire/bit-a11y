#!/usr/bin/env node
/**
 * Fetch actual text from W3C Understanding documents on GitHub
 */

const CRITERION_MAP = {
  '1.1.1': 'non-text-content',
  '1.2.1': 'audio-only-and-video-only-prerecorded',
  '1.2.2': 'captions-prerecorded',
  '1.2.3': 'audio-description-or-media-alternative-prerecorded',
  '1.2.4': 'captions-live',
  '1.2.5': 'audio-description-prerecorded',
  '1.3.1': 'info-and-relationships',
  '1.3.2': 'meaningful-sequence',
  '1.3.3': 'sensory-characteristics',
  '1.3.4': 'orientation',
  '1.3.5': 'identify-input-purpose',
  '1.3.6': 'identify-purpose',
  '1.4.1': 'use-of-color',
  '1.4.2': 'audio-control',
  '1.4.3': 'contrast-minimum',
  '1.4.4': 'resize-text',
  '1.4.5': 'images-of-text',
  '1.4.10': 'reflow',
  '1.4.11': 'non-text-contrast',
  '1.4.12': 'text-spacing',
  '1.4.13': 'content-on-hover-or-focus',
  '2.1.1': 'keyboard',
  '2.1.2': 'no-keyboard-trap',
  '2.1.4': 'character-key-shortcuts',
  '2.2.1': 'timing-adjustable',
  '2.2.2': 'pause-stop-hide',
  '2.3.1': 'three-flashes-or-below-threshold',
  '2.3.2': 'three-flashes',
  '2.3.3': 'animation-from-interactions',
  '2.4.1': 'bypass-blocks',
  '2.4.2': 'page-titled',
  '2.4.3': 'focus-order',
  '2.4.4': 'link-purpose-in-context',
  '2.4.5': 'multiple-ways',
  '2.4.6': 'headings-and-labels',
  '2.4.7': 'focus-visible',
  '2.4.11': 'focus-not-obscured-minimum',
  '2.4.12': 'focus-not-obscured-enhanced',
  '2.4.13': 'focus-appearance',
  '2.5.1': 'pointer-gestures',
  '2.5.2': 'pointer-cancellation',
  '2.5.3': 'label-in-name',
  '2.5.4': 'motion-actuation',
  '2.5.5': 'target-size',
  '2.5.6': 'concurrent-input-mechanisms',
  '2.5.7': 'dragging-movements',
  '2.5.8': 'target-size-minimum',
  '3.1.1': 'language-of-page',
  '3.1.2': 'language-of-parts',
  '3.2.1': 'on-focus',
  '3.2.2': 'on-input',
  '3.2.3': 'consistent-navigation',
  '3.2.4': 'consistent-identification',
  '3.2.5': 'change-on-request',
  '3.2.6': 'consistent-help',
  '3.3.1': 'error-identification',
  '3.3.2': 'labels-or-instructions',
  '3.3.3': 'error-suggestion',
  '3.3.4': 'error-prevention-legal-financial-data',
  '3.3.5': 'help',
  '3.3.6': 'error-prevention-all',
  '3.3.7': 'accessible-authentication',
  '3.3.8': 'accessible-authentication-enhanced',
  '4.1.1': 'parsing',
  '4.1.2': 'name-role-value',
  '4.1.3': 'status-messages'
};

const BASE_URL = 'https://raw.githubusercontent.com/w3c/wcag/main/understanding';

function getVersion(criterion) {
  // 2.2 new criteria
  const v22 = ['2.4.11', '2.5.7', '2.5.8', '3.2.6', '3.3.7', '3.3.8', '2.4.12', '2.4.13', '3.3.9'];
  if (v22.includes(criterion)) return '22';
  // 2.1 new criteria
  const v21 = ['1.3.4', '1.3.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13', '2.1.4', '2.2.6', '2.3.3', '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '3.2.5', '4.1.3'];
  if (v21.includes(criterion)) return '21';
  // 4.1.1 removed in 2.2
  if (criterion === '4.1.1') return '21';
  return '20';
}

async function fetchUnderstanding(criterion) {
  const handle = CRITERION_MAP[criterion];
  if (!handle) return null;
  const version = getVersion(criterion);
  const url = `${BASE_URL}/${version}/${handle}.html`;
  
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; bit-a11y-quote-fetcher/1.0)' },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) return null;
    const html = await response.text();
    
    // Extract text content from HTML (first meaningful paragraph after intent)
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&ldquo;/g, '"')
      .replace(/&rdquo;/g, '"')
      .replace(/&lsquo;/g, "'")
      .replace(/&rsquo;/g, "'")
      .replace(/&mdash;/g, '—')
      .replace(/&ndash;/g, '–')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
    
    // Find the first substantial paragraph (skip "The intent of this success criterion...")
    const sentences = text.split('. ');
    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (trimmed.length > 80 && 
          !trimmed.toLowerCase().startsWith('the intent') &&
          !trimmed.toLowerCase().startsWith('this success criterion') &&
          !trimmed.toLowerCase().startsWith('the purpose') &&
          !trimmed.toLowerCase().startsWith('this criterion')) {
        return trimmed.substring(0, 300) + (trimmed.length > 300 ? '...' : '');
      }
    }
    
    // Fallback: first long sentence
    for (const sentence of sentences) {
      if (sentence.trim().length > 80) {
        return sentence.trim().substring(0, 300) + (sentence.trim().length > 300 ? '...' : '');
      }
    }
    
    return text.substring(0, 300) + '...';
  } catch (e) {
    console.error(`Failed to fetch ${criterion}:`, e.message);
    return null;
  }
}

async function main() {
  const criteria = Object.keys(CRITERION_MAP);
  const results = {};
  
  for (const criterion of criteria) {
    console.log(`Fetching ${criterion}...`);
    const quote = await fetchUnderstanding(criterion);
    if (quote) {
      results[criterion] = quote;
      console.log(`  ${criterion}: ${quote.substring(0, 100)}...`);
    } else {
      console.log(`  ${criterion}: FAILED`);
    }
    // Be nice to the server
    await new Promise(r => setTimeout(r, 100));
  }
  
  console.log('\n=== RESULTS ===');
  for (const [criterion, quote] of Object.entries(results)) {
    console.log(`  '${criterion}': '${quote}',`);
  }
}

main().catch(console.error);