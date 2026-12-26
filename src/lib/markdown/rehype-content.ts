/**
 * Markdown 本文（works / blog）の HTML をビルド時に整える rehype プラグイン。
 * Next.js 時代に react-markdown のカスタムコンポーネント（img / a / p）で行っていた処理を、そのまま移植したもの。
 *
 * - img: <span class="content-image"> で包み、遅延読み込みの属性を付ける。
 *   軽量版（npm run images で生成）があればそれに差し替え、実際の縦横の大きさを width / height にする。
 *   AVIF 版もあれば <picture> に入れ、AVIF を先、WebP を後に置く（対応しているブラウザは AVIF を使う）。
 *   リンクの中にない画像は、拡大表示用の大きい画像へのリンクにする（スマホで小さい文字のスクリーンショットを拡大して見られるように）
 * - 空行を挟まずに並べた画像は、2〜3 枚なら <div class="content-row"> で高さをそろえて横に並べ（列の幅いっぱい）、
 *   4 枚以上なら <div class="content-gallery"> にまとめて横にスライドして見られるようにする
 * - pre: <div class="code-block"> で包み、上に見出しのバー <div class="code-head"> を置く。バーの左に言語名
 *   （Shiki の data-language）を出し、記事ページの JS が右にコピーボタンを足す
 * - a: 外部リンク（http/https）は新しいタブで開く（見た目は CSS の .prose a）
 * - 画像の次の行（空行を挟まない）に書いた文は、<figure class="content-figure"> の <figcaption> にする
 * - p: 空白（全角スペースを含む）だけの段落は出力しない。画像だけの段落は <p> を外す。先頭がリンクの段落で、リンク先が動画なら埋め込みに置き換える。
 *   動画以外の URL だけの段落は、ビルド時にリンク先の OGP を取得してリンクカード（<a class="link-card">）にする（取得できなければリンクのまま）
 *   「[!big] 文」で始まる段落は大きな字（<p class="content-big">）にする
 * - blockquote: 「> [!fold] タイトル」で始まる引用は折りたたみ（<details class="content-fold">）にする。
 *   タイトルを書かずに「> [!fold]」の次の行を見出しにすると、その見出しで開閉する
 * - 生の HTML（raw ノード）は出力しない（react-markdown は rehype-raw なしでは HTML を描画しなかったため）
 * - 段落の中の改行は、前後が日本語なら消す（cjk-line-breaks.ts）
 * - h2〜h4: 見出しの文字から id を付け、見出しへのリンク（#）を末尾に置く（見出し単位で URL を共有できるように）
 */
import type { Element, ElementContent, Root, RootContent } from 'hast';
import { resolveEmbed, type EmbedTarget } from '../embed';
import { fetchOgp, type Ogp } from '../ogp';
import { optimizedImage } from '../thumbnail';
import { joinCjkLineBreaks } from './cjk-line-breaks';

type Parent = Root | Element;
type Child = RootContent;

const isElement = (n: Child | undefined, tag?: string): n is Element =>
  !!n && n.type === 'element' && (!tag || n.tagName === tag);

function el(tagName: string, properties: Element['properties'], children: ElementContent[] = []): Element {
  return { type: 'element', tagName, properties, children };
}

function imageWrapper(img: Element, inLink: boolean): Element {
  const { src, alt, title } = img.properties;
  const opt = typeof src === 'string' ? optimizedImage(src) : undefined;
  const image = el('img', {
      alt: alt ?? '',
      ...(title != null ? { title } : {}),
      loading: 'lazy',
      // 大きさが分からない画像は、これまでどおり 16:9 の枠を仮に置く
      width: opt?.width ?? 800,
      height: opt?.height ?? 450,
      decoding: 'async',
      src: opt?.src ?? src ?? '',
    });
  const picture = opt?.avif ? el('picture', {}, [el('source', { srcSet: opt.avif, type: 'image/avif' }), image]) : image;
  const link = { href: opt?.large ?? String(src), className: ['content-image-link'], ...(opt?.largeAvif ? { dataAvif: opt.largeAvif } : {}) };
  const body = !inLink && typeof src === 'string' && src ? el('a', link, [picture]) : picture;
  // 縦横の大きさが分かっている画像だけ、横に並べるときの幅の配分（fitRow）に使う
  return el('span', { className: ['content-image'], ...(opt ? { dataRatio: (opt.width / opt.height).toFixed(4) } : {}) }, [body]);
}

