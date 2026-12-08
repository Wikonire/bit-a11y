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
  ).sort((a, b) => {
    const confidenceOrder = { high: 3, medium: 2, low: 1 };
    return confidenceOrder[b.confidence] - confidenceOrder[a.confidence];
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
            haystack = Object.entries(artifact.attributes || {}).map(([k, v]) => `${k}="${v}"`).join(' ');
            break;
          case 'class':
            haystack = artifact.className || '';
            break;
          case 'role':
            haystack = artifact.attributes?.['role'] || '';
            break;
          case 'aria':
            haystack = Object.entries(artifact.attributes || {})
              .filter(([k]) => k.startsWith('aria-'))
              .map(([k, v]) => `${k}="${v}"`)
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
    .sort((a, b) => {
      const confidenceOrder = { high: 3, medium: 2, low: 1 };
      return confidenceOrder[b.confidence] - confidenceOrder[a.confidence];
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
      for (const c of baseline.criteria) {
        criteria.add(c);
      }
    }
  }
  return Array.from(criteria).sort();
}