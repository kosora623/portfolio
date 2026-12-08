import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adventHash, adventNoteParts, parseAdventHash } from '../src/lib/advent-note.ts';

test('parseAdventHash: 名前・日・URL を読む', () => {
  const hash = adventHash({ name: '丸丸大学丸丸サークル', day: 8, url: 'https://adventar.org/calendars/1' });
  assert.deepEqual(parseAdventHash(hash), { name: '丸丸大学丸丸サークル', day: 8, url: 'https://adventar.org/calendars/1' });
});

test('parseAdventHash: ac がない・長すぎるときは null', () => {
  assert.equal(parseAdventHash(''), null);
  assert.equal(parseAdventHash('#heading'), null);
  assert.equal(parseAdventHash('#ac='), null);
  assert.equal(parseAdventHash(`#ac=${'a'.repeat(61)}`), null);
});

test('parseAdventHash: 範囲外の日と https 以外の URL は捨てる', () => {
  assert.deepEqual(parseAdventHash('#ac=x&day=40&url=javascript:alert(1)'), { name: 'x' });
  assert.deepEqual(parseAdventHash('#ac=x&day=abc&url=http://example.com'), { name: 'x' });
});

test('adventNoteParts: 日があれば「N 日目」を付ける', () => {
  const join = (p: ReturnType<typeof adventNoteParts>) => p.before + p.label + p.after;
  assert.equal(join(adventNoteParts({ name: 'A' })), 'この記事はAのアドベントカレンダーの記事です。');
  assert.equal(join(adventNoteParts({ name: 'A', day: 8 })), 'この記事はAのアドベントカレンダー 8 日目の記事です。');
});
