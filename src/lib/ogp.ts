/**
 * 「URL だけの段落」をリンクカードにするための OGP 取得（ビルド時専用）。
 * rehype プラグイン（src/lib/markdown/rehype-content.ts）から使う。
 *
 * - 取得に失敗したとき（タイムアウト、HTML でない、タイトルがない など）は null を返し、本文は通常のリンクのまま
 * - 取れた URL はビルド中に 1 回だけ取得する（dev サーバーでは起動中ずっと覚えておく）。失敗は覚えず、1 回だけやり直す
 */

export type Ogp = {
  url: string;
  title: string;
  description?: string;
  image?: string;
  siteName?: string;
  /** サイトのアイコン（<link rel="icon">。書かれていなければなし） */
  icon?: string;
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

function absolute(href: string | undefined, base: string): string | undefined {
  if (!href) return undefined;
  try {
    const u = new URL(href, base);
    return /^https?:$/.test(u.protocol) ? u.href : undefined;
  } catch {
    return undefined;
  }
}

const clean = (s: string | undefined) => s?.replace(/\s+/g, ' ').trim() || undefined;

/** HTML から OGP（なければ <title> と description）を取り出す。タイトルが取れなければ null */
export function parseOgp(html: string, url: string): Ogp | null {
  const headEnd = html.search(/<\/head>/i);
  const head = headEnd > 0 ? html.slice(0, headEnd) : html;
  const meta: Record<string, string> = {};
  for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const key = (a.property ?? a.name)?.toLowerCase();
    if (key && a.content != null && !(key in meta)) meta[key] = a.content;
  }
  // <link rel="icon">（"shortcut icon" を含む）を優先し、なければ apple-touch-icon
  let icon: string | undefined;
  let touchIcon: string | undefined;
  for (const m of head.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const rel = a.rel?.toLowerCase().split(/\s+/) ?? [];
    if (rel.includes('icon')) icon ??= absolute(a.href, url);
    else if (rel.includes('apple-touch-icon')) touchIcon ??= absolute(a.href, url);
  }
  icon ??= touchIcon;
  const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const title = clean(meta['og:title'] ?? meta['twitter:title'] ?? (titleTag ? decodeEntities(titleTag) : undefined));
  if (!title) return null;
  return {
    url,
    title,
    description: clean(meta['og:description'] ?? meta['twitter:description'] ?? meta.description),
    image: absolute(meta['og:image'] ?? meta['og:image:url'] ?? meta['twitter:image'], url),
    siteName: clean(meta['og:site_name']),
    icon,
  };
}

/** Content-Type か <meta charset> から文字コードを決めて HTML を文字列にする */
function decodeHtml(buf: ArrayBuffer, contentType: string | null): string {
  const bytes = new Uint8Array(buf);
  const sniff = new TextDecoder('latin1').decode(bytes.slice(0, 4096));
  const charset =
    contentType?.match(/charset=["']?([\w-]+)/i)?.[1] ??
    sniff.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ??
    'utf-8';
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

async function fetchOgpUncached(url: string): Promise<Ogp | null> {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; link-card-bot)', accept: 'text/html,application/xhtml+xml' },
    });
    if (!res.ok || !/html/i.test(res.headers.get('content-type') ?? '')) return null;
    return parseOgp(decodeHtml(await res.arrayBuffer(), res.headers.get('content-type')), url);
  } catch {
    return null;
  }
}

const cache = new Map<string, Promise<Ogp | null>>();

/**
 * 取れた結果だけを覚えておく。失敗（一時的なエラーやタイムアウト）は覚えず、次の描画でまた取りに行く
 * （dev サーバーで一度失敗すると、再起動するまでカードが出ないままにならないように）
 */
export function fetchOgp(url: string): Promise<Ogp | null> {
  let p = cache.get(url);
  if (!p) {
    p = fetchOgpUncached(url).then(r => r ?? fetchOgpUncached(url)); // 失敗したら 1 回だけやり直す
    cache.set(url, p);
    p.then(r => {
      if (!r) cache.delete(url);
    });
  }
  return p;
}
