/**
 * 画像の軽量版（scripts/make-images.mjs が生成する）のパス解決。
 * ビルド時（サーバー側）専用。
 *
 * - 一覧用サムネイル: /works-images/thumbs/... （384x216 の AVIF と WebP）
 * - 本文用: /opt/... （幅 1200px までの AVIF と WebP）。縦横の大きさは src/data/optimized-images.json に記録する
 * - 拡大表示用: /opt/large/... （幅 2400px まで・高画質の AVIF と WebP）
 * - 共有用（og:image）: /opt/og/... （幅 1200px までの JPEG）
 *
 * 一覧用と本文用は <picture> で AVIF を先に、WebP を後に置き、ブラウザが対応している方を使う。
 *
 * 元の画像（PNG / JPG など）は .gitignore に入れていて本番には無い。生成し忘れたまま公開すると画像が
 * 壊れるので、npm run build では生成物が無ければエラーにする（npm run dev では元の画像を表示する）。
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** /works-images/<slug>/a.jpg → /works-images/thumbs/<slug>/a.webp */
export function thumbPathFor(url: string): string {
  return url.replace(/^\/works-images\//, '/works-images/thumbs/').replace(/\.[^./]+$/, '.webp');
}

/** /works-images/<slug>/a.jpg → /opt/works-images/<slug>/a.webp */
export function optimizedPathFor(url: string): string {
  return '/opt' + url.replace(/\.[^./]+$/, '.webp');
}

/** /works-images/<slug>/a.jpg → /opt/large/works-images/<slug>/a.webp */
export function largePathFor(url: string): string {
  return '/opt/large' + url.replace(/\.[^./]+$/, '.webp');
}

/** /works-images/<slug>/a.png → /opt/og/works-images/<slug>/a.jpg */
export function sharePathFor(url: string): string {
  return '/opt/og' + url.replace(/\.[^./]+$/, '.jpg');
}

/** リポジトリに入れない元の画像か（.gitignore の「元の画像」と同じ範囲） */
export function isOriginalImage(url: string): boolean {
  return (
    /^\/(blog|works)-images\/.+\.(png|jpe?g|webp|avif|gif|tiff?|heic)$/i.test(url) &&
    !url.startsWith('/works-images/thumbs/')
  );
}

/** /a/b.webp → /a/b.avif */
export function avifPathFor(webpPath: string): string {
  return webpPath.replace(/\.webp$/, '.avif');
}

/** サムネイルがまだない作品に使う「準備中」の画像。作品ページの先頭には出さない */
export const PLACEHOLDER_THUMBNAIL = '/works-images/preparation.jpg';

export interface ListThumbnail {
  src: string;
  /** AVIF 版（生成していなければ undefined） */
  avif?: string;
}

const inPublic = (path: string) => existsSync(join(process.cwd(), 'public', path));

/** 元の画像をそのまま使おうとしていたら（生成物が無い）、npm run build のときだけエラーにする */
export function assertGenerated(url: string) {
  // npm run images（Vite を通さない Node.js）では import.meta.env が無い
  if (!import.meta.env?.PROD || !isOriginalImage(url)) return;
  throw new Error(
    `${url} は元の画像なので本番にはありません。npm run images を実行して、できたファイルも一緒にコミットしてください`,
  );
}

/** 生成済みの小さなサムネイルがあればそのパス、なければ元の画像のパスを返す */
export function listThumbnail(url: string): ListThumbnail {
  if (!url.startsWith('/works-images/')) return { src: url };
  const small = thumbPathFor(url);
  if (!inPublic(small)) {
    assertGenerated(url);
    return { src: url };
  }
  const avif = avifPathFor(small);
  return inPublic(avif) ? { src: small, avif } : { src: small };
}

export interface OptimizedImage {
  src: string;
  /** AVIF 版（生成していなければ undefined） */
  avif?: string;
  width: number;
  height: number;
  /** 拡大表示用（幅 2400px まで） */
  large: string;
  largeAvif: string;
}

export const OPTIMIZED_MANIFEST = 'src/data/optimized-images.json';

let manifest: Record<string, OptimizedImage> | undefined;

/** 本文の画像の軽量版。生成していない画像（外部 URL など）は undefined（render.ts が build のときに確かめる） */
export function optimizedImage(url: string): OptimizedImage | undefined {
  if (!manifest) {
    const file = join(process.cwd(), OPTIMIZED_MANIFEST);
    manifest = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  }
  // Markdown の描画では日本語のファイル名が %E3… になるので、元の名前に戻して探す
  const image = manifest![decodeURI(url)];
  return image && [image.src, image.avif, image.large, image.largeAvif].every(p => p && inPublic(p)) ? image : undefined;
}

/** 共有したときの画像（og:image）。AVIF や WebP を読めないサービスがあるので JPEG を使う */
export function shareImage(url: string): string {
  const jpg = sharePathFor(url);
  if (inPublic(jpg)) return jpg;
  assertGenerated(url);
  return url;
}