/**
 * 横に並べる画像（.content-row）の幅を、縦横比に合わせて分ける。
 * flex-grow を縦横比にすると、どの画像も同じ高さになり、合計で列の幅いっぱいになる。
 * 大きさの分からない画像（npm run images をまだ実行していない）が混ざるときは何もしない（CSS で切らずに並べる）
 */
function fitRow(row: Element) {
  const items = row.children.filter((c): c is Element => c.type === 'element');
  const ratios = items.map(item => Number(item.properties.dataRatio));
  if (!ratios.every(r => r > 0)) return;
  row.properties.className = ['content-row', 'content-row-fit'];
  items.forEach((item, i) => {
    item.properties.style = `flex:${ratios[i]} 1 0%;aspect-ratio:${ratios[i]}`;
  });
}

/** ギャラリーの各画像に縦横比（CSS の --ratio）を付ける。幅を高さに合わせて決めるため（global.css） */
function setGalleryRatios(gallery: Element) {
  for (const item of gallery.children) {
    if (item.type === 'element' && Number(item.properties.dataRatio) > 0) item.properties.style = `--ratio:${item.properties.dataRatio}`;
  }
}

const embedTitles: Record<EmbedTarget['kind'], string> = {
  youtube: 'YouTube の動画',
  niconico: 'ニコニコ動画 プレーヤー',
  bilibili: 'bilibili プレーヤー',
};

/**
 * YouTube はプレーヤーを読み込むだけで多くのスクリプトが届くので、最初はサムネイルだけを表示する。
 * iframe の srcdoc にサムネイルと再生ボタン（リンク）を書いておき、押されたときに iframe 内で
 * プレーヤー（youtube-nocookie.com、自動再生）へ移動する。サイト側の JS は使わない。
 */
function youtubeFacade(src: string): string {
  const id = src.split('/embed/')[1];
  const player = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
  return (
    // img は block にする（インラインのままだと下に文字の行の隙間ができ、数 px はみ出してスクロールバーが出る）
    '<style>*{margin:0}html,body{height:100%;overflow:hidden;background:#1d2129}' +
    'a{display:block;height:100%;position:relative}' +
    'img{display:block;width:100%;height:100%;object-fit:cover}' +
    'span{position:absolute;inset:0;margin:auto;width:68px;height:48px;border-radius:12px;background:rgba(0,0,0,.72)}' +
    'span::after{content:"";position:absolute;left:27px;top:14px;border-style:solid;border-width:10px 0 10px 17px;border-color:transparent transparent transparent #fff}' +
    'a:hover span,a:focus-visible span{background:#d00}a:focus-visible{outline:3px solid #fff;outline-offset:-3px}</style>' +
    `<a href="${player}" aria-label="動画を再生する"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt=""><span></span></a>`
  );
}

