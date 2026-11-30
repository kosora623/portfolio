/**
 * 記事の目次（純粋関数。Astro に依存しない）。
 * 見出しの一覧は Markdown の描画（render.ts）が返す metadata.headings を使う。
 */

export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

export interface TocItem {
  slug: string;
  text: string;
}

/** 目次を出す最小の見出しの数（h2 の数）。短い記事には出さない */
export const TOC_MIN_HEADINGS = 3;

/**
 * h2 だけを目次にする（h3 まで出すと長い記事で目次が長くなりすぎるため）。脚注の見出し（footnote-label）は除き、
 * 見出しの末尾に付けたリンクの「#」は文字から外す。見出しが少ないときは空にする
 */
export function buildToc(headings: Heading[], min = TOC_MIN_HEADINGS): TocItem[] {
  const items = headings
    .filter(h => h.depth === 2 && h.slug !== 'footnote-label')
    .map(h => ({ slug: h.slug, text: h.text.replace(/#$/, '').trim() }));
  return items.length >= min ? items : [];
}
