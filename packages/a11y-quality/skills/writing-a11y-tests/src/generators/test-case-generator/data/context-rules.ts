/**
 * @bit-a11y/generating-a11y-tests
 * Context Rules - Deterministic prose + code cross-reference rules
 * 
 * These rules map natural language patterns in requirements to WCAG criteria
 * and component types. No LLM - purely deterministic pattern matching.
 */

export interface ContextRule {
  id: string;
  description: string;
  prosePatterns: string[];           // Regex patterns to match in requirements text
  codePatterns: CodePattern[];       // Code patterns to detect
  impliedComponentTypes: string[];   // Component types this rule implies
  impliedCriteria: string[];         // WCAG criteria this rule implies
  confidence: 'high' | 'medium' | 'low';
  /** APG pattern key (e.g., 'combobox', 'dialog', 'tabs') - for APG reference tests */
  apgPattern?: string;
}

export interface CodePattern {
  type: 'tag' | 'attribute' | 'class' | 'role' | 'aria' | 'import' | 'css';
  pattern: string;                   // Regex or exact match
  description: string;
}

export const CONTEXT_RULES: ContextRule[] = [
  // ============================================================
  // FORM PATTERNS
  // ============================================================
  {
    id: 'form-login',
    description: 'Login form with username/password',
    prosePatterns: [
      '\\blogin\\b', '\\bsign\\s*in\\b', '\\bauthenticate\\b',
      '\\busername\\b|\\bemail\\b', '\\bpassword\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'form', description: 'Form element present' },
      { type: 'attribute', pattern: 'type=["\']password["\']', description: 'Password input' },
      { type: 'attribute', pattern: 'type=["\'](email|text)["\']', description: 'Username/email input' },
      { type: 'attribute', pattern: 'autocomplete=["\'](username|email|current-password)["\']', description: 'Autocomplete attributes' }
    ],
    impliedComponentTypes: ['form', 'textbox', 'button', 'link'],
    impliedCriteria: ['1.3.1', '3.3.2', '2.1.1', '2.4.3', '2.4.7', '2.5.3', '2.5.8', '3.3.8'],
    confidence: 'high'
  },
  {
    id: 'form-registration',
    description: 'User registration form',
    prosePatterns: [
      '\\bregister\\b|\\bsign\\s*up\\b|\\bcreate\\s*account\\b',
      '\\bpassword\\b.*\\bconfirm\\b', '\\bterms\\b|\\bconditions\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'form', description: 'Form element' },
      { type: 'attribute', pattern: 'type=["\']password["\']', description: 'Password field' },
      { type: 'attribute', pattern: 'autocomplete=["\']new-password["\']', description: 'New password autocomplete' }
    ],
    impliedComponentTypes: ['form', 'textbox', 'button', 'checkbox', 'link'],
    impliedCriteria: ['1.3.1', '3.3.2', '2.1.1', '2.4.3', '2.4.7', '2.5.3', '2.5.8', '3.3.1', '3.3.3', '3.3.4'],
    confidence: 'high'
  },
  {
    id: 'form-search',
    description: 'Search functionality',
    prosePatterns: [
      '\\bsearch\\b', '\\bfind\\b', '\\bquery\\b',
      '\\bsearch\\s*results?\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'form', description: 'Search form' },
      { type: 'attribute', pattern: 'type=["\']search["\']', description: 'Search input type' },
      { type: 'role', pattern: 'search', description: 'Search landmark' },
      { type: 'attribute', pattern: 'role=["\']search["\']', description: 'Search role' }
    ],
    impliedComponentTypes: ['search', 'textbox', 'button'],
    impliedCriteria: ['1.3.1', '2.1.1', '2.4.7', '2.5.8', '2.4.1'],
    confidence: 'high'
  },
  {
    id: 'form-contact',
    description: 'Contact form',
    prosePatterns: [
      '\\bcontact\\b', '\\bmessage\\b', '\\benquiry\\b|\\binquiry\\b',
      '\\bsubject\\b', '\\bname\\b.*\\bemail\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'form', description: 'Contact form' },
      { type: 'tag', pattern: 'textarea', description: 'Message textarea' },
      { type: 'attribute', pattern: 'name=["\'](message|subject|name)["\']', description: 'Contact fields' }
    ],
    impliedComponentTypes: ['form', 'textbox', 'textarea', 'button'],
    impliedCriteria: ['1.3.1', '3.3.2', '2.1.1', '2.4.3', '2.4.7', '2.5.3', '2.5.8', '3.3.1'],
    confidence: 'medium'
  },
  {
    id: 'form-file-upload',
    description: 'File upload',
    prosePatterns: [
      '\\bupload\\b|\\battach\\b|\\bfile\\b.*\\bselect\\b',
      '\\bdrag\\s*and\\s*drop\\b'
    ],
    codePatterns: [
      { type: 'attribute', pattern: 'type=["\']file["\']', description: 'File input' },
      { type: 'attribute', pattern: 'accept=', description: 'File type restriction' },
      { type: 'class', pattern: 'dropzone|drop-zone|file-drop', description: 'Drag-drop zone' }
    ],
    impliedComponentTypes: ['form', 'file', 'button'],
    impliedCriteria: ['1.3.1', '3.3.2', '2.1.1', '2.4.3', '2.4.7', '2.5.1', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'control-button',
    description: 'Native button element',
    prosePatterns: [
      '\\bbutton\\b|\\bpush\\s*button\\b|\\bsubmit\\s*button\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'button', description: 'Native button element' },
      { type: 'attribute', pattern: 'type=["\']button["\']', description: 'Button type' },
      { type: 'attribute', pattern: 'type=["\']submit["\']', description: 'Submit button' },
      { type: 'attribute', pattern: 'type=["\']reset["\']', description: 'Reset button' }
    ],
    impliedComponentTypes: ['button'],
    impliedCriteria: ['2.1.1', '4.1.2', '2.4.7', '2.5.8'],
    confidence: 'high'
  },

  // ============================================================
  // NAVIGATION PATTERNS
  // ============================================================
  {
    id: 'nav-main',
    description: 'Main navigation menu',
    prosePatterns: [
      '\\bmain\\s*navigation\\b|\\bprimary\\s*navigation\\b',
      '\\bmenu\\b|\\bnavigation\\s*bar\\b|\\bnav\\s*bar\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'nav', description: 'Nav element' },
      { type: 'role', pattern: 'navigation', description: 'Navigation landmark' },
      { type: 'role', pattern: 'menubar', description: 'Menubar role' },
      { type: 'class', pattern: 'nav|navbar|menu', description: 'Navigation class' }
    ],
    impliedComponentTypes: ['navigation', 'link', 'button', 'menu', 'menubar'],
    impliedCriteria: ['2.4.1', '2.4.3', '2.4.7', '1.3.1', '2.1.1', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'nav-breadcrumb',
    description: 'Breadcrumb navigation',
    prosePatterns: [
      '\\bbreadcrumb\\b', '\\bbread\\s*crumb\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'navigation', description: 'Navigation landmark' },
      { type: 'attribute', pattern: 'aria-label=["\']Breadcrumb["\']', description: 'Breadcrumb label' },
      { type: 'class', pattern: 'breadcrumb', description: 'Breadcrumb class' },
      { type: 'attribute', pattern: 'aria-current=["\']page["\']', description: 'Current page marker' }
    ],
    impliedComponentTypes: ['breadcrumb', 'link', 'separator'],
    impliedCriteria: ['2.4.1', '2.4.3', '1.3.1', '2.4.7'],
    confidence: 'high'
  },
  {
    id: 'nav-pagination',
    description: 'Pagination controls',
    prosePatterns: [
      '\\bpagination\\b|\\bpaging\\b', '\\bpage\\s*\\d+\\b',
      '\\bnext\\s*page\\b|\\bprevious\\s*page\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'navigation', description: 'Navigation landmark' },
      { type: 'attribute', pattern: 'aria-label=["\']Pagination["\']', description: 'Pagination label' },
      { type: 'class', pattern: 'pagination|pager', description: 'Pagination class' },
      { type: 'attribute', pattern: 'aria-current=["\']page["\']', description: 'Current page' }
    ],
    impliedComponentTypes: ['pagination', 'link', 'button'],
    impliedCriteria: ['2.1.1', '2.4.3', '2.4.7', '2.5.8', '4.1.2'],
    confidence: 'high'
  },
  {
    id: 'nav-skip-link',
    description: 'Skip to main content link',
    prosePatterns: [
      '\\bskip\\s*(to|link)\\b', '\\bskip\\s*to\\s*main\\b',
      '\\bskip\\s*navigation\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'a', description: 'Anchor element' },
      { type: 'attribute', pattern: 'href=["\']#main["\']|href=["\']#content["\']', description: 'Skip link target' },
      { type: 'class', pattern: 'skip-link|skip-to-main', description: 'Skip link class' }
    ],
    impliedComponentTypes: ['skip-link'],
    impliedCriteria: ['2.4.1', '2.1.1', '2.4.7'],
    confidence: 'high'
  },

  // ============================================================
  // DIALOG/OVERLAY PATTERNS
  // ============================================================
  {
    id: 'dialog-modal',
    description: 'Modal dialog',
    prosePatterns: [
      '\\bmodal\\b|\\bdialog\\b|\\bpopup\\b|\\boverlay\\b',
      '\\bconfirm\\s*dialog\\b|\\balert\\s*dialog\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'dialog', description: 'Dialog role' },
      { type: 'attribute', pattern: 'aria-modal=["\']true["\']', description: 'Modal attribute' },
      { type: 'attribute', pattern: 'aria-labelledby=', description: 'Dialog title reference' },
      { type: 'class', pattern: 'modal|dialog|overlay', description: 'Modal class' }
    ],
    impliedComponentTypes: ['dialog', 'button', 'heading'],
    impliedCriteria: ['2.1.1', '2.1.2', '2.4.3', '4.1.2', '2.4.7', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'dialog-alert',
    description: 'Alert dialog',
    prosePatterns: [
      '\\balert\\s*dialog\\b|\\bconfirmation\\s*dialog\\b',
      '\\bdelete\\s*confirm\\b|\\bconfirm\\s*action\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'alertdialog', description: 'Alert dialog role' },
      { type: 'attribute', pattern: 'aria-modal=["\']true["\']', description: 'Modal attribute' },
      { type: 'attribute', pattern: 'aria-describedby=', description: 'Alert message reference' }
    ],
    impliedComponentTypes: ['alertdialog', 'button'],
    impliedCriteria: ['2.1.1', '2.1.2', '2.4.3', '4.1.2', '2.4.7', '2.5.8', '4.1.3'],
    confidence: 'high'
  },
  {
    id: 'dialog-tooltip',
    description: 'Tooltip or popover',
    prosePatterns: [
      '\\btooltip\\b|\\bpopover\\b|\\bhover\\s*text\\b',
      '\\bhelp\\s*text\\b|\\binfo\\s*icon\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'tooltip', description: 'Tooltip role' },
      { type: 'attribute', pattern: 'aria-describedby=', description: 'Described by tooltip' },
      { type: 'class', pattern: 'tooltip|popover|hint', description: 'Tooltip class' }
    ],
    impliedComponentTypes: ['tooltip'],
    impliedCriteria: ['1.4.13', '2.4.7', '4.1.2'],
    confidence: 'high'
  },

  // ============================================================
  // TABLE/GRID PATTERNS
  // ============================================================
  {
    id: 'table-data',
    description: 'Data table',
    prosePatterns: [
      '\\bdata\\s*table\\b|\\btable\\s*with\\s*(headers?|sorting|filtering)\\b',
      '\\btabular\\s*data\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'table', description: 'Table element' },
      { type: 'tag', pattern: 'th', description: 'Header cells' },
      { type: 'role', pattern: 'table|grid', description: 'Table/grid role' },
      { type: 'role', pattern: 'columnheader|rowheader', description: 'Header roles' },
      { type: 'attribute', pattern: 'scope=["\'](col|row)["\']', description: 'Scope attribute' }
    ],
    impliedComponentTypes: ['table', 'row', 'cell', 'columnheader', 'rowheader'],
    impliedCriteria: ['1.3.1', '1.4.10'],
    confidence: 'high'
  },
  {
    id: 'grid-interactive',
    description: 'Interactive grid/treegrid',
    prosePatterns: [
      '\\beditable\\s*grid\\b|\\binteractive\\s*table\\b',
      '\\bspreadsheet\\b|\\bdata\\s*grid\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'grid|treegrid', description: 'Grid role' },
      { type: 'attribute', pattern: 'aria-readonly=["\']false["\']', description: 'Editable grid' },
      { type: 'attribute', pattern: 'contenteditable=["\']true["\']', description: 'Editable cells' }
    ],
    impliedComponentTypes: ['grid', 'gridcell', 'row', 'columnheader', 'rowheader'],
    impliedCriteria: ['2.1.1', '2.4.3', '1.3.1', '2.4.7', '2.5.8', '4.1.2'],
    confidence: 'high'
  },
  {
    id: 'tree-hierarchical',
    description: 'Tree view navigation',
    prosePatterns: [
      '\\btree\\s*view\\b|\\bhierarchical\\s*navigation\\b',
      '\\bfolder\\s*tree\\b|\\bexpand\\s*collapse\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'tree', description: 'Tree role' },
      { type: 'attribute', pattern: 'aria-expanded=', description: 'Expandable items' },
      { type: 'attribute', pattern: 'aria-level=', description: 'Nesting levels' }
    ],
    impliedComponentTypes: ['tree', 'treeitem'],
    impliedCriteria: ['2.1.1', '2.4.3', '1.3.1', '2.4.7', '2.5.8', '4.1.2'],
    confidence: 'high'
  },

  // ============================================================
  // FORM CONTROL PATTERNS
  // ============================================================
  {
    id: 'control-select',
    description: 'Select dropdown',
    prosePatterns: [
      '\\bdropdown\\b|\\bselect\\b|\\bdrop\\s*down\\b',
      '\\bchoose\\s*from\\s*list\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'select', description: 'Native select' },
      { type: 'role', pattern: 'combobox|listbox', description: 'Custom select' },
      { type: 'attribute', pattern: 'aria-haspopup=["\']listbox["\']', description: 'Has popup listbox' }
    ],
    impliedComponentTypes: ['select', 'combobox', 'listbox', 'option'],
    impliedCriteria: ['1.3.1', '3.3.2', '2.1.1', '2.4.3', '2.4.7', '2.5.3', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'control-autocomplete',
    description: 'Autocomplete/combobox',
    prosePatterns: [
      '\\bautocomplete\\b|\\bauto\\s*complete\\b',
      '\\bsuggest\\b|\\btype\\s*ahead\\b', '\\bcombobox\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'combobox', description: 'Combobox role' },
      { type: 'attribute', pattern: 'aria-autocomplete=["\'](list|both)["\']', description: 'Autocomplete attribute' },
      { type: 'attribute', pattern: 'aria-controls=', description: 'Controls popup' },
      { type: 'attribute', pattern: 'aria-expanded=', description: 'Popup state' }
    ],
    impliedComponentTypes: ['combobox', 'textbox', 'listbox', 'option'],
    impliedCriteria: ['2.1.1', '1.3.1', '3.3.2', '2.4.3', '2.4.7', '2.5.8', '4.1.2'],
    confidence: 'high'
  },
  {
    id: 'control-slider',
    description: 'Slider/range input',
    prosePatterns: [
      '\\bslider\\b|\\brange\\s*slider\\b',
      '\\bdrag\\s*to\\s*select\\b|\\bvalue\\s*range\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'input\\[type="range"\\]', description: 'Native range input' },
      { type: 'role', pattern: 'slider', description: 'Slider role' },
      { type: 'attribute', pattern: 'aria-valuemin=', description: 'Min value' },
      { type: 'attribute', pattern: 'aria-valuemax=', description: 'Max value' },
      { type: 'attribute', pattern: 'aria-orientation=', description: 'Orientation' }
    ],
    impliedComponentTypes: ['slider'],
    impliedCriteria: ['1.3.1', '3.3.2', '2.1.1', '2.4.3', '2.4.7', '2.5.1', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'control-tabs',
    description: 'Tabbed interface',
    prosePatterns: [
      '\\btabs?\\b|\\btabbed\\s*(interface|panel)\\b',
      '\\bswitch\\s*between\\s*(views|panels)\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'tablist', description: 'Tablist role' },
      { type: 'role', pattern: 'tab', description: 'Tab role' },
      { type: 'role', pattern: 'tabpanel', description: 'Tabpanel role' },
      { type: 'attribute', pattern: 'aria-controls=', description: 'Tab controls panel' },
      { type: 'attribute', pattern: 'aria-selected=', description: 'Tab selected state' }
    ],
    impliedComponentTypes: ['tablist', 'tab', 'tabpanel'],
    impliedCriteria: ['2.1.1', '2.4.3', '1.3.1', '2.4.7', '2.5.8', '4.1.2'],
    confidence: 'high'
  },
  {
    id: 'control-switch',
    description: 'Toggle switch',
    prosePatterns: [
      '\\bswitch\\b|\\btoggle\\b|\\bon\\s*/\\s*off\\b',
      '\\benable\\s*/\\s*disable\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'switch', description: 'Switch role' },
      { type: 'attribute', pattern: 'type=["\']checkbox["\']', description: 'Checkbox used as switch' },
      { type: 'class', pattern: 'switch|toggle', description: 'Switch class' },
      { type: 'attribute', pattern: 'aria-checked=', description: 'Checked state' }
    ],
    impliedComponentTypes: ['switch'],
    impliedCriteria: ['1.3.1', '3.3.2', '2.1.1', '2.4.3', '2.4.7', '2.5.8', '4.1.2'],
    confidence: 'high'
  },

  // ============================================================
  // FEEDBACK/STATUS PATTERNS
  // ============================================================
  {
    id: 'feedback-alert',
    description: 'Alert/error message',
    prosePatterns: [
      '\\balert\\b|\\berror\\s*message\\b|\\bwarning\\b',
      '\\bnotification\\b.*\\b(urgent|important)\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'alert', description: 'Alert role' },
      { type: 'attribute', pattern: 'aria-live=["\']assertive["\']', description: 'Assertive live region' },
      { type: 'class', pattern: 'alert|error|warning', description: 'Alert class' }
    ],
    impliedComponentTypes: ['alert'],
    impliedCriteria: ['4.1.3', '3.3.1', '2.4.7'],
    confidence: 'high'
  },
  {
    id: 'feedback-toast',
    description: 'Toast/notification',
    prosePatterns: [
      '\\btoast\\b|\\bnotification\\b|\\bsnackbar\\b',
      '\\btemporary\\s*message\\b|\\bauto\\s*dismiss\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'status', description: 'Status role' },
      { type: 'attribute', pattern: 'aria-live=["\']polite["\']', description: 'Polite live region' },
      { type: 'class', pattern: 'toast|snackbar|notification', description: 'Toast class' }
    ],
    impliedComponentTypes: ['status'],
    impliedCriteria: ['4.1.3', '2.4.7'],
    confidence: 'high'
  },
  {
    id: 'feedback-progress',
    description: 'Progress indicator',
    prosePatterns: [
      '\\bprogress\\s*(bar|indicator)\\b|\\bloading\\s*indicator\\b',
      '\\bpercent\\s*complete\\b|\\bstep\\s*\\d+\\s*of\\s*\\d+\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'progressbar', description: 'Progressbar role' },
      { type: 'attribute', pattern: 'aria-valuenow=', description: 'Current progress' },
      { type: 'attribute', pattern: 'aria-valuemin=', description: 'Min progress' },
      { type: 'attribute', pattern: 'aria-valuemax=', description: 'Max progress' },
      { type: 'tag', pattern: 'progress', description: 'Native progress element' }
    ],
    impliedComponentTypes: ['progressbar'],
    impliedCriteria: ['1.3.1', '4.1.2', '4.1.3'],
    confidence: 'high'
  },

  // ============================================================
  // MEDIA PATTERNS
  // ============================================================
  {
    id: 'media-image',
    description: 'Image content',
    prosePatterns: [
      '\\bimage\\b|\\bphoto\\b|\\bgraphic\\b|\\bicon\\b',
      '\\balt\\s*text\\b|\\balternative\\s*text\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'img', description: 'Image element' },
      { type: 'tag', pattern: 'picture', description: 'Picture element' },
      { type: 'attribute', pattern: 'alt=', description: 'Alt attribute' },
      { type: 'role', pattern: 'img|graphics-document|graphics-symbol', description: 'Image roles' }
    ],
    impliedComponentTypes: ['img', 'figure'],
    impliedCriteria: ['1.1.1'],
    confidence: 'high'
  },
  {
    id: 'media-video',
    description: 'Video content',
    prosePatterns: [
      '\\bvideo\\b|\\bmedia\\s*player\\b',
      '\\bcaptions?\\b|\\bsubtitles?\\b|\\baudio\\s*description\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'video', description: 'Video element' },
      { type: 'tag', pattern: 'track\\[kind="captions"\\]', description: 'Captions track' },
      { type: 'tag', pattern: 'track\\[kind="descriptions"\\]', description: 'Audio descriptions track' }
    ],
    impliedComponentTypes: ['figure'],
    impliedCriteria: ['1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5'],
    confidence: 'high'
  },
  {
    id: 'media-audio',
    description: 'Audio content',
    prosePatterns: [
      '\\baudio\\b|\\bpodcast\\b|\\bsound\\b',
      '\\btranscript\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'audio', description: 'Audio element' },
      { type: 'tag', pattern: 'track\\[kind="captions"\\]', description: 'Captions track' }
    ],
    impliedComponentTypes: ['figure'],
    impliedCriteria: ['1.2.1', '1.2.2', '1.2.4'],
    confidence: 'high'
  },

  // ============================================================
  // INTERACTION PATTERNS
  // ============================================================
  {
    id: 'interaction-drag-drop',
    description: 'Drag and drop',
    prosePatterns: [
      '\\bdrag\\s*and\\s*drop\\b|\\bdraggable\\b',
      '\\breorder\\b|\\bmove\\s*items\\b'
    ],
    codePatterns: [
      { type: 'attribute', pattern: 'draggable=["\']true["\']', description: 'Draggable attribute' },
      { type: 'attribute', pattern: 'aria-dropeffect=', description: 'Drop effect' },
      { type: 'attribute', pattern: 'aria-grabbed=', description: 'Grabbed state' },
      { type: 'class', pattern: 'drag|drop|sortable', description: 'Drag-drop classes' }
    ],
    impliedComponentTypes: ['grid', 'listbox', 'tree'],
    impliedCriteria: ['2.1.1', '2.5.1', '2.5.7'],
    confidence: 'high'
  },
  {
    id: 'interaction-infinite-scroll',
    description: 'Infinite scroll',
    prosePatterns: [
      '\\binfinite\\s*scroll\\b|\\bload\\s*more\\b',
      '\\bendless\\s*scroll\\b'
    ],
    codePatterns: [
      { type: 'class', pattern: 'infinite-scroll|load-more', description: 'Infinite scroll class' },
      { type: 'attribute', pattern: 'role=["\']feed["\']', description: 'Feed role' }
    ],
    impliedComponentTypes: ['list', 'listitem', 'button'],
    impliedCriteria: ['2.1.1', '2.4.3', '2.4.7', '4.1.3'],
    confidence: 'medium'
  },
  {
    id: 'interaction-carousel',
    description: 'Carousel/slider',
    prosePatterns: [
      '\\bcarousel\\b|\\bslider\\b.*\\bimage\\b',
      '\\bauto\\s*rotate\\b|\\bslide\\s*show\\b'
    ],
    codePatterns: [
      { type: 'role', pattern: 'region', description: 'Carousel region' },
      { type: 'attribute', pattern: 'aria-roledescription=["\']carousel["\']', description: 'Carousel role description' },
      { type: 'class', pattern: 'carousel|slider', description: 'Carousel class' },
      { type: 'attribute', pattern: 'aria-live=', description: 'Live region for auto-rotate' }
    ],
    impliedComponentTypes: ['region', 'button', 'img'],
    impliedCriteria: ['2.1.1', '2.2.2', '2.4.3', '2.4.7', '4.1.2'],
    confidence: 'medium'
  },

  // ============================================================
  // LANGUAGE/LOCALIZATION PATTERNS
  // ============================================================
  {
    id: 'lang-page',
    description: 'Page language declaration',
    prosePatterns: [
      '\\blanguage\\b|\\blang\\s*attribute\\b',
      '\\bmultilingual\\b|\\btranslation\\b'
    ],
    codePatterns: [
      { type: 'attribute', pattern: 'html\\[lang=', description: 'HTML lang attribute' },
      { type: 'attribute', pattern: '\\[lang=', description: 'Lang on any element' }
    ],
    impliedComponentTypes: [],
    impliedCriteria: ['3.1.1', '3.1.2'],
    confidence: 'high'
  },
  {
    id: 'html-lang-mismatch-element',
    description: 'Explicit lang attribute does not match actual content language (WCAG 3.1.2)',
    prosePatterns: [
      '\\blang\\s*mismatch\\b|\\bwrong\\s*language\\b',
      '\\bforeign\\s*text\\b|\\bquote\\s*in\\s*other\\s*language\\b'
    ],
    codePatterns: [
      { type: 'attribute', pattern: '\\[lang=', description: 'Element with explicit lang attribute' }
    ],
    impliedComponentTypes: ['text', 'paragraph', 'heading', 'link', 'button', 'listitem', 'cell'],
    impliedCriteria: ['3.1.1', '3.1.2'],
    confidence: 'high'
  },
  {
    id: 'html-lang-mismatch-chunk',
    description: 'Inherited lang does not match content language - missing lang on language change (WCAG 3.1.2)',
    prosePatterns: [
      '\\bmultilingual\\b|\\btranslation\\b|\\blanguage\\s*change\\b',
      '\\bmixed\\s*language\\b|\\bforeign\\s*segment\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'html\\[lang=', description: 'HTML with lang attribute (base language)' },
      { type: 'tag', pattern: 'p', description: 'Paragraph text content' },
      { type: 'tag', pattern: 'li', description: 'List item text content' },
      { type: 'tag', pattern: 'td', description: 'Table cell text content' },
      { type: 'tag', pattern: 'th', description: 'Table header text content' },
      { type: 'tag', pattern: 'a', description: 'Link text content' },
      { type: 'tag', pattern: 'span', description: 'Inline text content' },
      { type: 'tag', pattern: 'h1', description: 'Heading text content' },
      { type: 'tag', pattern: 'h2', description: 'Heading text content' },
      { type: 'tag', pattern: 'h3', description: 'Heading text content' },
      { type: 'tag', pattern: 'h4', description: 'Heading text content' },
      { type: 'tag', pattern: 'h5', description: 'Heading text content' },
      { type: 'tag', pattern: 'h6', description: 'Heading text content' },
      { type: 'tag', pattern: 'button', description: 'Button text content' },
      { type: 'tag', pattern: 'label', description: 'Label text content' },
      { type: 'tag', pattern: 'div', description: 'Generic container text content' },
      { type: 'tag', pattern: 'section', description: 'Section text content' },
      { type: 'tag', pattern: 'article', description: 'Article text content' }
    ],
    impliedComponentTypes: ['text', 'paragraph', 'listitem', 'cell', 'link', 'heading', 'button', 'label'],
    impliedCriteria: ['3.1.1', '3.1.2'],
    confidence: 'medium'
  },

  // ============================================================
  // STRUCTURE PATTERNS
  // ============================================================
  {
    id: 'structure-heading',
    description: 'Native heading elements h1-h6 (preferred over ARIA role=heading)',
    prosePatterns: [
      '\\bheading\\b|\\bheadline\\b|\\bh[1-6]\\b',
      '\\bsection\\s*heading\\b|\\bpage\\s*title\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'h1', description: 'Heading level 1' },
      { type: 'tag', pattern: 'h2', description: 'Heading level 2' },
      { type: 'tag', pattern: 'h3', description: 'Heading level 3' },
      { type: 'tag', pattern: 'h4', description: 'Heading level 4' },
      { type: 'tag', pattern: 'h5', description: 'Heading level 5' },
      { type: 'tag', pattern: 'h6', description: 'Heading level 6' }
    ],
    impliedComponentTypes: ['heading'],
    impliedCriteria: ['1.3.1', '2.4.6', '2.4.10'],
    confidence: 'high'
  },
  {
    id: 'heading-role-misuse',
    description: 'ARIA role=heading used instead of native h1-h6 (anti-pattern, should refactor)',
    prosePatterns: [
      '\\brole=["\']heading["\']',
      '\\baria-level='
    ],
    codePatterns: [
      { type: 'role', pattern: 'heading', description: 'ARIA heading role (should use native h1-h6)' },
      { type: 'attribute', pattern: 'aria-level=', description: 'ARIA heading level (requires native heading)' }
    ],
    impliedComponentTypes: ['heading'],
    impliedCriteria: ['1.3.1', '2.4.6', '4.1.2'],
    confidence: 'medium'
  },
  {
    id: 'navigation-link',
    description: 'Anchor links with href',
    prosePatterns: [
      '\\blink\\b|\\banchor\\b|\\bhyperlink\\b',
      '\\bnavigate\\s*to\\b|\\bgo\\s*to\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'a\\[href', description: 'Anchor with href' },
      { type: 'tag', pattern: 'a', description: 'Anchor element' },
      { type: 'role', pattern: 'link', description: 'Link role' },
      { type: 'attribute', pattern: 'href=', description: 'Href attribute' }
    ],
    impliedComponentTypes: ['link'],
    impliedCriteria: ['2.1.1', '2.4.4', '2.4.7', '1.3.1'],
    confidence: 'high'
  },
  {
    id: 'structure-table',
    description: 'Data table with headers',
    prosePatterns: [
      '\\btable\\b|\\bdata\\s*table\\b',
      '\\btabular\\s*data\\b|\\bgrid\\s*data\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'table', description: 'Table element' },
      { type: 'tag', pattern: 'th', description: 'Table header cell' },
      { type: 'tag', pattern: 'td', description: 'Table data cell' },
      { type: 'role', pattern: 'table|grid', description: 'Table/grid role' },
      { type: 'role', pattern: 'columnheader|rowheader', description: 'Header roles' },
      { type: 'attribute', pattern: 'scope=["\'](col|row)["\']', description: 'Scope attribute' }
    ],
    impliedComponentTypes: ['table', 'row', 'cell', 'columnheader', 'rowheader'],
    impliedCriteria: ['1.3.1', '1.3.2', '1.4.3'],
    confidence: 'high'
  },
  {
    id: 'form-control',
    description: 'Form input controls',
    prosePatterns: [
      '\\binput\\b|\\bform\\s*field\\b|\\btext\\s*field\\b',
      '\\bselect\\b|\\bdropdown\\b|\\btextarea\\b',
      '\\blabel\\b|\\bform\\s*label\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'input', description: 'Input element' },
      { type: 'tag', pattern: 'select', description: 'Select element' },
      { type: 'tag', pattern: 'textarea', description: 'Textarea element' },
      { type: 'tag', pattern: 'label', description: 'Label element' },
      { type: 'attribute', pattern: 'for=', description: 'Label for attribute' },
      { type: 'attribute', pattern: 'id=', description: 'Input id for label association' },
      { type: 'role', pattern: 'textbox|combobox|listbox', description: 'Form control roles' }
    ],
    impliedComponentTypes: ['textbox', 'combobox', 'listbox', 'option', 'searchbox'],
    impliedCriteria: ['1.3.1', '1.3.5', '3.3.2', '2.1.1', '2.4.7', '2.5.3', '2.5.8'],
    confidence: 'high'
  },
  {
    id: 'embed-iframe',
    description: 'Embedded iframe content',
    prosePatterns: [
      '\\biframe\\b|\\bembed\\b|\\bembedded\\s*content\\b',
      '\\bthird\\s*party\\s*content\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'iframe', description: 'Iframe element' },
      { type: 'tag', pattern: 'embed', description: 'Embed element' },
      { type: 'tag', pattern: 'object', description: 'Object element' },
      { type: 'attribute', pattern: 'title=', description: 'Iframe title attribute' },
      { type: 'attribute', pattern: 'src=', description: 'Iframe source' }
    ],
    impliedComponentTypes: ['iframe'],
    impliedCriteria: ['2.4.1', '1.3.1', '2.1.1'],
    confidence: 'high'
  },
  {
    id: 'structure-dl',
    description: 'Definition list (dl, dt, dd)',
    prosePatterns: [
      '\\bdefinition\\s*list\\b|\\bdl\\b|\\bdt\\b|\\bdd\\b',
      '\\bterm\\s*definition\\b|\\bglossary\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'dl', description: 'Definition list' },
      { type: 'tag', pattern: 'dt', description: 'Definition term' },
      { type: 'tag', pattern: 'dd', description: 'Definition description' },
      { type: 'role', pattern: 'definition', description: 'Definition role' }
    ],
    impliedComponentTypes: ['definition', 'term', 'description'],
    impliedCriteria: ['1.3.1', '1.3.2'],
    confidence: 'high'
  },
  {
    id: 'structure-landmark',
    description: 'ARIA landmarks and semantic sections',
    prosePatterns: [
      '\\blandmark\\b|\\bmain\\s*content\\b|\\bsection\\b',
      '\\bnavigation\\b|\\baside\\b|\\bbanner\\b|\\bcontentinfo\\b',
      '\\bregion\\b|\\bcomplementary\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'main', description: 'Main landmark' },
      { type: 'tag', pattern: 'nav', description: 'Navigation landmark' },
      { type: 'tag', pattern: 'aside', description: 'Aside/complementary landmark' },
      { type: 'tag', pattern: 'header', description: 'Header/banner landmark' },
      { type: 'tag', pattern: 'footer', description: 'Footer/contentinfo landmark' },
      { type: 'tag', pattern: 'section\\[aria-labelledby', description: 'Section with aria-labelledby' },
      { type: 'role', pattern: 'main|navigation|complementary|banner|contentinfo|region|search', description: 'Landmark roles' },
      { type: 'attribute', pattern: 'aria-labelledby=', description: 'Landmark label reference' },
      { type: 'attribute', pattern: 'aria-label=', description: 'Landmark label' }
    ],
    impliedComponentTypes: ['main', 'navigation', 'complementary', 'banner', 'contentinfo', 'region', 'search'],
    impliedCriteria: ['1.3.1', '2.4.1'],
    confidence: 'high'
  },

  // ============================================================
  // STRUCTURE ELEMENTS (native HTML, no axe rules, manual tests needed)
  // ============================================================
  {
    id: 'structure-list',
    description: 'Unordered/ordered lists (ul, ol, li)',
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
    prosePatterns: [
      '\\babbr\\b|\\babbreviation\\b|\\bacronym\\b',
      '\\bakronym\\b|\\bkurzform\\b'
    ],
    codePatterns: [
      { type: 'tag', pattern: 'abbr', description: 'Abbreviation element' },
      { type: 'attribute', pattern: 'title=', description: 'Expansion in title attribute' }
    ],
    impliedComponentTypes: ['abbr'],
    impliedCriteria: ['3.1.4'],
    confidence: 'low'
  },
  {
    id: 'structure-canvas',
    description: 'Canvas element (fallback content needed)',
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
    prosePatterns: [
      '\\bclickable\\s*(div|span|li|td|tr|p)\\b',
      '\\bonclick\\s*on\\s*non\\.interactive\\b'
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
    prosePatterns: [
      '\\baria\\.label\\s*overrides?\\b',
      '\\baria\\.label\\s*instead of\\s*visible\\b'
    ],
    codePatterns: [
      { type: 'attribute', pattern: 'aria-label=', description: 'aria-label present' }
    ],
    impliedComponentTypes: ['button', 'link', 'textbox', 'combobox'],
    impliedCriteria: ['2.5.3'],
    confidence: 'medium'
  },

  // ============================================================
  // ARIA COMPOSITE PATTERNS (complete patterns with full ARIA)
  // ============================================================
  {
    id: 'listbox-complete',
    description: 'Complete listbox pattern (role=listbox + options + keyboard + aria)',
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
    confidence: 'high',
    apgPattern: 'listbox'
  },
  {
    id: 'combobox-complete',
    description: 'Complete combobox pattern (input + listbox + autocomplete + aria)',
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
    confidence: 'high',
    apgPattern: 'combobox'
  },
  {
    id: 'tree-complete',
    description: 'Complete tree/treegrid pattern (hierarchy + expand/collapse + keyboard)',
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
    confidence: 'high',
    apgPattern: 'tree'
  },
  {
    id: 'tablist-complete',
    description: 'Complete tablist pattern (tabs + panels + keyboard + aria)',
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
    confidence: 'high',
    apgPattern: 'tabs'
  },
  {
    id: 'menu-complete',
    description: 'Complete menu/menubar pattern (menu + items + keyboard + submenus)',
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
    confidence: 'high',
    apgPattern: 'menu'
  },
  {
    id: 'dialog-complete',
    description: 'Complete dialog pattern (modal + focus trap + aria-labelledby + escape)',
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
    confidence: 'high',
    apgPattern: 'dialog'
  },
  {
    id: 'grid-complete',
    description: 'Complete grid pattern (grid + rows + cells + headers + keyboard nav)',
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
    confidence: 'high',
    apgPattern: 'grid'
  },
  {
    id: 'tooltip-complete',
    description: 'Complete tooltip pattern (tooltip + describedby + hover/focus + dismissible)',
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
    confidence: 'high',
    apgPattern: 'tooltip'
  },
  {
    id: 'slider-complete',
    description: 'Complete slider pattern (slider + valuemin/max/now + orientation + keyboard)',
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
    confidence: 'high',
    apgPattern: 'slider'
  },
  {
    id: 'alert-complete',
    description: 'Complete alert pattern (alert/alertdialog + live region + focus management)',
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
    confidence: 'high',
    apgPattern: 'alert'
  },
  {
    id: 'feed-complete',
    description: 'Complete feed pattern (feed + articles + infinite scroll + live region)',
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
    confidence: 'medium',
    apgPattern: 'feed'
  },

  // ============================================================
  // ACCESSIBILITY FEATURE PATTERNS
  // ============================================================
  {
    id: 'a11y-reduced-motion',
    description: 'Reduced motion preference',
    prosePatterns: [
      '\\breduced\\s*motion\\b|\\bprefers-reduced-motion\\b',
      '\\banimation\\s*off\\b|\\bdisable\\s*animation\\b'
    ],
    codePatterns: [
      { type: 'css', pattern: 'prefers-reduced-motion', description: 'Reduced motion media query' },
      { type: 'attribute', pattern: 'data-reduced-motion', description: 'Reduced motion attribute' }
    ],
    impliedComponentTypes: [],
    impliedCriteria: ['2.2.2', '2.3.3'],
    confidence: 'high'
  },
  {
    id: 'a11y-high-contrast',
    description: 'High contrast mode',
    prosePatterns: [
      '\\bhigh\\s*contrast\\b|\\bcontrast\\s*mode\\b',
      '\\bprefers-contrast\\b'
    ],
    codePatterns: [
      { type: 'css', pattern: 'prefers-contrast', description: 'High contrast media query' },
      { type: 'class', pattern: 'high-contrast', description: 'High contrast class' }
    ],
    impliedComponentTypes: [],
    impliedCriteria: ['1.4.3', '1.4.11'],
    confidence: 'high'
  },
  {
    id: 'a11y-zoom-reflow',
    description: 'Zoom and reflow support',
    prosePatterns: [
      '\\bzoom\\b|\\b200%\\b|\\breflow\\b',
      '\\bresponsive\\b|\\bmobile\\s*viewport\\b'
    ],
    codePatterns: [
      { type: 'css', pattern: 'meta\\[name="viewport"\\]', description: 'Viewport meta' },
      { type: 'attribute', pattern: 'maximum-scale=', description: 'Viewport max scale' },
      { type: 'css', pattern: '@media\\s*\\(max-width:', description: 'Responsive breakpoints' }
    ],
    impliedComponentTypes: [],
    impliedCriteria: ['1.4.4', '1.4.10', '1.4.12'],
    confidence: 'high'
  }
];

/**
 * Match context rules against prose requirements text
 */
export function matchProseRules(proseText: string): ContextRule[] {
  const lowerText = proseText.toLowerCase();
  return CONTEXT_RULES.filter(rule =>
    rule.prosePatterns.some(pattern => new RegExp(pattern, 'i').test(lowerText))
  ).sort((ruleA, ruleB) => {
    const confidenceOrder = { high: 3, medium: 2, low: 1 };
    return confidenceOrder[ruleB.confidence] - confidenceOrder[ruleA.confidence];
  });
}

/**
 * Match context rules against code artifacts
 */
export function matchCodeRules(codeArtifacts: CodeArtifact[]): ContextRule[] {
  const matches = new Set<string>();
  
  for (const artifact of codeArtifacts) {
    for (const rule of CONTEXT_RULES) {
      for (const pattern of rule.codePatterns) {
        const regex = new RegExp(pattern.pattern, 'i');
        let haystack = '';
        
        switch (pattern.type) {
          case 'tag':
            haystack = artifact.tagName || '';
            break;
          case 'attribute':
            haystack = Object.entries(artifact.attributes || {}).map(([key, value]) => `${key}="${value}"`).join(' ');
            break;
          case 'class':
            haystack = artifact.className || '';
            break;
          case 'role':
            haystack = artifact.attributes?.['role'] || '';
            break;
          case 'aria':
            haystack = Object.entries(artifact.attributes || {})
              .filter(([key]) => key.startsWith('aria-'))
              .map(([key, value]) => `${key}="${value}"`)
              .join(' ');
            break;
          case 'import':
            haystack = artifact.imports?.join(' ') || '';
            break;
          case 'css':
            haystack = artifact.cssSelectors?.join(' ') || '';
            break;
        }
        
        if (regex.test(haystack)) {
          matches.add(rule.id);
        }
      }
    }
  }
  
  return CONTEXT_RULES
    .filter(rule => matches.has(rule.id))
    .sort((ruleA, ruleB) => {
      const confidenceOrder = { high: 3, medium: 2, low: 1 };
      return confidenceOrder[ruleB.confidence] - confidenceOrder[ruleA.confidence];
    });
}

export interface CodeArtifact {
  tagName?: string;
  attributes?: Record<string, string>;
  className?: string;
  imports?: string[];
  cssSelectors?: string[];
  selector?: string;
}

/**
 * Get all implied component types from matched rules
 */
export function getImpliedComponentTypes(rules: ContextRule[]): string[] {
  const types = new Set<string>();
  for (const rule of rules) {
    for (const type of rule.impliedComponentTypes) {
      types.add(type);
    }
  }
  return Array.from(types);
}

/**
 * Get all implied WCAG criteria from matched rules
 */
export function getImpliedCriteria(rules: ContextRule[]): string[] {
  const criteria = new Set<string>();
  for (const rule of rules) {
    for (const criterion of rule.impliedCriteria) {
      criteria.add(criterion);
    }
  }
  return Array.from(criteria).sort();
}

/**
 * Get component baseline criteria for implied types
 */
export function getBaselineCriteriaForTypes(
  componentTypes: string[],
  componentBaseline: { componentBaseline: Record<string, { criteria: string[] }> }
): string[] {
  const criteria = new Set<string>();
  for (const type of componentTypes) {
    const baseline = componentBaseline.componentBaseline[type];
    if (baseline) {
      for (const criterion of baseline.criteria) {
        criteria.add(criterion);
      }
    }
  }
  return Array.from(criteria).sort();
}