function embed(target: EmbedTarget): Element {
  const facade = target.kind === 'youtube' ? youtubeFacade(target.src) : undefined;
  return el('div', { className: ['content-embed'] }, [
    el('iframe', {
      src: target.src,
      ...(facade ? { srcDoc: facade } : {}),
      title: embedTitles[target.kind],
      frameBorder: '0',
      allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
      allowFullScreen: true,
      loading: 'lazy',
    }),
  ]);
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function linkCard(ogp: Ogp): Element {
  const text = (s: string) => [{ type: 'text' as const, value: s }];
  const body = el('span', { className: ['link-card-body'] }, [
    el('span', { className: ['link-card-title'] }, text(ogp.title)),
    ...(ogp.description ? [el('span', { className: ['link-card-desc'] }, text(ogp.description))] : []),
    el('span', { className: ['link-card-site'] }, [
      ...(ogp.icon ? [el('img', { className: ['link-card-icon'], src: ogp.icon, alt: '', width: 14, height: 14, loading: 'lazy', referrerPolicy: 'no-referrer' })] : []),
      el('span', {}, text(hostOf(ogp.url))),
    ]),
  ]);
  const image = ogp.image
    ? [el('span', { className: ['link-card-image'] }, [el('img', { src: ogp.image, alt: '', loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer' })])]
    : [];
  return el('a', { className: ['link-card'], href: ogp.url, target: '_blank', rel: ['noopener', 'noreferrer'] }, [body, ...image]);
}

const isLinkCard = (n: Child) => isElement(n, 'a') && Array.isArray(n.properties.className) && n.properties.className.includes('link-card');

function decorateLink(a: Element) {
  const href = a.properties.href;
  if (typeof href === 'string' && /^https?:\/\//.test(href)) {
    a.properties.target = '_blank';
    a.properties.rel = ['noopener', 'noreferrer'];
  }
}

/** 空白（全角スペースを含む）と改行だけの段落か。Markdown で余白を作るために書かれた行 */
function isBlankParagraph(p: Element): boolean {
  return p.children.every(c =>
    c.type === 'text' ? /^[\s\u3000]*$/.test(c.value) : c.type === 'element' && c.tagName === 'br',
  );
}

/** 段落がリンク 1 つだけで、その文字が URL そのものか */
function isBareUrlParagraph(p: Element): boolean {
  const kids = p.children.filter(c => !(c.type === 'text' && /^[\s\u3000]*$/.test(c.value)));
  const [a] = kids;
  if (kids.length !== 1 || !isElement(a, 'a')) return false;
  const text = a.children.map(c => (c.type === 'text' ? c.value : '')).join('').trim();
  return text === String(a.properties.href ?? '').trim();
}

const BIG_MARKER = /^\s*\[!big\][ \t]*/i;

/** リンクカードにする候補の URL（URL だけの段落で、動画の埋め込みにならないもの） */
function cardUrl(p: Element): string | null {
  const [a] = p.children.filter(c => !(c.type === 'text' && /^[\s\u3000]*$/.test(c.value)));
  if (!isBareUrlParagraph(p) || !isElement(a, 'a')) return null;
  const href = a.properties.href;
  return typeof href === 'string' && /^https?:\/\//.test(href) && !resolveEmbed(href) ? href : null;
}

/**
 * 段落を行（ソフト改行 / <br>）で分ける。「詳しくはこちら\nhttps://…」のように
 * 前後の文と空行を挟まずに書いた URL の行も、カードや埋め込みにできるようにするため
 */
function splitLines(p: Element): ElementContent[][] {
  const lines: ElementContent[][] = [[]];
  for (const c of p.children) {
    if (c.type === 'text' && c.value.includes('\n')) {
      c.value.split('\n').forEach((part, i) => {
        if (i > 0) lines.push([]);
        if (part) lines[lines.length - 1].push({ ...c, value: part });
      });
    } else if (isElement(c as Child, 'br')) {
      lines.push([]);
    } else {
      lines[lines.length - 1].push(c);
    }
  }
  return lines;
}

/** URL だけの行の URL（そうでなければ null） */
function lineUrl(line: ElementContent[]): string | null {
  const p = el('p', {}, line);
  const a = line.find(c => c.type === 'element');
  return isBareUrlParagraph(p) && a?.type === 'element' && typeof a.properties.href === 'string' ? a.properties.href : null;
}

function collectCardUrls(node: Parent, out: Set<string>) {
  for (const c of node.children as Child[]) {
    if (!isElement(c)) continue;
    if (c.tagName === 'p') {
      for (const line of splitLines(c)) {
        const url = cardUrl(el('p', {}, line));
        if (url) out.add(url);
      }
    } else collectCardUrls(c, out);
  }
}

/**
 * 段落の中に、カードか埋め込みになる URL だけの行があれば、その行の前後で段落を分ける。
 * 分けた段落の改行は、元の行の区切りのまま（ソフト改行）にする
 */
function splitUrlLines(p: Element, cards: Map<string, Ogp>): Element[] {
  const lines = splitLines(p);
  if (lines.length < 2) return [p];
  const special = (line: ElementContent[]) => {
    const url = lineUrl(line);
    return !!url && (cards.has(url) || !!resolveEmbed(url));
  };
  if (!lines.some(special)) return [p];
  const out: Element[] = [];
  let buf: ElementContent[][] = [];
  const flush = () => {
    const kids = buf.flatMap((l, i) => (i === 0 ? l : [{ type: 'text' as const, value: '\n' }, ...l]));
    if (kids.length) out.push(el('p', {}, kids));
    buf = [];
  };
  for (const line of lines) {
    if (special(line)) {
      flush();
      out.push(el('p', {}, line));
    } else buf.push(line);
  }
  flush();
  return out;
}

/** 段落を置き換える要素の配列を返す（変更しない場合は null） */
/** 「画像 + 改行 + 文」だけの段落なら、画像とキャプションの中身を返す（該当しなければ null） */
function imageCaption(p: Element): { img: Element; text: ElementContent[] } | null {
  const [first, second, ...rest] = p.children;
  if (!isElement(first, 'img') || !second) return null;
  let head: ElementContent[];
  if (second.type === 'text' && /^[ \t]*\n/.test(second.value)) {
    const value = second.value.replace(/^[ \t]*\n[ \t]*/, '');
    head = value ? [{ ...second, value }] : [];
  } else if (isElement(second, 'br')) {
    head = [];
  } else return null;
  const text = [...head, ...rest];
  if (text.some(c => isElement(c as Child, 'img'))) return null;
  if (!text.some(c => c.type !== 'text' || /[^\s　]/.test(c.value))) return null;
  return { img: first, text };
}

function transformParagraph(p: Element, cards: Map<string, Ogp>): Child[] | null {
  if (isBlankParagraph(p)) return [];
  const [first] = p.children;
  // 「[!big] 文」で始まる段落は大きな字で出す（[!big] は消す）
  if (first?.type === 'text' && BIG_MARKER.test(first.value)) {
    const rest = [{ ...first, value: first.value.replace(BIG_MARKER, '') }, ...p.children.slice(1)];
    return [el('p', { className: ['content-big'] }, rest)];
  }
  if (p.children.length === 1 && isElement(first, 'img')) {
    return p.children; // 画像だけの段落は <p> で包まない
  }
  // 空行を挟まずに並べた画像（画像だけの段落に 2 枚以上）は、横にスライドして見るギャラリーにする
  const imgs = p.children.filter((c): c is Element => isElement(c, 'img'));
  if (imgs.length >= 2 && p.children.every(c => isElement(c, 'img') || isElement(c, 'br') || (c.type === 'text' && /^[\s　]*$/.test(c.value)))) {
    if (imgs.length <= 3) return [el('div', { className: ['content-row'] }, imgs)]; // 各画像は walk で content-image に包まれる
    return [el('div', { className: ['content-gallery'], tabIndex: 0, role: 'region', ariaLabel: '画像ギャラリー（横にスクロール）' }, imgs)];
  }
  // 画像のすぐ次の行（空行を挟まない）に書いた文は、その画像のキャプションにする
  const caption = imageCaption(p);
  if (caption) return [el('figure', { className: ['content-figure'] }, [caption.img, el('figcaption', {}, caption.text)])];
  // 埋め込みにするのは、URL をそのまま 1 行に書いた段落だけ。
  // 「[動画はこちらから](URL)」のように文字を付けたリンクはリンクのまま残す
  if (isBareUrlParagraph(p) && isElement(first, 'a') && typeof first.properties.href === 'string') {
    const target = resolveEmbed(first.properties.href);
    if (target) return [embed(target)];
  }
  const url = cardUrl(p);
  const ogp = url ? cards.get(url) : undefined;
  if (ogp) return [linkCard(ogp)];
  return null;
}

const headingTags = new Set(['h2', 'h3', 'h4']);

function textOf(node: Element | ElementContent): string {
  if (node.type === 'text') return node.value;
  if (node.type === 'element') return node.children.map(textOf).join('');
  return '';
}

/**
 * 見出しの id。GitHub と同じく、小文字にして記号を除き、空白を - にする（日本語はそのまま残る）。
 * 同じ見出しが続くときは -1、-2 … を付ける
 */
export function headingId(text: string, used: Map<string, number>): string {
  const base =
    text
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
      .replace(/\s/g, '-') || 'section';
  const n = used.get(base) ?? 0;
  used.set(base, n + 1);
  return n === 0 ? base : `${base}-${n}`;
}

function decorateHeading(h: Element, used: Map<string, number>) {
  const id = typeof h.properties.id === 'string' ? h.properties.id : headingId(textOf(h), used);
  h.properties.id = id;
  h.children.push(
    el('a', { className: ['heading-anchor'], href: `#${encodeURIComponent(id)}`, ariaLabel: 'この見出しへのリンク' }, [
      { type: 'text', value: '#' },
    ]),
  );
}

const FOLD_MARKER = /^\s*\[!fold\][ \t]*/i;

/**
 * 「> [!fold] タイトル」で始まる引用を、折りたたみ（<details>）にする。
 * 1 行目（[!fold] の後ろ、改行まで）を <summary> に、残りを中身にする。該当しなければ null
 */
function foldBlockquote(bq: Element): Element | null {
  const firstIndex = bq.children.findIndex(c => c.type === 'element');
  const first = bq.children[firstIndex];
  if (!first || !isElement(first, 'p')) return null;
  const head = first.children[0];
  if (!head || head.type !== 'text' || !FOLD_MARKER.test(head.value)) return null;

  const inline = [{ ...head, value: head.value.replace(FOLD_MARKER, '') }, ...first.children.slice(1)];
  const summary: ElementContent[] = [];
  const rest: ElementContent[] = [];
  for (const c of inline) {
    if (rest.length === 0 && c.type === 'text' && c.value.includes('\n')) {
      const i = c.value.indexOf('\n');
      summary.push({ ...c, value: c.value.slice(0, i) });
      rest.push({ ...c, value: c.value.slice(i + 1) });
    } else if (rest.length === 0 && !isElement(c as Child, 'br')) {
      summary.push(c);
    } else {
      rest.push(c);
    }
  }
  const body = [
    ...(rest.length && !isBlankParagraph(el('p', {}, rest)) ? [el('p', {}, rest)] : []),
    ...bq.children.slice(firstIndex + 1),
  ];
  // 「> [!fold]」の行にタイトルがなく、次が見出しなら、その見出しを開閉ボタンにする（見出しは目次にも残る）
  const titleless = summary.every(c => c.type === 'text' && /^[\s　]*$/.test(c.value));
  const firstBody = body.findIndex(c => c.type === 'element');
  const heading = body[firstBody];
  if (titleless && heading && heading.type === 'element' && headingTags.has(heading.tagName)) {
    return el('details', { className: ['content-fold', 'content-fold-heading'] }, [
      el('summary', {}, [heading]),
      el('div', { className: ['content-fold-body'] }, body.slice(firstBody + 1)),
    ]);
  }
  return el('details', { className: ['content-fold'] }, [
    el('summary', {}, summary.length ? summary : [{ type: 'text', value: '詳しく見る' }]),
    el('div', { className: ['content-fold-body'] }, body),
  ]);
}

function walk(parent: Parent, used: Map<string, number>, cards: Map<string, Ogp>, inLink = false) {
  const next: Child[] = [];
  for (let child of parent.children as Child[]) {
    // raw ノードは remark-rehype の allowDangerousHtml で作られる（hast の型定義には含まれない）
    if ((child as { type: string }).type === 'raw') continue;
    if (isElement(child, 'blockquote')) child = foldBlockquote(child) ?? child;
    if (isElement(child, 'p')) {
      const parts = splitUrlLines(child, cards);
      const replacedParts = parts.map(part => transformParagraph(part, cards));
      if (parts.length > 1 || replacedParts[0]) {
        parts.forEach((part, i) => {
          const replaced = replacedParts[i];
          if (!replaced) {
            walk(part, used, cards, inLink);
            next.push(part);
            return;
          }
          for (const r of replaced) {
            if (isLinkCard(r)) {
              next.push(r); // リンクカードは中の画像を content-image に包まない
              continue;
            }
            if (isElement(r)) walk(r, used, cards, inLink);
            if (isElement(r, 'div') && Array.isArray(r.properties.className) && r.properties.className.includes('content-row')) fitRow(r);
            if (isElement(r, 'div') && Array.isArray(r.properties.className) && r.properties.className.includes('content-gallery')) setGalleryRatios(r);
            next.push(isElement(r, 'img') ? imageWrapper(r, inLink) : r);
          }
        });
        continue;
      }
    }
    if (isElement(child)) {
      walk(child, used, cards, inLink || child.tagName === 'a');
      if (child.tagName === 'a') decorateLink(child);
      // 脚注の見出し（remark-rehype が作る id="footnote-label"）にはリンクを付けない
      if (headingTags.has(child.tagName) && child.properties.id !== 'footnote-label') decorateHeading(child, used);
      if (child.tagName === 'img') {
        next.push(imageWrapper(child, inLink));
        continue;
      }
      if (child.tagName === 'pre') {
        const lang = child.properties.dataLanguage;
        const label = typeof lang === 'string' && !['plaintext', 'text', 'txt'].includes(lang) ? lang : undefined;
        const head = el('div', { className: ['code-head'] }, [
          el('span', { className: ['code-lang'] }, label ? [{ type: 'text', value: label }] : []),
        ]);
        next.push(el('div', { className: ['code-block'] }, [head, child]));
        continue;
      }
    }
    next.push(child);
  }
  parent.children = next as Parent['children'];
}

export default function rehypeContent() {
  return async (tree: Root) => {
    const urls = new Set<string>();
    collectCardUrls(tree, urls);
    const cards = new Map<string, Ogp>();
    await Promise.all(
      [...urls].map(async url => {
        const ogp = await fetchOgp(url);
        if (ogp) cards.set(url, ogp);
      }),
    );
    walk(tree, new Map(), cards);
    joinCjkLineBreaks(tree);
  };
}
