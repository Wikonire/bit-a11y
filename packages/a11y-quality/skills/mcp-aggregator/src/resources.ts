/**
 * Resource Lookup Helpers
 * Separate module to avoid circular dependencies and server initialization
 */

export type ResourceDef = {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
  loader?: (uri: string) => Promise<string | object>;
  content?: string | object;
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Match a concrete URI against a registered resource URI.
 * Placeholders like {reportId} match one path segment (no slash).
 */
export function matchesResourceUri(templateUri: string, uri: string): boolean {
  if (!templateUri.includes('{')) {
    return templateUri === uri;
  }

  const pattern = templateUri
    .split(/(\{[^}]+\})/)
    .map(part => (/^\{[^}]+\}$/.test(part) ? '[^/]+' : escapeRegExp(part)))
    .join('');

  return new RegExp(`^${pattern}$`).test(uri);
}

export function findResource(
  resources: ResourceDef[],
  uri: string
): ResourceDef | undefined {
  return resources.find(resource => matchesResourceUri(resource.uri, uri));
}
