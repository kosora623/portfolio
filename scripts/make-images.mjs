/**
 * 画像の軽量版を作る（npm run images。npm run thumbs も同じ）。
 *
 * content/works/*.md と content/blog/*.md から、public/ の画像（/ で始まるパス）を集めて書き出す。
 *
 * 1. 一覧用サムネイル: frontmatter の thumbnailUrl（/works-images/...）から
 *    public/works-images/thumbs/ 以下に 384x216（16:9・中央で切り抜き）の AVIF と WebP。
 *    一覧のサムネイル枠は最大 128x72 なので、3 倍の解像度まで足りる。
 * 2. 本文用: 本文の ![](/...) の画像から public/opt/ 以下に、幅 1200px まで（拡大はしない）の AVIF と WebP。
 *    本文の列は最大でおよそ 600px なので、高解像度の画面でも足りる。
 *    縦横の大きさを src/data/optimized-images.json に書き、本文の <img> の width / height に使う。
 *
 * AVIF は対応しているブラウザ向け（<picture> で先に置く）、WebP はそれ以外のブラウザ向け。
 *
 * 作品・記事を追加したり画像を差し替えたりしたら実行して、生成物もコミットする。
 * 生成していない画像は、元の画像をそのまま表示する（src/lib/thumbnail.ts）。
 */
import { createRequire } from 'node:module';
import { readdir, readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { thumbPathFor, optimizedPathFor, avifPathFor, OPTIMIZED_MANIFEST } from '../src/lib/thumbnail.ts';

// sharp は astro の依存として入っているものを使う（直接の依存には加えない）
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve('astro/package.json'))('sharp');

const root = process.cwd();
const BODY_MAX_WIDTH = 1200;

const thumbs = new Set();
const bodies = new Set();
for (const dir of ['content/works', 'content/blog']) {
  for (const name of await readdir(join(root, dir))) {
    if (!name.endsWith('.md') || name.startsWith('_')) continue;
    const text = await readFile(join(root, dir, name), 'utf8');
    const m = text.match(/^thumbnailUrl:\s*['"]?([^'"\r\n]+?)['"]?\s*$/m);
    if (m && m[1].startsWith('/works-images/')) thumbs.add(m[1]);
    for (const img of text.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)/g)) bodies.add(img[1]);
  }
}

/** public/ に元の画像がなければ警告して飛ばす（1 枚欠けていても、ほかの画像は作る） */
async function exists(url) {
  try {
    await access(join(root, 'public', url));
    return true;
  } catch {
    console.warn(`skip  ${url}（public/ にファイルがありません）`);
    return false;
  }
}

const kb = n => `${Math.round(n / 1024)} KB`;

// AVIF の画質。WebP と見た目が同じくらいになる値（AVIF は数値が低くても WebP より劣化が目立ちにくい）
const AVIF = { quality: 55, effort: 6 };

/** 同じ加工で WebP と AVIF を書き出し、それぞれの大きさを返す */
async function writeBoth(pipeline, webpOut, webpOptions) {
  const webp = await pipeline.clone().webp(webpOptions).toFile(webpOut);
  const avif = await pipeline.clone().avif(AVIF).toFile(avifPathFor(webpOut));
  return { webp, avif };
}
const sizes = ({ webp, avif }) => `webp ${kb(webp.size)} / avif ${kb(avif.size)}`;

for (const url of [...thumbs].sort()) {
  if (!(await exists(url))) continue;
  const out = join(root, 'public', thumbPathFor(url));
  await mkdir(dirname(out), { recursive: true });
  const pipeline = sharp(join(root, 'public', url))
    .rotate()
    .resize(384, 216, { fit: 'cover', position: 'centre' });
  const info = await writeBoth(pipeline, out, { quality: 78 });
  console.log(`thumb ${url} -> ${thumbPathFor(url)} (${sizes(info)})`);
}

const manifest = {};
for (const url of [...bodies].sort()) {
  if (!(await exists(url))) continue;
  const src = optimizedPathFor(url);
  const out = join(root, 'public', src);
  await mkdir(dirname(out), { recursive: true });
  const pipeline = sharp(join(root, 'public', url))
    .rotate()
    .resize({ width: BODY_MAX_WIDTH, withoutEnlargement: true });
  const info = await writeBoth(pipeline, out, { quality: 80 });
  const { width, height } = info.webp;
  manifest[url] = { src, avif: avifPathFor(src), width, height };
  console.log(`body  ${url} -> ${src} ${width}x${height} (${sizes(info)})`);
}
await writeFile(join(root, OPTIMIZED_MANIFEST), JSON.stringify(manifest, null, 2) + '\n');
