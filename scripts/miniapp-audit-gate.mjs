#!/usr/bin/env node
import { execSync } from 'node:child_process';
import path from 'node:path';

const ALLOWED_SOURCE_IDS = new Set([1099838]);
const ALLOWED_PACKAGES = new Set(['@sentry/browser', 'zmp-sdk']);
const ALLOWED_SEVERITIES = new Set(['moderate']);

function runAudit() {
  const npmCliPath = path.join(path.dirname(process.execPath), '../lib/node_modules/npm/bin/npm-cli.js');
  const cmd = `"${process.execPath}" "${npmCliPath}" audit --workspace=apps/mini-app --omit=dev --json`;
  const raw = execSync(cmd, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  return JSON.parse(raw);
}

function extractSourceIds(via) {
  const ids = [];
  for (const item of via ?? []) {
    if (item && typeof item === 'object' && typeof item.source === 'number') {
      ids.push(item.source);
    }
  }
  return ids;
}

let report;
try {
  report = runAudit();
} catch (err) {
  if (err && typeof err === 'object' && 'stdout' in err && typeof err.stdout === 'string') {
    report = JSON.parse(err.stdout);
  } else {
    throw err;
  }
}

const vulnerabilities = Object.entries(report.vulnerabilities ?? {});
const disallowed = [];

for (const [name, vuln] of vulnerabilities) {
  const severity = vuln?.severity ?? 'unknown';
  const sourceIds = extractSourceIds(vuln?.via);
  const isAllowedPackage = ALLOWED_PACKAGES.has(name);
  const isAllowedSeverity = ALLOWED_SEVERITIES.has(severity);
  const hasOnlyAllowedSources =
    sourceIds.length === 0 || sourceIds.every((sourceId) => ALLOWED_SOURCE_IDS.has(sourceId));

  if (!isAllowedPackage || !isAllowedSeverity || !hasOnlyAllowedSources) {
    disallowed.push({ name, severity, sourceIds });
  }
}

if (disallowed.length > 0) {
  console.error('Mini-app audit gate failed. Unexpected vulnerabilities found:');
  for (const item of disallowed) {
    console.error(`- ${item.name} (${item.severity}) sources=[${item.sourceIds.join(',')}]`);
  }
  process.exit(1);
}

console.log(
  `Mini-app audit gate passed: only allowlisted advisory source(s) remain (${[
    ...ALLOWED_SOURCE_IDS
  ].join(',')}).`
);
