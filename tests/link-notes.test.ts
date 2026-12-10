import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isLinkNotePath, noteSegments, parseLinkNotes } from '../src/lib/link-notes.ts';

const posts = ['blog-launch', 'windows-dev-environment'];
const env = (value: object | string) => ({ LINK_NOTE_1: typeof value === 'string' ? value : JSON.stringify(value) });

test('parseLinkNotes: LINK_NOTE_ で始まる変数だけを読む', () => {
  const notes = parseLinkNotes(
    { PATH: '/usr/bin', LINK_NOTE_A: JSON.stringify({ post: 'blog-launch', key: 'x7k2', top: '前', bottom: '後' }) },
    posts,
  );
  assert.deepEqual(notes, [{ post: 'blog-launch', key: 'x7k2', top: '前', bottom: '後' }]);
  assert.deepEqual(parseLinkNotes({}, posts), []);
});

test('parseLinkNotes: 書き方がおかしいときはビルドを止める', () => {
  assert.throws(() => parseLinkNotes(env('{'), posts), /LINK_NOTE_1: JSON/);
  assert.throws(() => parseLinkNotes(env({ post: 'nope', key: 'x7k2', top: 'a' }), posts), /記事 "nope"/);
  assert.throws(() => parseLinkNotes(env({ post: 'blog-launch', key: 'a/b', top: 'a' }), posts), /"key"/);
  assert.throws(() => parseLinkNotes(env({ post: 'blog-launch', key: 'x7k2' }), posts), /"top" か "bottom"/);
  const dup = JSON.stringify({ post: 'blog-launch', key: 'x7k2', top: 'a' });
  assert.throws(() => parseLinkNotes({ LINK_NOTE_1: dup, LINK_NOTE_2: dup }, posts), /重複/);
});

test('noteSegments: [文字](https://...) をリンクにする', () => {
  assert.deepEqual(noteSegments('明日は[◯◯さん](https://example.com/a)の記事です。'), [
    { text: '明日は' },
    { text: '◯◯さん', href: 'https://example.com/a' },
    { text: 'の記事です。' },
  ]);
  assert.deepEqual(noteSegments('[x](javascript:alert(1))'), [{ text: '[x](javascript:alert(1))' }]);
});

test('isLinkNotePath: 別 URL だけ（タグ一覧は除く）', () => {
  assert.equal(isLinkNotePath('/blog/blog-launch/x7k2'), true);
  assert.equal(isLinkNotePath('/blog/tags/diary'), false);
  assert.equal(isLinkNotePath('/blog/blog-launch'), false);
});
