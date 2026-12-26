import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Element, Root } from 'hast';
import { joinCjkLineBreaks } from '../src/lib/markdown/cjk-line-breaks.ts';

const text = (value: string) => ({ type: 'text' as const, value });
const el = (tagName: string, children: Element['children'] = [], properties: Element['properties'] = {}): Element => ({
  type: 'element',
  tagName,
  properties,
  children,
});

function run(...children: Root['children']): Root {
  const tree: Root = { type: 'root', children };
  joinCjkLineBreaks(tree);
  return tree;
}

test('日本語どうしの間の改行は詰め、英語どうしの間は残す', () => {
  const tree = run(el('p', [text('サークルです。\nデジクリは\nAdvent\nCalendar です。\nThanks')]));
  assert.deepEqual((tree.children[0] as Element).children, [text('サークルです。デジクリは\nAdvent\nCalendar です。\nThanks')]);
});

test('要素をまたぐ改行も、前後が日本語なら詰める。コードの中は変えない', () => {
  const tree = run(el('p', [el('strong', [text('結果')]), text('\nです')]), el('pre', [el('code', [text('あ\nい')])]));
  assert.deepEqual((tree.children[0] as Element).children[1], text('です'));
  const pre = tree.children[1] as Element;
  assert.deepEqual((pre.children[0] as Element).children, [text('あ\nい')]);
});
