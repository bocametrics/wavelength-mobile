import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const runtime = readFileSync(new URL('../index.html', import.meta.url));
const mirror = readFileSync(new URL('./fixtures/friday_app_2026-07-12.html', import.meta.url));
assert.ok(runtime.length > 0);
assert.equal(Buffer.compare(mirror, runtime), 0, 'tracked HTML mirror must match the deployed source byte-for-byte');
