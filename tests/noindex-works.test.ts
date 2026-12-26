import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readNoindexWorkPaths } from '../src/lib/noindex-works.ts';

test('readNoindexWorkPaths: 公開中の noindex の作品と作品一覧を返す（slug があれば優先）', () => {
  const dir = mkdtempSync(join(tmpdir(), 'works-'));
  try {
    writeFileSync(join(dir, 'a.md'), '---\ntitle: A\nyear: 2025\nnoindex: true\n---\n');
    writeFileSync(join(dir, 'b.md'), '---\nslug: x\ntitle: B\nyear: 2025\nnoindex: true\n---\n');
    writeFileSync(join(dir, 'c.md'), '---\ntitle: C\nyear: 2025\n---\nnoindex: true\n');
    assert.deepEqual([...readNoindexWorkPaths(dir)].sort(), ['/works', '/works/a', '/works/x']);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test('readNoindexWorkPaths: noindex の作品が下書きだけなら、作品一覧も除外しない', () => {
  const dir = mkdtempSync(join(tmpdir(), 'works-'));
  try {
    writeFileSync(join(dir, 'a.md'), '---\ntitle: A\nyear: 2025\nnoindex: true\ndraft: true\n---\n');
    writeFileSync(join(dir, 'b.md'), '---\ntitle: B\nyear: 2025\n---\n');
    assert.equal(readNoindexWorkPaths(dir).size, 0);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
