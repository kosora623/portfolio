/**
 * 画像の軽量版（scripts/make-images.mjs が生成する）のパス解決。
 * ビルド時（サーバー側）専用。
 *
 * - 一覧用サムネイル: /works-images/thumbs/... （384x216 の AVIF と WebP）
 * - 本文用: /opt/... （幅 1200px までの AVIF と WebP）。縦横の大きさは src/data/optimized-images.json に記録する
 *
 * どちらも <picture> で AVIF を先に、WebP を後に置き、ブラウザが対応している方を使う。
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

/** /a/b.webp → /a/b.avif */
export function avifPathFor(webpPath: string): string {
  return webpPath.replace(/\.webp$/, '.avif');
}

export interface ListThumbnail {
  src: string;
  /** AVIF 版（生成していなければ undefined） */
  avif?: string;
}

const inPublic = (path: string) => existsSync(join(process.cwd(), 'public', path));

/** 生成済みの小さなサムネイルがあればそのパス、なければ元の画像のパスを返す */
export function listThumbnail(url: string): ListThumbnail {
  if (!url.startsWith('/works-images/')) return { src: url };
  const small = thumbPathFor(url);
  if (!inPublic(small)) return { src: url };
  const avif = avifPathFor(small);
  return inPublic(avif) ? { src: small, avif } : { src: small };
}

export interface OptimizedImage {
  src: string;
  /** AVIF 版（生成していなければ undefined） */
  avif?: string;
  width: number;
  height: number;
}

export const OPTIMIZED_MANIFEST = 'src/data/optimized-images.json';

let manifest: Record<string, OptimizedImage> | undefined;

/** 本文の画像の軽量版。生成していない画像（外部 URL など）は undefined */
export function optimizedImage(url: string): OptimizedImage | undefined {
  if (!manifest) {
    const file = join(process.cwd(), OPTIMIZED_MANIFEST);
    manifest = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  }
  return manifest![url];
}
