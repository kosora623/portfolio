import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWorkInfo, splitWorkInfo } from '../src/lib/work-info.ts';

test('本文の最後の「項目名: 値」の箇条書きを分ける', () => {
  assert.deepEqual(splitWorkInfo('　本文\r\n\r\n- 言語: Rust\r\n- ソースコード：[GitHub](https://github.com/a/b)\r\n'), {
    body: '　本文\n',
    list: '- 言語: Rust\n- ソースコード：[GitHub](https://github.com/a/b)',
  });
});

test('形の違う箇条書きや、途中の箇条書きは本文に残す', () => {
  for (const md of [
    '本文',
    '',
    '本文\n\n- 言語: Rust\n- ふつうの項目',
    '本文\n\n- https://example.com',
    '本文\n\n- [記事: 前編](https://example.com)',
    '- 言語: Rust\n\n本文',
  ]) {
    assert.deepEqual(splitWorkInfo(md), { body: md, list: '' });
  }
});

test('描画した箇条書きを項目名と値に分ける', () => {
  assert.deepEqual(parseWorkInfo('<ul>\n<li>言語: C++</li>\n<li>ソースコード: <a href="https://github.com/a">GitHub</a></li>\n</ul>'), [
    { label: '言語', html: 'C++' },
    { label: 'ソースコード', html: '<a href="https://github.com/a">GitHub</a>' },
  ]);
});
