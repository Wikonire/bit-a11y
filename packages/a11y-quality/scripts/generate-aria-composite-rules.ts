/**
 * Generates ARIA Composite Pattern Rules
 * Run: npx tsx scripts/generate-aria-composite-rules.ts
 * Copy output into context-rules.ts before ACCESSIBILITY FEATURE PATTERNS
 */

const ARIA_COMPOSITE_RULES = [
  {
    id: 'listbox-complete',
    description: 'Complete listbox pattern (role=listbox + options + keyboard + aria)',
    category: 'aria-composite',
    prosePatterns: [
      '\\blistbox\\b|\\bselect\\s*list\\b',
      '\\bcustom\\s*select\\b|\\bmulti\\s*select\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'listbox', description: 'Listbox role' },
      { type: 'role', pattern: 'option', description: 'Option role' },
      { type: 'attribute', pattern: 'aria-multiselectable=', description: 'Multiselect support' },
      { type: 'attribute', pattern: 'aria-activedescendant=', description: 'Active descendant' },
      { type: 'attribute', pattern: 'aria-selected=', description: 'Selected state' },
      { type: 'attribute', pattern: 'aria-orientation=', description: 'Orientation' }
    ],
    impliedComponentTypes: ['listbox', 'option'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.4.3', '4.1.2', '2.4.7', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'combobox-complete',
    description: 'Complete combobox pattern (input + listbox + autocomplete + aria)',
    category: 'aria-composite',
    prosePatterns: [
      '\\bcombobox\\b|\\bauto\\s*complete\\s*input\\b',
      '\\btype\\s*ahead\\b|\\bsearch\\s*suggest\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'combobox', description: 'Combobox role' },
      { type: 'role', pattern: 'listbox', description: 'Popup listbox' },
      { type: 'role', pattern: 'textbox', description: 'Input textbox' },
      { type: 'attribute', pattern: 'aria-autocomplete=["\'](list|both)["\']', description: 'Autocomplete type' },
      { type: 'attribute', pattern: 'aria-controls=', description: 'Controls popup' },
      { type: 'attribute', pattern: 'aria-expanded=', description: 'Expanded state' },
      { type: 'attribute', pattern: 'aria-activedescendant=', description: 'Active option' },
      { type: 'attribute', pattern: 'aria-haspopup=["\']listbox["\']', description: 'Has popup listbox' }
    ],
    impliedComponentTypes: ['combobox', 'textbox', 'listbox', 'option'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.4.3', '4.1.2', '2.4.7', '2.5.8', '3.3.2'],
    confidence: 'high'
  },
  {
    id: 'tree-complete',
    description: 'Complete tree/treegrid pattern (hierarchy + expand/collapse + keyboard)',
    category: 'aria-composite',
    prosePatterns: [
      '\\btree\\b|\\btreeview\\b|\\bhierarchical\\s*(tree|grid)\\b',
      '\\bfolder\\s*tree\\b|\\bexpand\\s*collapse\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'tree', description: 'Tree role' },
      { type: 'role', pattern: 'treegrid', description: 'Treegrid role' },
      { type: 'role', pattern: 'treeitem', description: 'Tree item' },
      { type: 'attribute', pattern: 'aria-expanded=', description: 'Expand state' },
      { type: 'attribute', pattern: 'aria-level=', description: 'Nesting level' },
      { type: 'attribute', pattern: 'aria-setsize=', description: 'Set size' },
      { type: 'attribute', pattern: 'aria-posinset=', description: 'Position in set' },
      { type: 'attribute', pattern: 'aria-selected=', description: 'Selected state' }
    ],
    impliedComponentTypes: ['tree', 'treeitem', 'treegrid'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.4.3', '4.1.2', '2.4.7', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'tablist-complete',
    description: 'Complete tablist pattern (tabs + panels + keyboard + aria)',
    category: 'aria-composite',
    prosePatterns: [
      '\\btablist\\b|\\btab\\s*panel\\b',
      '\\btabs?\\b.*\\bpanels?\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'tablist', description: 'Tablist role' },
      { type: 'role', pattern: 'tab', description: 'Tab role' },
      { type: 'role', pattern: 'tabpanel', description: 'Tabpanel role' },
      { type: 'attribute', pattern: 'aria-selected=', description: 'Selected tab' },
      { type: 'attribute', pattern: 'aria-controls=', description: 'Tab controls panel' },
      { type: 'attribute', pattern: 'aria-labelledby=', description: 'Panel labelled by tab' },
      { type: 'attribute', pattern: 'aria-orientation=', description: 'Orientation' }
    ],
    impliedComponentTypes: ['tablist', 'tab', 'tabpanel'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.4.3', '4.1.2', '2.4.7', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'menu-complete',
    description: 'Complete menu/menubar pattern (menu + items + keyboard + submenus)',
    category: 'aria-composite',
    prosePatterns: [
      '\\bmenubar\\b|\\bmenu\\s*item\\b',
      '\\bcontext\\s*menu\\b|\\bdropdown\\s*menu\\b|\\bsubmenu\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'menu', description: 'Menu role' },
      { type: 'role', pattern: 'menubar', description: 'Menubar role' },
      { type: 'role', pattern: 'menuitem', description: 'Menu item' },
      { type: 'role', pattern: 'menuitemcheckbox', description: 'Checkbox menu item' },
      { type: 'role', pattern: 'menuitemradio', description: 'Radio menu item' },
      { type: 'attribute', pattern: 'aria-haspopup=["\']menu["\']', description: 'Has submenu' },
      { type: 'attribute', pattern: 'aria-expanded=', description: 'Submenu expanded' },
      { type: 'attribute', pattern: 'aria-owns=', description: 'Owns submenu' },
      { type: 'attribute', pattern: 'aria-activedescendant=', description: 'Active descendant' }
    ],
    impliedComponentTypes: ['menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.1.2', '2.4.3', '4.1.2', '2.4.7', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'dialog-complete',
    description: 'Complete dialog pattern (modal + focus trap + aria-labelledby + escape)',
    category: 'aria-composite',
    prosePatterns: [
      '\\bmodal\\s*dialog\\b|\\bdialog\\s*modal\\b',
      '\\baccessible\\s*dialog\\b|\\bfocus\\s*trap\\s*dialog\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'dialog', description: 'Dialog role' },
      { type: 'role', pattern: 'alertdialog', description: 'Alert dialog role' },
      { type: 'attribute', pattern: 'aria-modal=["\']true["\']', description: 'Modal flag' },
      { type: 'attribute', pattern: 'aria-labelledby=', description: 'Dialog title' },
      { type: 'attribute', pattern: 'aria-describedby=', description: 'Dialog description' },
      { type: 'tag', pattern: 'button', description: 'Close button' }
    ],
    impliedComponentTypes: ['dialog', 'alertdialog', 'button'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.1.2', '2.4.3', '4.1.2', '2.4.7', '2.5.8', '3.2.1'],
    confidence: 'high'
  },
  {
    id: 'grid-complete',
    description: 'Complete grid pattern (grid + rows + cells + headers + keyboard nav)',
    category: 'aria-composite',
    prosePatterns: [
      '\\bdata\\s*grid\\b|\\beditable\\s*grid\\b',
      '\\bspreadsheet\\b|\\bgrid\\s*navigation\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'grid', description: 'Grid role' },
      { type: 'role', pattern: 'row', description: 'Row role' },
      { type: 'role', pattern: 'gridcell', description: 'Grid cell' },
      { type: 'role', pattern: 'columnheader', description: 'Column header' },
      { type: 'role', pattern: 'rowheader', description: 'Row header' },
      { type: 'attribute', pattern: 'aria-readonly=["\']false["\']', description: 'Editable grid' },
      { type: 'attribute', pattern: 'aria-selected=', description: 'Cell selection' },
      { type: 'attribute', pattern: 'aria-expanded=', description: 'Expandable rows' },
      { type: 'attribute', pattern: 'aria-level=', description: 'Row grouping level' }
    ],
    impliedComponentTypes: ['grid', 'row', 'gridcell', 'columnheader', 'rowheader'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.4.3', '4.1.2', '2.4.7', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'tooltip-complete',
    description: 'Complete tooltip pattern (tooltip + describedby + hover/focus + dismissible)',
    category: 'aria-composite',
    prosePatterns: [
      '\\btooltip\\b|\\bhover\\s*text\\b|\\bhover\\s*card\\b',
      '\\bdismissible\\s*tooltip\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'tooltip', description: 'Tooltip role' },
      { type: 'attribute', pattern: 'aria-describedby=', description: 'Element described by tooltip' },
      { type: 'attribute', pattern: 'data-tooltip=', description: 'Tooltip trigger' }
    ],
    impliedComponentTypes: ['tooltip'],
    impliedCriteria: ['1.3.1', '1.4.13', '2.4.7', '4.1.2'],
    confidence: 'high'
  },
  {
    id: 'slider-complete',
    description: 'Complete slider pattern (slider + valuemin/max/now + orientation + keyboard)',
    category: 'aria-composite',
    prosePatterns: [
      '\\bslider\\b|\\brange\\s*slider\\b',
      '\\bdrag\\s*to\\s*select\\b|\\bvalue\\s*range\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'slider', description: 'Slider role' },
      { type: 'attribute', pattern: 'aria-valuemin=', description: 'Minimum value' },
      { type: 'attribute', pattern: 'aria-valuemax=', description: 'Maximum value' },
      { type: 'attribute', pattern: 'aria-valuenow=', description: 'Current value' },
      { type: 'attribute', pattern: 'aria-orientation=', description: 'Orientation' },
      { type: 'attribute', pattern: 'aria-valuetext=', description: 'Human-readable value' },
      { type: 'tag', pattern: 'input\\[type="range"\\]', description: 'Native range input' }
    ],
    impliedComponentTypes: ['slider'],
    impliedCriteria: ['1.3.1', '3.3.2', '2.1.1', '2.4.3', '2.4.7', '2.5.1', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'alert-complete',
    description: 'Complete alert pattern (alert/alertdialog + live region + focus management)',
    category: 'aria-composite',
    prosePatterns: [
      '\\balert\\s*dialog\\b|\\bmodal\\s*alert\\b',
      '\\bconfirmation\\s*dialog\\b|\\bdelete\\s*confirm\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'alert', description: 'Alert role (assertive live region)' },
      { type: 'role', pattern: 'alertdialog', description: 'Alert dialog role' },
      { type: 'attribute', pattern: 'aria-live=["\']assertive["\']', description: 'Assertive live region' },
      { type: 'attribute', pattern: 'aria-modal=["\']true["\']', description: 'Modal alert dialog' },
      { type: 'attribute', pattern: 'aria-describedby=', description: 'Alert message' },
      { type: 'tag', pattern: 'button', description: 'Action buttons' }
    ],
    impliedComponentTypes: ['alert', 'alertdialog', 'button'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.1.2', '4.1.2', '4.1.3', '2.4.7'],
    confidence: 'high'
  },
  {
    id: 'feed-complete',
    description: 'Complete feed pattern (feed + articles + infinite scroll + live region)',
    category: 'aria-composite',
    prosePatterns: [
      '\\bfeed\\b|\\bactivity\\s*stream\\b|\\binfinite\\s*scroll\\b',
      '\\bsocial\\s*feed\\b|\\bnews\\s*feed\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'feed', description: 'Feed role' },
      { type: 'role', pattern: 'article', description: 'Article in feed' },
      { type: 'attribute', pattern: 'aria-live=["\']polite["\']', description: 'Polite live region for new items' },
      { type: 'attribute', pattern: 'aria-busy=', description: 'Loading state' }
    ],
    impliedComponentTypes: ['feed', 'article'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.4.3', '4.1.3', '2.4.7'],
    confidence: 'medium'
  }
];

function generateRule(rule: typeof ARIA_COMPOSITE_RULES[0]): string {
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
console.log('// ARIA COMPOSITE PATTERNS (complete patterns with full ARIA)');
console.log('// ============================================================\n');

for (const rule of ARIA_COMPOSITE_RULES) {
  console.log(generateRule(rule) + ',');
}