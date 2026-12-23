/**
 * Structured write-access logging for MCP tools.
 * Logs go to stderr so the MCP stdio JSON-RPC stream on stdout stays clean.
 */

export interface WriteAccessDetails {
  [key: string]: unknown;
}

export function logWriteAccess(tool: string, targetPath: string, details: WriteAccessDetails = {}): void {
  const entry = {
    timestamp: new Date().toISOString(),
    event: 'write_access',
    tool,
    target: targetPath,
    ...details,
  };
  console.error(JSON.stringify(entry));
}
