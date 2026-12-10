/**
 * 記事の「共有用の別 URL」（/blog/<記事>/<キー>）。
 *
 * サークルのアドベントカレンダーなど、決まった人にだけ共有する URL で、本文の前後に一文を足して出す
 * （例: 前「この記事は〇〇のアドベントカレンダー 8 日目の記事です。」後「明日は◯◯さんの記事です。」）。
 *
 * 文はリポジトリに書かない。ビルド時の環境変数（Cloudflare Pages の設定）から読む:
 *   変数名: LINK_NOTE_ で始まる好きな名前（例: LINK_NOTE_1）。1 記事 1 変数
 *   値（JSON）: {"post":"記事のファイル名","key":"x7k2","top":"前に出す文","bottom":"後に出す文"}
 *   top / bottom はどちらか片方でもよい。[文字](https://...) と書いた部分はリンクになる
 *
 * 別 URL のページは noindex・canonical は元の記事で、記事一覧・RSS・サイトマップには載せない。
 */

export interface LinkNote {
  /** 記事のファイル名（/blog/<post>） */
  post: string;
  /** URL の最後の部分（/blog/<post>/<key>） */
  key: string;
  top?: string;
  bottom?: string;
}

export const LINK_NOTE_PREFIX = 'LINK_NOTE_';
const KEY_PATTERN = /^[A-Za-z0-9_-]{3,40}$/;

/** 環境変数から共有用の別 URL を読む。書き方がおかしいときはビルドを止める */
export function parseLinkNotes(env: Record<string, string | undefined>, postSlugs: readonly string[]): LinkNote[] {
  const notes: LinkNote[] = [];
  for (const [name, raw] of Object.entries(env).sort(([a], [b]) => a.localeCompare(b))) {
    if (!name.startsWith(LINK_NOTE_PREFIX) || !raw?.trim()) continue;
    const fail = (why: string): never => {
      throw new Error(`環境変数 ${name}: ${why}`);
    };
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      fail('JSON として読めません');
    }
    const v = value as Record<string, unknown>;
    if (typeof v !== 'object' || v === null) fail('{"post": ..., "key": ...} の形で書いてください');
    const str = (k: string) => (typeof v[k] === 'string' && (v[k] as string).trim() ? (v[k] as string).trim() : undefined);
    const post = str('post') ?? fail('"post"（記事のファイル名）がありません');
    const key = str('key') ?? fail('"key"（URL の最後の部分）がありません');
    if (!postSlugs.includes(post)) fail(`記事 "${post}" がありません（下書きの記事は使えません）`);
    if (!KEY_PATTERN.test(key)) fail('"key" は英数字・-・_ の 3〜40 文字にしてください');
    if (notes.some(n => n.post === post && n.key === key)) fail(`/blog/${post}/${key} が重複しています`);
    const top = str('top');
    const bottom = str('bottom');
    if (!top && !bottom) fail('"top" か "bottom" のどちらかを書いてください');
    notes.push({ post, key, top, bottom });
  }
  return notes;
}

export type NoteSegment = { text: string; href?: string };

/** 文を、ただの文字とリンク（[文字](https://...)）に分ける */
export function noteSegments(text: string): NoteSegment[] {
  const segments: NoteSegment[] = [];
  const re = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) segments.push({ text: text.slice(last, m.index) });
    segments.push({ text: m[1], href: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments;
}

/** サイトマップに載せない URL か（/blog/<記事>/<キー>。タグ一覧 /blog/tags/<タグ> は除く） */
export function isLinkNotePath(pathname: string): boolean {
  return /^\/blog\/(?!tags\/)[^/]+\/[^/]+\/?$/.test(pathname);
}
