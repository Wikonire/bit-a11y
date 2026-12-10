/**
 * Text Processing Utilities
 * Common string extraction and transformation helpers
 */

/**
 * Extract comma-separated values from a labeled line in text content
 * @param label - The label to search for (e.g., "**AT Mechanisms**")
 * @param content - The text content to search in
 * @returns Array of trimmed values, or empty array if not found
 */
export function extractCommaSeparated(label: string, content: string): string[] {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`${escapedLabel}\\s*:\\s*([^\\n]+)`);
  const match = content.match(regex);
  if (!match?.[1]) return [];
  return match[1].split(',').map((value) => value.trim());
}