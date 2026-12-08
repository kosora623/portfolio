/**
 * 共有したリンクから開いた人にだけ見せる一文（例: 「この記事は〇〇のアドベントカレンダー 8 日目の記事です。」）。
 *
 * 文の中身（サークル名など）はサイトのどこにも書かない。共有する URL の # 以降にだけ入れ、
 * 記事を開いたブラウザが読んで表示する。# 以降はサーバーにも検索エンジンにも送られないので、
 * HTML・JS・RSS・OGP・検索結果には出ない。表示するのは frontmatter で linkNote: true にした記事だけ。
 *
 * # 以降の書き方（どれも &url=https://... を付けるとリンクになる）
 * - #note=好きな文                 … その文をそのまま出す（文全体がリンクになる）
 * - #ac=カレンダー名&day=8          … アドベントカレンダーの定型文（カレンダー名がリンクになる）
 */

export interface LinkNote {
  /** 前・リンクにする部分・後（url がなければ 3 つをつないだ文を出す） */
  before: string;
  label: string;
  after: string;
  /** リンク先（https のみ。省略可） */
  url?: string;
}

const MAX_LENGTH = 200;

function safeUrl(value: string | null): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value).protocol === 'https:' ? value : undefined;
  } catch {
    return undefined;
  }
}

/** location.hash から出す文を読む。なければ null */
export function parseLinkNote(hash: string): LinkNote | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const url = safeUrl(params.get('url'));
  const text = params.get('note')?.trim();
  if (text) {
    return text.length > MAX_LENGTH ? null : { before: '', label: text, after: '', url };
  }
  const name = params.get('ac')?.trim();
  if (name) {
    if (name.length > MAX_LENGTH) return null;
    const day = Number(params.get('day'));
    const dayText = Number.isInteger(day) && day >= 1 && day <= 25 ? ` ${day} 日目` : '';
    return { before: 'この記事は', label: `${name}のアドベントカレンダー`, after: `${dayText}の記事です。`, url };
  }
  return null;
}

/** 共有する URL の # 以降を作る（記事の URL の後ろに付ける） */
export function linkNoteHash(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined) search.set(key, String(value));
  return `#${search.toString()}`;
}
