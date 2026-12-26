import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readNoindexWorkPaths } from '../src/lib/noindex-works.ts';

test('readNoindexWorkPaths: noindex: true の作品だけを URL にする（slug があれば優先）', () => {
  const dir = mkdtempSync(join(tmpdir(), 'works-'));
  try {
    writeFileSync(join(dir, 'a.md'), '---\ntitle: A\nyear: 2025\nnoindex: true\n---\n');
    writeFileSync(join(dir, 'b.md'), '---\nslug: x\ntitle: B\nyear: 2025\nnoindex: true\n---\n');
    writeFileSync(join(dir, 'c.md'), '---\ntitle: C\nyear: 2025\n---\nnoindex: true\n');
    assert.deepEqual([...readNoindexWorkPaths(dir)].sort(), ['/works/a', '/works/x']);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
