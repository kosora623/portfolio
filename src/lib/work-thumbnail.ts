/** 作品ページの先頭にサムネイルを出すための、本文（Markdown）の組み立て */
import { PLACEHOLDER_THUMBNAIL } from './thumbnail.ts';

/**
 * 本文の先頭にサムネイルの画像を足す。
 *
 * - 同じ画像が本文に単独で置いてあれば、先頭に移す（2 回出さない。代替テキストは本文のものを使う）
 * - 同じ画像がキャプション付き・横並びなどで使われていれば、本文のままにする
 * - サムネイルがない作品と「準備中」の画像の作品は、何も足さない
 */
export function withThumbnail(body: string, { title, thumbnailUrl: url }: { title: string; thumbnailUrl?: string }): string {
  if (!url || url === PLACEHOLDER_THUMBNAIL) return body;
  let alt = title.replace(/[[\]\\]/g, '\\$&');
  const blocks = body.split(/\r?\n[ \t]*\r?\n/);
  const rest = blocks.filter(block => {
    const m = block.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (m?.[2] !== url) return true;
    if (m[1]) alt = m[1];
    return false;
  });
  if (rest.length === blocks.length && body.includes(`](${url})`)) return body;
  return [`![${alt}](${url})`, ...rest].join('\n\n');
}
