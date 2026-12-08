/**
 * アドベントカレンダーの告知（「この記事は〇〇のアドベントカレンダー 8 日目の記事です。」）。
 *
 * カレンダーの名前（サークル名など）はサイトのどこにも書かない。共有する URL の # 以降
 * （例: /blog/foo#ac=サークル名&day=8）にだけ入れ、記事を開いたブラウザが読んで表示する。
 * # 以降はサーバーにも検索エンジンにも送られないので、HTML・JS・RSS・OGP・検索結果には出ない。
 * 表示するのは frontmatter で adventCalendar: true にした記事だけ。
 */

export interface AdventNote {
  /** カレンダーの名前（「〇〇のアドベントカレンダー」の〇〇） */
  name: string;
  /** 何日目か（1〜25。省略可） */
  day?: number;
  /** カレンダーのページ（https のみ。省略可） */
  url?: string;
}

const MAX_NAME_LENGTH = 60;

/** location.hash（"#ac=...&day=8&url=..."）から告知の内容を読む。なければ null */
export function parseAdventHash(hash: string): AdventNote | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const name = params.get('ac')?.trim();
  if (!name || name.length > MAX_NAME_LENGTH) return null;
  const note: AdventNote = { name };
  const day = Number(params.get('day'));
  if (Number.isInteger(day) && day >= 1 && day <= 25) note.day = day;
  const url = params.get('url');
  if (url) {
    try {
      if (new URL(url).protocol === 'https:') note.url = url;
    } catch {
      // 壊れた URL はリンクにしない
    }
  }
  return note;
}

/** 告知の文を「前・リンクにする部分・後」に分けて返す（リンクにする部分はカレンダー名） */
export function adventNoteParts(note: AdventNote): { before: string; label: string; after: string } {
  const day = note.day ? ` ${note.day} 日目` : '';
  return { before: 'この記事は', label: `${note.name}のアドベントカレンダー`, after: `${day}の記事です。` };
}

/** 共有する URL の # 以降を作る（記事の URL の後ろに付ける） */
export function adventHash(note: AdventNote): string {
  const params = new URLSearchParams({ ac: note.name });
  if (note.day) params.set('day', String(note.day));
  if (note.url) params.set('url', note.url);
  return `#${params.toString()}`;
}
