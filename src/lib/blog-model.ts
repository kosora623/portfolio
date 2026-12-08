/**
 * ブログ記事のデータモデルと純粋関数（Astro に依存しない）。
 */

export interface BlogPost {
  slug: string;
  title: string;
  date: Date;
  /** 記事を直した日（省略可） */
  updated?: Date;
  description: string;
  tags: string[];
  /** この記事で取り上げた作品の slug（content/works のファイル名） */
  works: string[];
  /** OGP 画像（public/ からのパス、または絶対 URL）。省略可 */
  image?: string;
  /** 共有 URL の # 以降に書いた一文を出せる記事か（src/lib/link-note.ts） */
  linkNote?: boolean;
  draft: boolean;
}

/** ビルドに含めるか（下書きは includeDrafts が true のときだけ） */
export function isVisible(post: Pick<BlogPost, 'draft'>, includeDrafts: boolean): boolean {
  return includeDrafts || !post.draft;
}

/** 新しい順: date 降順 → slug 昇順 */
export function comparePosts(a: BlogPost, b: BlogPost): number {
  const diff = b.date.getTime() - a.date.getTime();
  return diff !== 0 ? diff : a.slug.localeCompare(b.slug);
}

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * front matter の date を日本時間として読む。
 * YAML の日付だけの値（2026-11-16）は UTC の 0 時（日本時間 9 時）になるので、日本時間の 0 時に直す。
 * 時刻まで書いた値（2026-11-16T10:00:00+09:00）はそのまま使う。
 */
export function fromFrontmatterDate(date: Date): Date {
  const isDateOnly =
    date.getUTCHours() === 0 && date.getUTCMinutes() === 0 && date.getUTCSeconds() === 0 && date.getUTCMilliseconds() === 0;
  return isDateOnly ? new Date(date.getTime() - JST_OFFSET_MS) : date;
}

/** 日本時間の ISO 8601（2026-11-16T00:00:00+09:00）。OGP の article:published_time と RSS 用 */
export function toJstIso(date: Date): string {
  return `${new Date(date.getTime() + JST_OFFSET_MS).toISOString().slice(0, 19)}+09:00`;
}

/** 日本時間の YYYY-MM-DD */
export function formatDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export type Sky = 'morning' | 'day' | 'evening' | 'night';

/**
 * 記事の OGP 画像の空の色（投稿した日本時間の時刻で決める。区切りはトップの空の帯と同じ）。
 * 日付だけの記事（日本時間 0:00:00 ちょうど）は時刻が分からないので昼の空にする。
 */
export function skyFor(date: Date): Sky {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  const h = jst.getUTCHours();
  if (h === 0 && jst.getUTCMinutes() === 0 && jst.getUTCSeconds() === 0 && jst.getUTCMilliseconds() === 0) return 'day';
  if (h >= 5 && h < 8) return 'morning';
  if (h >= 8 && h < 16) return 'day';
  if (h >= 16 && h < 19) return 'evening';
  return 'night';
}

/** タグ別の一覧ページの URL */
export function tagHref(tag: string): string {
  return `/blog/tags/${encodeURIComponent(tag)}`;
}

/** 記事に使われているタグと件数（件数の多い順 → 名前順） */
export function collectTags(posts: Pick<BlogPost, 'tags'>[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const post of posts) for (const tag of new Set(post.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** 作品を取り上げた記事（新しい順のまま）。作品ページの「この作品について書いた記事」用 */
export function postsAboutWork<T extends Pick<BlogPost, 'works'>>(posts: T[], workSlug: string): T[] {
  return posts.filter(p => p.works.includes(workSlug));
}
