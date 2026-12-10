/**
 * MCP Utility Functions
 * Type-safe helpers for handling CallToolResult from MCP SDK
 */

import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

/**
 * Extract text content from CallToolResult
 * Throws if result is an error or content is not text type
 */
export function getTextContent(result: CallToolResult): string {
  if (result.isError) {
    const errorText = result.content
      .filter((c): c is { type: 'text'; text: string } => c.type === 'text')
      .map((c) => c.text)
      .join('\n');
    throw new Error(`MCP tool error: ${errorText || 'Unknown error'}`);
  }

  const textContent = result.content.find((c): c is { type: 'text'; text: string } => c.type === 'text');
  if (!textContent) {
    throw new Error('MCP tool returned no text content');
  }
  return textContent.text;
}

/**
 * Parse JSON from CallToolResult text content
 * Throws if result is an error or content is not valid JSON
 */
export function parseJsonResult<T>(result: CallToolResult): T {
  const text = getTextContent(result);
  try {
    return JSON.parse(text) as T;
  } catch (e) {
    throw new Error(`Failed to parse MCP tool result as JSON: ${e instanceof Error ? e.message : String(e)}`);
  }
}

/**
 * Get text content or empty string (no throw)
 * Useful for optional content
 */
export function getTextContentOrEmpty(result: CallToolResult): string {
  if (result.isError) return '';
  const textContent = result.content.find((c): c is { type: 'text'; text: string } => c.type === 'text');
  return textContent?.text ?? '';
}

/**
 * Type guard for text content
 */
export function isTextContent(content: CallToolResult['content'][0]): content is { type: 'text'; text: string } {
  return content.type === 'text';
}