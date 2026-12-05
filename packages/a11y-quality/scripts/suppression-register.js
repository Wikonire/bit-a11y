"use strict";
/**
 * @bit-a11y/a11y-quality – suppression-register.ts
 * Manages suppressed axe-core rules with justification, owner, expiry
 * Based on Playwright guidance: rule suppression only as temporary measure
 */
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = require("fs");
const path_1 = require("path");
const url_1 = require("url");
const types_js_1 = require("../src/types.js");
const __dirname = dirname((0, url_1.fileURLToPath)(import.meta.url));
const PROJECT_ROOT = (0, path_1.join)(__dirname, '..', '..', '..');
const REGISTER_DIR = (0, path_1.join)(PROJECT_ROOT, 'suppression-register');
const REGISTER_FILE = (0, path_1.join)(REGISTER_DIR, 'suppressions.json');
function loadRegister() {
    if (!(0, fs_1.existsSync)(REGISTER_FILE))
        return [];
    return JSON.parse((0, fs_1.readFileSync)(REGISTER_FILE, 'utf-8'));
}
function saveRegister(entries) {
    (0, fs_1.mkdirSync)(REGISTER_DIR, { recursive: true });
    (0, fs_1.writeFileSync)(REGISTER_FILE, JSON.stringify(entries, null, 2), 'utf-8');
}
function addSuppression(options) {
    const entries = loadRegister();
    const now = new Date();
    const expiresAt = new Date(now);
    expiresAt.setDate(expiresAt.getDate() + (options?.expiresInDays || 90));
    const entry = {
        id: (0, types_js_1.randomUUID)(),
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
function listSuppressions(includeExpired = false) {
    const entries = loadRegister();
    const now = new Date();
    return entries
        .filter(e => includeExpired || e.status !== 'expired' || new Date(e.expiresAt) > now)
        .map(e => ({
        ...e,
        status: new Date(e.expiresAt) <= now ? 'expired' : e.status,
        daysRemaining: Math.ceil((new Date(e.expiresAt).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    }));
}
function checkExpired() {
    const entries = loadRegister();
    const now = new Date();
    const soon = new Date(now);
    soon.setDate(soon.getDate() + 14); // 2 weeks warning
    return {
        expired: entries.filter(e => e.status === 'active' && new Date(e.expiresAt) <= now),
        expiringSoon: entries.filter(e => e.status === 'active' && new Date(e.expiresAt) <= soon && new Date(e.expiresAt) > now)
    };
}
function revokeSuppression(id) {
    const entries = loadRegister();
    const index = entries.findIndex(e => e.id === id);
    if (index === -1)
        return false;
    entries[index].status = 'revoked';
    saveRegister(entries);
    return true;
}
function exportToCsv(outputPath) {
    const entries = listSuppressions(true);
    const header = 'ID,Rule ID,Tool,Selector,Justification,Responsible Person,Created At,Expires At,Status,Days Remaining\n';
    const rows = entries.map(e => `"${e.id}","${e.ruleId}","${e.tool}","${e.selector}","${e.justification.replace(/"/g, '""')}","${e.responsiblePerson}","${e.createdAt}","${e.expiresAt}","${e.status}",${e.daysRemaining ?? ''}`).join('\n');
    const csv = header + rows.join('\n');
    (0, fs_1.writeFileSync)(outputPath, csv, 'utf-8');
    return outputPath;
}
// ============================================
// CLI
// ============================================
async function main() {
    const args = process.argv.slice(2);
    if (args.includes('--help') || args.includes('-h')) {
        console.log(`
Usage:
  tsx scripts/suppression-register.ts <command> [options]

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
  --justification, -j  Why this rule is suppressed (required)
  --owner, -o       Responsible person (email or name, required)
  --expires, -e     Days until expiry (default: 90)
  --include-expired Show expired suppressions in list
  --id, -i          Suppression ID to revoke
  --help, -h        Show this help
`);
        return;
    }
    const command = args[0];
    const options = {};
    for (let i = 1; i < args.length; i++) {
        const arg = args[i];
        if (arg.startsWith('--')) {
            const key = arg.slice(2).replace(/-/g, '');
            const next = args[i + 1];
            if (next && !next.startsWith('--')) {
                options[key.replace(/([A-Z])/g, '_$1').toLowerCase()] = next;
                i++;
            }
            else {
                options[key.replace(/([A-Z])/g, '_$1').toLowerCase()] = true;
            }
        }
    }
    switch (command) {
        case 'add': {
            if (!options.ruleid || !options.tool || !options.selector || !options.justification || !options.owner) {
                console.error('❌ Missing required options for add: --rule-id, --tool, --selector, --justification, --owner');
                process.exit(1);
            }
            const entry = addSuppression({
                ruleId: options.ruleid,
                tool: options.tool,
                selector: options.selector,
                justification: options.justification,
                responsiblePerson: options.owner,
                expiresInDays: options.expires ? parseInt(options.expires, 10) : 90
            });
            console.log('✅ Suppression added:');
            console.log(`   ID: ${entry.id}`);
            console.log(`   Rule: ${entry.ruleId} (${entry.tool})`);
            console.log(`   Selector: ${entry.selector}`);
            console.log(`   Expires: ${entry.expiresAt} (${Math.ceil((new Date(entry.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))} days)`);
            break;
        }
        case 'list': {
            const entries = listSuppressions(options.includeexpired);
            if (entries.length === 0) {
                console.log('No active suppressions');
                return;
            }
            console.log(`\n📋 Active Suppressions (${entries.length}):\n`);
            for (const e of entries) {
                const statusIcon = e.status === 'expired' ? '❌' : e.daysRemaining && e.daysRemaining <= 14 ? '⚠️' : '✅';
                console.log(`${statusIcon} ${e.id.slice(0, 8)}... | ${e.ruleId} (${e.tool})`);
                console.log(`   Selector: ${e.selector}`);
                console.log(`   Owner: ${e.responsiblePerson}`);
                console.log(`   Expires: ${e.expiresAt} (${e.daysRemaining ?? '?'} days)`);
                console.log(`   Justification: ${e.justification}`);
                console.log();
            }
            break;
        }
        case 'check-expired': {
            const { expired, expiringSoon } = checkExpired();
            if (expired.length > 0) {
                console.log(`❌ ${expired.length} EXPIRED suppression(s):`);
                for (const e of expired) {
                    console.log(`   - ${e.id.slice(0, 8)}... ${e.ruleId} (${e.tool}) - expired ${e.expiresAt}`);
                }
            }
            if (expiringSoon.length > 0) {
                console.log(`⚠️  ${expiringSoon.length} expiring within 14 days:`);
                for (const e of expiringSoon) {
                    console.log(`   - ${e.id.slice(0, 8)}... ${e.ruleId} (${e.tool}) - expires ${e.expiresAt}`);
                }
            }
            if (expired.length === 0 && expiringSoon.length === 0) {
                console.log('✅ No expired or soon-to-expire suppressions');
            }
            break;
        }
        case 'revoke': {
            if (!options.id) {
                console.error('❌ --id required for revoke');
                process.exit(1);
            }
            const ok = revokeSuppression(options.id);
            if (ok) {
                console.log(`✅ Suppression ${options.id} revoked`);
            }
            else {
                console.error(`❌ Suppression ${options.id} not found`);
                process.exit(1);
            }
            break;
        }
        case 'export-csv': {
            const path = args[1] || (0, path_1.join)(PROJECT_ROOT, 'suppression-register', `suppressions-${new Date().toISOString().split('T')[0]}.csv`);
            exportToCsv(path);
            console.log(`✅ Exported to ${path}`);
            break;
        }
        default:
            console.error(`Unknown command: ${command}`);
            process.exit(1);
    }
}
main().catch(console.error);
//# sourceMappingURL=suppression-register.js.map