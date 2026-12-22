/**
 * Generates missing Context Rules as TypeScript code
 * Run: npx tsx scripts/generate-missing-context-rules.ts
 * Copy output into context-rules.ts before the ACCESSIBILITY FEATURE PATTERNS section
 */

const MISSING_RULES = [
  // ============================================================
  // STRUCTURE ELEMENTS (native HTML, no axe rules, manual tests needed)
  // ============================================================
  {
    id: 'structure-list',
    description: 'Unordered/ordered lists (ul, ol, li)',
    category: 'structure',
    prosePatterns: [
      '\\bul\\b|\\bol\\b|\\blist\\b',
      '\\bunord\\w*\\s*list\\b|\\bord\\w*\\s*list\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'ul', description: 'Unordered list' },
      { type: 'tag', pattern: 'ol', description: 'Ordered list' },
      { type: 'tag', pattern: 'li', description: 'List item' },
      { type: 'role', pattern: 'list|listitem', description: 'ARIA list/listitem role' }
    ],
    impliedComponentTypes: ['list', 'listitem'],
    impliedCriteria: ['1.3.1', '1.3.2'],
    confidence: 'high'
  },
  {
    id: 'structure-figure',
    description: 'Figure with figcaption',
    category: 'structure',
    prosePatterns: [
      '\\bfigure\\b|\\bfigcaption\\b',
      '\\bimage\\s*with\\s*caption\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'figure', description: 'Figure element' },
      { type: 'tag', pattern: 'figcaption', description: 'Figure caption' },
      { type: 'role', pattern: 'figure', description: 'Figure role' }
    ],
    impliedComponentTypes: ['figure'],
    impliedCriteria: ['1.1.1', '1.3.1'],
    confidence: 'high'
  },
  {
    id: 'structure-details-summary',
    description: 'Disclosure widget (details/summary)',
    category: 'structure',
    prosePatterns: [
      '\\bdetails\\b|\\bsummary\\b|\\bdisclosure\\b',
      '\\bexpand\\s*collapse\\b|\\bshow\\s*hide\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'details', description: 'Details element' },
      { type: 'tag', pattern: 'summary', description: 'Summary element' },
      { type: 'attribute', pattern: 'open', description: 'Open state' }
    ],
    impliedComponentTypes: ['disclosure'],
    impliedCriteria: ['2.1.1', '4.1.2', '2.4.7'],
    confidence: 'high'
  },
  {
    id: 'structure-time',
    description: 'Time element with datetime',
    category: 'structure',
    prosePatterns: [
      '\\btime\\b|\\bdatetime\\b',
      '\\bmachine\\s*readable\\s*(date|time)\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'time', description: 'Time element' },
      { type: 'attribute', pattern: 'datetime=', description: 'Datetime attribute' }
    ],
    impliedComponentTypes: ['time'],
    impliedCriteria: ['1.3.1'],
    confidence: 'medium'
  },
  {
    id: 'structure-code',
    description: 'Code/pre/samp/kbd elements',
    category: 'structure',
    prosePatterns: [
      '\\bcode\\b|\\bpre\\b|\\bsamp\\b|\\bkbd\\b',
      '\\binline\\s*code\\b|\\bcode\\s*block\\b|\\bkeyboard\\s*input\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'code', description: 'Inline code' },
      { type: 'tag', pattern: 'pre', description: 'Preformatted code block' },
      { type: 'tag', pattern: 'samp', description: 'Sample output' },
      { type: 'tag', pattern: 'kbd', description: 'Keyboard input' }
    ],
    impliedComponentTypes: ['code', 'pre', 'samp', 'kbd'],
    impliedCriteria: ['1.3.1'],
    confidence: 'medium'
  },
  {
    id: 'structure-blockquote',
    description: 'Blockquote, q, cite elements',
    category: 'structure',
    prosePatterns: [
      '\\bblockquote\\b|\\bquote\\b|\\bcite\\b|\\bcitation\\b',
      '\\bzitat\\b|\\bquotation\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'blockquote', description: 'Block quotation' },
      { type: 'tag', pattern: 'q', description: 'Inline quotation' },
      { type: 'tag', pattern: 'cite', description: 'Citation reference' }
    ],
    impliedComponentTypes: ['blockquote', 'q', 'cite'],
    impliedCriteria: ['1.3.1'],
    confidence: 'medium'
  },
  {
    id: 'structure-address',
    description: 'Address element for contact info',
    category: 'structure',
    prosePatterns: [
      '\\baddress\\b|\\bcontact\\s*info\\b|\\bauthor\\s*info\\b',
      '\\bkontakt\\s*daten\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'address', description: 'Address/contact element' }
    ],
    impliedComponentTypes: ['address'],
    impliedCriteria: ['1.3.1'],
    confidence: 'medium'
  },
  {
    id: 'structure-abbr',
    description: 'Abbreviation with title',
    category: 'structure',
    prosePatterns: [
      '\\babbr\\b|\\babbreviation\\b|\\bacronym\\b',
      '\\bakronym\\b|\\bkurzform\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'abbr', description: 'Abbreviation element' },
      { type: 'attribute', pattern: 'title=', description: 'Expansion in title attribute' }
    ],
    impliedComponentTypes: ['abbr'],
    impliedCriteria: ['3.1.4'], // AAA
    confidence: 'low'
  },
  {
    id: 'structure-canvas',
    description: 'Canvas element (fallback content needed)',
    category: 'structure',
    prosePatterns: [
      '\\bcanvas\\b|\\bdrawing\\s*surface\\b',
      '\\bwebgl\\b|\\b2d\\s*context\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'canvas', description: 'Canvas element' },
      { type: 'attribute', pattern: 'aria-label=', description: 'Accessible label' },
      { type: 'attribute', pattern: 'role=["\']img["\']', description: 'Image role for canvas' }
    ],
    impliedComponentTypes: ['canvas'],
    impliedCriteria: ['1.1.1', '1.4.11'],
    confidence: 'high'
  },
  {
    id: 'structure-meter',
    description: 'Meter gauge (known range)',
    category: 'structure',
    prosePatterns: [
      '\\bmeter\\b|\\bgauge\\b|\\bknown\\s*range\\b',
      '\\bwert\\s*in\\s*bereichen\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'meter', description: 'Meter element' },
      { type: 'attribute', pattern: 'min=', description: 'Minimum value' },
      { type: 'attribute', pattern: 'max=', description: 'Maximum value' },
      { type: 'attribute', pattern: 'value=', description: 'Current value' },
      { type: 'attribute', pattern: 'low=', description: 'Low threshold' },
      { type: 'attribute', pattern: 'high=', description: 'High threshold' },
      { type: 'attribute', pattern: 'optimum=', description: 'Optimum value' }
    ],
    impliedComponentTypes: ['meter'],
    impliedCriteria: ['1.3.1', '4.1.2'],
    confidence: 'medium'
  },
  {
    id: 'structure-datalist',
    description: 'Datalist for autocomplete options',
    category: 'structure',
    prosePatterns: [
      '\\bdatalist\\b|\\bauto\\s*complete\\s*options\\b',
      '\\bvorgeschlagene\\s*werte\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'datalist', description: 'Datalist element' },
      { type: 'tag', pattern: 'option', description: 'Option in datalist' },
      { type: 'attribute', pattern: 'list=', description: 'Input list attribute referencing datalist' }
    ],
    impliedComponentTypes: ['datalist', 'option'],
    impliedCriteria: ['1.3.1', '3.3.2'],
    confidence: 'medium'
  },
  {
    id: 'structure-output',
    description: 'Output element for calculation results',
    category: 'structure',
    prosePatterns: [
      '\\boutput\\b|\\bberechnung\\s*ergebnis\\b',
      '\\bresult\\s*element\\b|\\blive\\s*region\\s*calculation\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'output', description: 'Output element' },
      { type: 'attribute', pattern: 'for=', description: 'References input elements' },
      { type: 'attribute', pattern: 'role=["\']status["\']', description: 'Status role for live region' }
    ],
    impliedComponentTypes: ['output'],
    impliedCriteria: ['4.1.3'],
    confidence: 'medium'
  },

  // ============================================================
  // ANTI-PATTERNS (semantically wrong, axe does NOT catch)
  // ============================================================
  {
    id: 'div-as-button',
    description: 'div/span with role=button + onclick (use native <button>)',
    category: 'anti-pattern',
    prosePatterns: [
      '\\bdiv\\s*(as|instead of)\\s*button\\b',
      '\\bspan\\s*(as|instead of)\\s*button\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'div\\[role=["\']button', description: 'Div with button role' },
      { type: 'tag', pattern: 'span\\[role=["\']button', description: 'Span with button role' },
      { type: 'attribute', pattern: 'role=["\']button["\']', description: 'Button role on non-button' },
      { type: 'attribute', pattern: 'onclick=', description: 'Click handler' },
      { type: 'attribute', pattern: 'onClick=', description: 'Click handler (React)' }
    ],
    impliedComponentTypes: ['button'],
    impliedCriteria: ['2.1.1', '4.1.2', '2.4.7', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'link-as-button',
    description: 'Anchor with href="#" + role=button (use native <button>)',
    category: 'anti-pattern',
    prosePatterns: [
      '\\blink\\s*(as|instead of)\\s*button\\b',
      '\\banchor\\s*(as|instead of)\\s*button\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'a\\[href=["\']#', description: 'Anchor with href=#' },
      { type: 'tag', pattern: 'a\\[href=["\']javascript:', description: 'Anchor with javascript: href' },
      { type: 'attribute', pattern: 'role=["\']button["\']', description: 'Button role on anchor' }
    ],
    impliedComponentTypes: ['button'],
    impliedCriteria: ['2.1.1', '4.1.2', '2.4.4', '2.4.7'],
    confidence: 'high'
  },
  {
    id: 'clickable-noninteractive',
    description: 'Click handler on non-interactive element without keyboard support (check for delegation)',
    category: 'anti-pattern',
    prosePatterns: [
      '\\bclickable\\s*(div|span|li|td|tr|p)\\b',
      '\\bonclick\\s*on\\s*non.interactive\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'div\\[onclick', description: 'Div with onclick' },
      { type: 'tag', pattern: 'span\\[onclick', description: 'Span with onclick' },
      { type: 'tag', pattern: 'li\\[onclick', description: 'Li with onclick' },
      { type: 'tag', pattern: 'td\\[onclick', description: 'Td with onclick' },
      { type: 'tag', pattern: 'tr\\[onclick', description: 'Tr with onclick' },
      { type: 'tag', pattern: 'p\\[onclick', description: 'P with onclick' },
      { type: 'attribute', pattern: 'onClick=', description: 'Click handler (React)' }
    ],
    impliedComponentTypes: ['button', 'link'],
    impliedCriteria: ['2.1.1', '2.4.7'],
    confidence: 'medium'
  },
  {
    id: 'aria-label-overrides',
    description: 'aria-label overrides visible text (violates 2.5.3 Label in Name)',
    category: 'anti-pattern',
    prosePatterns: [
      '\\baria.label\\s*overrides?\\b',
      '\\baria.label\\s*instead of\\s*visible\\b'
    ],
    codePatterns: [
      { type: 'attribute', pattern: 'aria-label=', description: 'aria-label present' }
      // Note: Need to cross-check with visible text in generator logic
    ],
    impliedComponentTypes: ['button', 'link', 'textbox', 'combobox'],
    impliedCriteria: ['2.5.3'],
    confidence: 'medium'
  }
];

// Generate TypeScript output
function generateRule(rule: typeof MISSING_RULES[0]): string {
  const prosePatterns = rule.prosePatterns.map(pattern => `      '${pattern.replace(/'/g, "\\'")}'`).join(',\n');
  const codePatterns = rule.codePatterns.map(cp => 
    `      { type: '${cp.type}', pattern: '${cp.pattern.replace(/'/g, "\\'")}', description: '${cp.description}' }`
  ).join(',\n');
  const impliedComponentTypes = rule.impliedComponentTypes.map(type => `'${type}'`).join(', ');
  const impliedCriteria = rule.impliedCriteria.map(criterion => `'${criterion}'`).join(', ');

  return `  {
    id: '${rule.id}',
    description: '${rule.description}',
    prosePatterns: [
${prosePatterns}
    ],
    codePatterns: [
${codePatterns}
    ],
    impliedComponentTypes: [${impliedComponentTypes}],
    impliedCriteria: [${impliedCriteria}],
    confidence: '${rule.confidence}'
  }`;
}

console.log('// ============================================================');
console.log('// MISSING RULES - Generated by scripts/generate-missing-context-rules.ts');
console.log('// ============================================================\n');

let currentCategory = '';
for (const rule of MISSING_RULES) {
  if (rule.category !== currentCategory) {
    currentCategory = rule.category;
    const title = currentCategory === 'structure' 
      ? 'STRUCTURE ELEMENTS (native HTML, no axe rules, manual tests needed)'
      : 'ANTI-PATTERNS (semantically wrong, axe does NOT catch)';
    console.log(`  // ============================================================`);
    console.log(`  // ${title}`);
    console.log(`  // ============================================================\n`);
  }
  console.log(generateRule(rule) + ',');
}