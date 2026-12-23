/**
 * @bit-a11y/a11y-quality – suppression-register.ts
 * Manages suppressed axe-core rules with justification, owner, expiry
 * Based on Playwright guidance: rule suppression only as temporary measure
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import type { SuppressionEntry } from '../../src/types.js';
import { printError, printOkay, printWarning } from './accessible-output.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');
const REGISTER_DIR = join(PROJECT_ROOT, 'suppression-register');
const REGISTER_FILE = join(REGISTER_DIR, 'suppressions.json');

interface SuppressionRegisterOptions {
  add?: {
    ruleId: string;
    tool: string;
    selector: string;
    justification: string;
    responsiblePerson: string;
    expiresInDays?: number; // default: 90
  };
  list?: boolean;
  checkExpired?: boolean;
  revoke?: string; // suppression ID
  exportCsv?: string; // output path
}

function loadRegister(): SuppressionEntry[] {
  if (!existsSync(REGISTER_FILE)) return [];
  return JSON.parse(readFileSync(REGISTER_FILE, 'utf-8')) as SuppressionEntry[];
}

function saveRegister(entries: SuppressionEntry[]): void {
  mkdirSync(REGISTER_DIR, { recursive: true });
  writeFileSync(REGISTER_FILE, JSON.stringify(entries, null, 2), 'utf-8');
}

interface SuppressionEntryWithRemaining extends SuppressionEntry {
  daysRemaining: number;
}

function addSuppression(options: NonNullable<SuppressionRegisterOptions['add']>): SuppressionEntry {
  const entries = loadRegister();

  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setDate(expiresAt.getDate() + (options.expiresInDays || 90));

  const entry: SuppressionEntry = {
    id: randomUUID(),
    ruleId: options.ruleId,
    tool: options.tool,
    selector: options.selector,
    justification: options.justification,
    responsiblePerson: options.responsiblePerson,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    status: 'active'
  };

  entries.push(entry);
  saveRegister(entries);

  return entry;
}

function listSuppressions(includeExpired = false): SuppressionEntryWithRemaining[] {
  const entries = loadRegister();
  const now = new Date();

  return entries
    .filter(suppression => includeExpired || suppression.status !== 'expired' || new Date(suppression.expiresAt) > now)
    .map(suppression => ({
      ...suppression,
      status: new Date(suppression.expiresAt) <= now ? 'expired' : suppression.status,
      daysRemaining: Math.ceil((new Date(suppression.expiresAt).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    }));
}

function checkExpired(): { expired: SuppressionEntry[]; expiringSoon: SuppressionEntry[] } {
  const entries = loadRegister();
  const now = new Date();
  const soon = new Date(now);
  soon.setDate(soon.getDate() + 14); // 2 weeks warning

  return {
    expired: entries.filter(suppression => suppression.status === 'active' && new Date(suppression.expiresAt) <= now),
    expiringSoon: entries.filter(suppression => suppression.status === 'active' && new Date(suppression.expiresAt) <= soon && new Date(suppression.expiresAt) > now)
  };
}

function revokeSuppression(id: string): boolean {
  const entries = loadRegister();
  const index = entries.findIndex(suppression => suppression.id === id);

  if (index === -1) return false;

  const entry = entries[index];
  if (!entry) return false;
  entry.status = 'revoked';
  saveRegister(entries);
  return true;
}

function exportToCsv(outputPath: string): string {
  const entries = listSuppressions(true);
  const header = 'ID,Rule ID,Tool,Selector,Justification,Responsible Person,Created At,Expires At,Status,Days Remaining\n';
  const rows = entries.map(suppression =>
    `"${suppression.id}","${suppression.ruleId}","${suppression.tool}","${suppression.selector}","${suppression.justification.replace(/"/g, '""')}","${suppression.responsiblePerson}","${suppression.createdAt}","${suppression.expiresAt}","${suppression.status}",${suppression.daysRemaining ?? ''}`
  );

  const csv = header + rows.join('\n');

  writeFileSync(outputPath, csv, 'utf-8');
  return outputPath;
}

// ============================================
// CLI
// ============================================

function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage:
  tsx scripts/cli/suppression-register.ts <command> [options]

Commands:
  add --rule-id <id> --tool <tool> --selector <sel> --justification <text> --owner <person> [--expires <days>]
  list [--include-expired]
  check-expired
  revoke --id <id>
  export-csv <path>

Options:
  --rule-id, -r     axe-core rule ID (e.g., color-contrast)
  --tool, -t        Tool name (e.g., axe-core)
  --selector, -s    CSS selector for suppressed elements
  --justification, -j  Justification for suppression (required)
  --owner, -o       Responsible person (email or name, required)
  --expires, -e     Days until expiry (default: 90)
  --include-expired Show expired suppressions in list
  --id, -i          Suppression ID to revoke
  --help, -h        Show this help
`);
    return;
  }

  const command = args[0];
  const options: Record<string, string | boolean | undefined> = {};

  for (let argIndex = 1; argIndex < args.length; argIndex++) {
    const arg = args[argIndex] ?? '';
    if (arg.startsWith('--')) {
      const key = arg.slice(2).replace(/-/g, '');
      const next = args[argIndex + 1];
      if (next && !next.startsWith('--')) {
        options[key.replace(/([A-Z])/g, '_$1').toLowerCase()] = next;
        argIndex++;
      } else {
        options[key.replace(/([A-Z])/g, '_$1').toLowerCase()] = true;
      }
    }
  }

  switch (command) {
    case 'add': {
      if (!options['ruleid'] || !options['tool'] || !options['selector'] || !options['justification'] || !options['owner']) {
        printError('Missing required options for add: --rule-id, --tool, --selector, --justification, --owner');
        process.exit(1);
      }
      const expiresRaw = options['expires'];
      let expiresInDays = 90;
      if (expiresRaw !== undefined) {
        const parsed = typeof expiresRaw === 'string' ? Number(expiresRaw) : NaN;
        if (!Number.isInteger(parsed) || parsed <= 0) {
          printError('--expires must be a positive number of days');
          process.exit(1);
        }
        expiresInDays = parsed;
      }
      const entry = addSuppression({
        ruleId: String(options['ruleid']),
        tool: String(options['tool']),
        selector: String(options['selector']),
        justification: String(options['justification']),
        responsiblePerson: String(options['owner']),
        expiresInDays
      });
      printOkay('Suppression added:');
      console.log(`   ID: ${entry.id}`);
      console.log(`   Rule: ${entry.ruleId} (${entry.tool})`);
      console.log(`   Selector: ${entry.selector}`);
      console.log(`   Expires: ${entry.expiresAt} (${Math.ceil((new Date(entry.expiresAt).getTime() - Date.now()) / (1000*60*60*24))} days)`);
      break;
    }

    case 'list': {
      const entries = listSuppressions(Boolean(options['includeexpired']));
      if (entries.length === 0) {
        printOkay('No active suppressions');
        return;
      }
      console.log(`\nActive Suppressions (${entries.length}):\n`);
      for (const suppression of entries) {
        const statusLabel = suppression.status === 'expired' ? 'Expired' : suppression.daysRemaining && suppression.daysRemaining <= 14 ? 'Expiring soon' : 'Active';
        console.log(`${statusLabel}: ${suppression.id.slice(0, 8)}... | ${suppression.ruleId} (${suppression.tool})`);
        console.log(`   Selector: ${suppression.selector}`);
        console.log(`   Responsible: ${suppression.responsiblePerson}`);
        console.log(`   Expires: ${suppression.expiresAt} (${suppression.daysRemaining ?? '?'} days)`);
        console.log(`   Justification: ${suppression.justification}`);
        console.log();
      }
      break;
    }

    case 'check-expired': {
      const { expired, expiringSoon } = checkExpired();
      if (expired.length > 0) {
        printError(`${expired.length} expired suppression(s):`);
        for (const suppression of expired) {
          console.log(`   - ${suppression.id.slice(0, 8)}... ${suppression.ruleId} (${suppression.tool}) - expired ${suppression.expiresAt}`);
        }
      }
      if (expiringSoon.length > 0) {
        printWarning(`${expiringSoon.length} expiring within 14 days:`);
        for (const suppression of expiringSoon) {
          console.log(`   - ${suppression.id.slice(0, 8)}... ${suppression.ruleId} (${suppression.tool}) - expires ${suppression.expiresAt}`);
        }
      }
      if (expired.length === 0 && expiringSoon.length === 0) {
        printOkay('No expired or soon-to-expire suppressions');
      }
      break;
    }

    case 'revoke': {
      if (!options['id']) {
        printError('--id required for revoke');
        process.exit(1);
      }
      const ok = revokeSuppression(String(options['id']));
      if (ok) {
        printOkay(`Suppression ${String(options['id'])} revoked`);
      } else {
        printError(`Suppression ${String(options['id'])} not found`);
        process.exit(1);
      }
      break;
    }

    case 'export-csv': {
      const path = args[1] || join(PROJECT_ROOT, 'suppression-register', `suppressions-${new Date().toISOString().split('T')[0]}.csv`);
      exportToCsv(path);
      printOkay(`Exported to ${path}`);
      break;
    }

    default:
      printError(`Unknown command: ${command}`);
      process.exit(1);
  }
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main();
  } catch (error) {
    console.error(error);
  }
}