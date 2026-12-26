/**
 * 段落の中の改行を、前後が日本語なら消す（rehype-content.ts から最後に呼ぶ）。
 */
import type { Element, Root, RootContent } from 'hast';

type Parent = Root | Element;
type Child = RootContent;

/** 日本語（かな・漢字・全角の記号）か。行の途中の改行を詰めるかどうかの判定に使う */
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\u30fc\uff00-\uffef]/u;

function edgeChar(node: Child | undefined, side: 'first' | 'last'): string {
  if (!node) return '';
  if (node.type === 'text') return side === 'first' ? node.value.slice(0, 1) : node.value.slice(-1);
  if (node.type === 'element') {
    const kids = node.children as Child[];
    return edgeChar(side === 'first' ? kids[0] : kids[kids.length - 1], side);
  }
  return '';
}

/**
 * 日本語どうしの間の改行を消す。Markdown の段落内の改行は HTML で半角スペースとして表示され、
 * 「です。␣次の文」のように不自然に空くため。英語どうしの間の改行（単語の区切り）はそのまま残す。
 * pre / code の中は変えない
 */
export function joinCjkLineBreaks(parent: Parent) {
  const kids = parent.children as Child[];
  kids.forEach((child, i) => {
    if (child.type === 'element') {
      if (child.tagName !== 'pre' && child.tagName !== 'code') joinCjkLineBreaks(child);
      return;
    }
    if (child.type !== 'text' || !child.value.includes('\n')) return;
    const before = edgeChar(kids[i - 1], 'last');
    const after = edgeChar(kids[i + 1], 'first');
    const v = child.value;
    child.value = v.replace(/[ \t]*\n[ \t]*/g, (m, offset: number) => {
      const prev = offset > 0 ? v[offset - 1] : before;
      const next = offset + m.length < v.length ? v[offset + m.length] : after;
      return CJK.test(prev) && CJK.test(next) ? '' : m;
    });
  });
}
