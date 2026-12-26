import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withThumbnail } from '../src/lib/work-thumbnail.ts';

const url = '/works-images/a/b.png';
const work = { title: '作品 [A]', thumbnailUrl: url };

test('本文の先頭にサムネイルを足す', () => {
  assert.equal(withThumbnail('\n　本文\n\n次', work), `![作品 \\[A\\]](${url})\n\n\n　本文\n\n次`);
});

test('同じ画像が本文に単独であれば、先頭に移して代替テキストを引き継ぐ', () => {
  assert.equal(withThumbnail(`本文\r\n\r\n![画面](${url})\r\n\r\n次`, work), `![画面](${url})\n\n本文\n\n次`);
  assert.equal(withThumbnail(`![画面](${url})\n\n本文`, work), `![画面](${url})\n\n本文`);
});

test('キャプション付きや横並びの画像は、本文のままにする', () => {
  for (const body of [`本文\n\n![画面](${url})\n説明`, `![画面](${url})\n![](/works-images/a/c.png)`]) {
    assert.equal(withThumbnail(body, work), body);
  }
});

test('サムネイルがない・「準備中」の作品には足さない', () => {
  assert.equal(withThumbnail('本文', { title: 'A' }), '本文');
  assert.equal(withThumbnail('本文', { title: 'A', thumbnailUrl: '/works-images/preparation.jpg' }), '本文');
});
