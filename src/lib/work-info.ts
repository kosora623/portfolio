/** 作品ページの作品情報（言語・使用技術・ソースコードなど）を、本文の最後の箇条書きから取り出す */

/** 「- 項目名: 値」の行。項目名にリンクやコードを含むもの、URL（https://…）は対象にしない */
const INFO_LINE = /^[-*] +[^:：[\]`<]{1,20}[:：](?!\/\/)[ \t]*\S/;

export interface WorkInfoItem {
  label: string;
  /** 値の HTML（リンクを含むことがある） */
  html: string;
}

/**
 * 本文の最後が「- 項目名: 値」だけの箇条書きなら、本文と箇条書きに分ける。
 * 1 行でも形が違えばふつうの箇条書きとみなし、分けずに本文に残す
 */
export function splitWorkInfo(markdown: string): { body: string; list: string } {
  const lines = markdown.trimEnd().split(/\r?\n/);
  let start = lines.length;
  while (start > 0 && lines[start - 1].trim() !== '') start--;
  const block = lines.slice(start);
  if (block.length === 0 || !block.every(line => INFO_LINE.test(line))) return { body: markdown, list: '' };
  return { body: lines.slice(0, start).join('\n'), list: block.join('\n') };
}

/** 描画した箇条書きの HTML を、項目名と値に分ける */
export function parseWorkInfo(html: string): WorkInfoItem[] {
  return [...html.matchAll(/<li>([^:：]+)[:：]\s*([\s\S]*?)<\/li>/g)].map(([, label, value]) => ({
    label: label.trim(),
    html: value.trim(),
  }));
}
