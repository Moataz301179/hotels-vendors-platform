#!/usr/bin/env node
/**
 * Tiny append-only handoff between OpenCode and Codex Desktop.
 * Both agents run on the same machine and share this repo and .env.local.
 * Never put secrets in the queue — the script refuses obvious key patterns.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const QUEUE = resolve(ROOT, 'docs/agent-bridge-queue.jsonl');
const [command, ...args] = process.argv.slice(2);

const SECRET_PATTERN = /(sk-[A-Za-z0-9_-]{12,}|gsk_[A-Za-z0-9]{12,}|xai-[A-Za-z0-9]{12,}|DATABASE_URL\s*=|API_KEY\s*=|Bearer\s+[A-Za-z0-9._-]{12,})/i;

function readAll() {
  if (!existsSync(QUEUE)) return [];
  return readFileSync(QUEUE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function writeEntry(entry) {
  appendFileSync(QUEUE, `${JSON.stringify(entry)}\n`, 'utf8');
}

function post(from, type, text, refs) {
  if (!['codex', 'opencode'].includes(from)) {
    throw new Error(`Invalid from: ${from}`);
  }
  if (!['idea', 'task', 'result', 'question', 'decision'].includes(type)) {
    throw new Error(`Invalid type: ${type}`);
  }
  if (!text) throw new Error('Missing text');
  if (SECRET_PATTERN.test(text)) {
    throw new Error('Refused: text looks like it contains a secret');
  }
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const entry = {
    id: `b-${stamp}-${Math.random().toString(36).slice(2, 6)}`,
    ts: new Date().toISOString(),
    from,
    type,
    text,
    refs: refs.filter(Boolean),
    status: 'open',
  };
  writeEntry(entry);
  console.log(JSON.stringify(entry, null, 2));
}

function read(sinceId) {
  const entries = readAll();
  if (!sinceId) {
    console.log(JSON.stringify(entries, null, 2));
    return;
  }
  const index = entries.findIndex((entry) => entry.id === sinceId);
  console.log(JSON.stringify(index < 0 ? entries : entries.slice(index + 1), null, 2));
}

async function ack(id) {
  const entries = readAll();
  const entry = entries.find((item) => item.id === id);
  if (!entry) throw new Error(`Unknown id: ${id}`);
  entry.status = 'done';
  const { writeFileSync } = await import('node:fs');
  writeFileSync(QUEUE, `${entries.map((item) => JSON.stringify(item)).join('\n')}\n`, 'utf8');
  console.log(JSON.stringify(entry, null, 2));
}

if (command === 'post') {
  post(args[0], args[1], args[2], (args[3] ?? '').split(','));
} else if (command === 'read') {
  read(args[0]);
} else if (command === 'ack') {
  await ack(args[0]);
} else {
  console.error('Usage: agent-bridge.mjs post <from> <type> <text> [refs,csv] | read [sinceId] | ack <id>');
  process.exit(1);
}
