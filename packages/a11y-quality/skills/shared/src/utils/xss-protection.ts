/**
 * XSS Protection Utilities
 * OWASP JavaScript String Context Escaping
 * Prevents code injection in generated test files from user-controlled input
 */

// Characters that need escaping in JavaScript string literals
const JS_ESCAPE_MAP: Record<string, string> = {
  '\\': '\\\\',   // Backslash first
  "'": "\\'",     // Single quote
  '"': '\\"',     // Double quote
  '\n': '\\n',    // Newline
  '\r': '\\r',    // Carriage return
  '\t': '\\t',    // Tab
  '\b': '\\b',    // Backspace
  '\f': '\\f',    // Form feed
  '\v': '\\v',    // Vertical tab
  '\0': '\\0',    // Null byte
  '<': '\\u003C', // Less than (prevents HTML context confusion)
  '>': '\\u003E', // Greater than
  '&': '\\u0026', // Ampersand
  '=': '\\u003D', // Equals
  '`': '\\u0060', // Backtick (template literal)
  '$': '\\u0024', // Dollar (template literal interpolation)
  '{': '\\u007B', // Open brace (template literal)
  '}': '\\u007D', // Close brace
};

/**
 * Escapes a string for safe use in JavaScript string literals
 * OWASP: "Encode all characters that are not alphanumeric"
 * @param input - User-controlled string to escape
 * @returns Escaped string safe for JS string literal context
 */
export function escapeForJSString(input: string): string {
  if (typeof input !== 'string') {
    return String(input);
  }
  return input.replace(/[\\'"\n\r\t\b\f\v\0<>&=`${}]/g, (char) => JS_ESCAPE_MAP[char] || char);
}

/**
 * Escapes a string for use as a CSS selector inside a JavaScript string literal.
 * Does not validate CSS selector syntax or safety. Use validateSelector() for
 * pattern checks and escapeForJSString() semantics for escaping. It makes no
 * promise that the selector matches anything, only that it cannot break out of
 * the surrounding JavaScript string literal.
 * @param input - Selector string to escape
 * @returns Escaped selector safe as a JavaScript string literal for page.locator()
 */
export function escapeForSelector(input: string): string {
  if (typeof input !== 'string') {
    return String(input);
  }
  return escapeForJSString(input);
}

/**
 * Escapes a string for use as a URL inside a JavaScript string literal.
 * Does not validate the URL scheme. Use validateURL() or isSafeHref() for
 * scheme checks and escapeForJSString() semantics for escaping.
 * @param input - URL string to escape
 * @returns Escaped URL safe as a JavaScript string literal
 */
export function escapeForURL(input: string): string {
  if (typeof input !== 'string') {
    return String(input);
  }
  return escapeForJSString(input);
}

/**
 * Escapes a string for safe use as a test name/description
 * Removes control characters, limits length
 * @param input - Test name string
 * @returns Safe test name
 */
export function escapeForTestName(input: string): string {
  if (typeof input !== 'string') {
    return String(input);
  }
  // Remove control characters, keep printable
  let cleaned = '';
  for (const char of input) {
    const code = char.codePointAt(0) ?? 0;
    if (code >= 0x20 && code !== 0x7f) {
      cleaned += char;
    }
  }
  // Escape for JS string
  return escapeForJSString(cleaned);
}

/**
 * Escapes a string for safe use in test.step() description
 * @param input - Step description
 * @returns Safe step description
 */
export function escapeForStepName(input: string): string {
  return escapeForTestName(input);
}

/**
 * Validates that a string contains only safe characters for identifiers
 * @param input - String to validate
 * @param maxLength - Maximum allowed length
 * @returns Sanitized identifier or throws
 */
export function validateIdentifier(input: string, maxLength: number = 100): string {
  if (typeof input !== 'string') {
    throw new Error('Identifier must be a string');
  }
  // Only alphanumeric, underscore, hyphen
  const sanitized = input.replace(/[^a-zA-Z0-9_-]/g, '');
  if (sanitized.length === 0) {
    throw new Error('Identifier cannot be empty after sanitization');
  }
  if (sanitized.length > maxLength) {
    return sanitized.slice(0, maxLength);
  }
  return sanitized;
}

/**
 * Validates and sanitizes a URL
 * @param input - URL string
 * @returns Validated URL or throws
 */
export function validateURL(input: string): string {
  if (typeof input !== 'string') {
    throw new Error('URL must be a string');
  }
  try {
    const url = new URL(input);
    // Only allow http/https
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error('Only http/https URLs allowed');
    }
    return url.toString();
  } catch {
    throw new Error('Invalid URL format');
  }
}

function stringifyForEscaping(input: unknown): string {
  if (input === null || input === undefined) {
    return '';
  }
  if (typeof input === 'string') {
    return input;
  }
  if (typeof input === 'number' || typeof input === 'boolean' || typeof input === 'bigint') {
    return String(input);
  }
  if (typeof input === 'symbol' || typeof input === 'function') {
    return input.toString();
  }
  return JSON.stringify(input) ?? '';
}

/**
 * Escapes a value for safe use in HTML text and attribute contexts
 * @param input - Value to escape (non-strings are stringified)
 * @returns Escaped HTML string
 */
export function escapeHtml(input: unknown): string {
  return stringifyForEscaping(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escapes a value for safe use in XML text and attribute contexts.
 * Removes characters that are not allowed in XML 1.0 (control characters,
 * lone surrogates, U+FFFE and U+FFFF).
 * @param input - Value to escape (non-strings are stringified)
 * @returns Escaped XML string
 */
export function escapeXml(input: unknown): string {
  let sanitized = '';
  for (const char of stringifyForEscaping(input)) {
    const code = char.codePointAt(0) ?? 0;
    const validXmlChar =
      code === 0x9 ||
      code === 0xa ||
      code === 0xd ||
      (code >= 0x20 && code <= 0xd7ff) ||
      (code >= 0xe000 && code <= 0xfffd) ||
      (code >= 0x10000 && code <= 0x10ffff);
    if (validXmlChar) {
      sanitized += char;
    }
  }
  return sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Checks whether a URL is safe to use in an href attribute
 * Rejects script-capable schemes, ignoring whitespace and control characters
 * @param input - URL string to check
 * @returns True if the URL scheme is safe for links
 */
export function isSafeHref(input: string): boolean {
  if (typeof input !== 'string') {
    return false;
  }
  let normalized = '';
  for (const char of input.trim().toLowerCase()) {
    if (char.charCodeAt(0) > 0x20) {
      normalized += char;
    }
  }
  return !(
    normalized.startsWith('javascript:') ||
    normalized.startsWith('data:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('blob:') ||
    normalized.startsWith('file:')
  );
}

/**
 * Validates a CSS selector for basic safety
 * @param input - Selector string
 * @returns Validated selector or throws
 */
export function validateSelector(input: string): string {
  if (typeof input !== 'string') {
    throw new Error('Selector must be a string');
  }
  // Basic selector validation - reject obviously dangerous patterns
  const dangerous = [
    /javascript:/i,
    /data:/i,
    /vbscript:/i,
    /expression\s*\(/i,
    /<script/i,
    /on\w+\s*=/i,  // event handlers
  ];
  
  for (const pattern of dangerous) {
    if (pattern.test(input)) {
      throw new Error(`Selector contains potentially dangerous pattern: ${pattern.source}`);
    }
  }
  
  // Limit length
  if (input.length > 500) {
    throw new Error('Selector too long (max 500 chars)');
  }
  
  return input;
}