import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linkNoteHash, parseLinkNote, type LinkNote } from '../src/lib/link-note.ts';

const text = (n: LinkNote | null) => (n ? n.before + n.label + n.after : null);

test('parseLinkNote: note はその文をそのまま出す', () => {
  const n = parseLinkNote(linkNoteHash({ note: '〇〇の LT 会で話した内容です。', url: 'https://example.com/lt' }));
  assert.equal(text(n), '〇〇の LT 会で話した内容です。');
  assert.equal(n?.url, 'https://example.com/lt');
});

test('parseLinkNote: ac はアドベントカレンダーの定型文', () => {
  assert.equal(text(parseLinkNote(linkNoteHash({ ac: '丸丸大学丸丸サークル' }))), 'この記事は丸丸大学丸丸サークルのアドベントカレンダーの記事です。');
  const n = parseLinkNote(linkNoteHash({ ac: 'A', day: 8, url: 'https://adventar.org/calendars/1' }));
  assert.equal(text(n), 'この記事はAのアドベントカレンダー 8 日目の記事です。');
  assert.equal(n?.label, 'Aのアドベントカレンダー');
});

test('parseLinkNote: 何もない・空・長すぎるときは null', () => {
  assert.equal(parseLinkNote(''), null);
  assert.equal(parseLinkNote('#heading'), null);
  assert.equal(parseLinkNote('#note=&ac='), null);
  assert.equal(parseLinkNote(`#note=${'a'.repeat(201)}`), null);
});

test('parseLinkNote: 範囲外の日と https 以外の URL は捨てる', () => {
  const n = parseLinkNote('#ac=x&day=40&url=javascript:alert(1)');
  assert.equal(text(n), 'この記事はxのアドベントカレンダーの記事です。');
  assert.equal(n?.url, undefined);
  assert.equal(parseLinkNote('#note=x&url=http://example.com')?.url, undefined);
});
