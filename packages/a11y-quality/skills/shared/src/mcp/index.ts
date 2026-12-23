/**
 * Shared MCP server helpers
 */

export interface McpToolErrorResult {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError: true;
}

export interface McpServerInfo {
  name: string;
  version: string;
}

export interface McpServerOptions {
  capabilities: { tools: Record<string, never> };
}

export function createMcpServer<TServer>(
  ServerCtor: new (info: McpServerInfo, options: McpServerOptions) => TServer,
  name: string,
  version = '0.1.0'
): TServer {
  return new ServerCtor({ name, version }, { capabilities: { tools: {} } });
}

export function createToolErrorResult(error: unknown): McpToolErrorResult {
  const message = error instanceof Error ? error.message : 'Unknown error';
  return {
    content: [{ type: 'text', text: `Error: ${message}` }],
    isError: true,
  };
}

export async function startMcpServer<TTransport>(
  server: { connect(transport: TTransport): Promise<void> },
  createTransport: () => TTransport,
  label: string
): Promise<void> {
  await server.connect(createTransport());
  console.error(label);
}

export function runMcpServer<TTransport>(
  server: { connect(transport: TTransport): Promise<void> },
  createTransport: () => TTransport,
  label: string
): void {
  startMcpServer(server, createTransport, label).catch((error) => {
    console.error('Server error:', error);
    process.exit(1);
  });
}
