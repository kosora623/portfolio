/**
 * 画像の軽量版を作る（npm run images。npm run thumbs も同じ）。
 *
 * content/works/*.md と content/blog/*.md から、public/ の画像（/ で始まるパス）を集めて書き出す。
 *
 * 1. 一覧用サムネイル: frontmatter の thumbnailUrl（/works-images/...）から
 *    public/works-images/thumbs/ 以下に 384x216（16:9・中央で切り抜き）の AVIF と WebP。
 *    一覧のサムネイル枠は最大 128x72 なので、3 倍の解像度まで足りる。
 * 2. 本文用: 本文の ![](/...) の画像と、作品の thumbnailUrl（作品ページの先頭に出す）から public/opt/ 以下に、幅 1200px まで（拡大はしない）の AVIF と WebP。
 *    本文の列は最大でおよそ 600px なので、高解像度の画面でも足りる。
 *    縦横の大きさを src/data/optimized-images.json に書き、本文の <img> の width / height に使う。
 * 3. 拡大表示用: 2 と同じ画像から public/opt/large/ 以下に、幅 2400px まで・高画質の AVIF と WebP。
 * 4. 共有用（og:image）: thumbnailUrl と記事の image から public/opt/og/ 以下に、幅 1200px までの JPEG。
 *
 * AVIF は対応しているブラウザ向け（<picture> で先に置く）、WebP はそれ以外のブラウザ向け。
 * 位置情報などの EXIF は、どの生成物にも残らない（sharp は指定しない限りメタデータを書き出さない）。
 *
 * 作品・記事を追加したり画像を差し替えたりしたら実行して、生成物もコミットする。
 * 元の画像はリポジトリに入れない（.gitignore）。手元に元の画像がないときは、前に作った生成物をそのまま残す。
 * 元の画像のハッシュを src/data/image-sources.json に記録し、変わっていない画像は作り直さない。
 */
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  thumbPathFor,
  optimizedPathFor,
  largePathFor,
  sharePathFor,
  avifPathFor,
  PLACEHOLDER_THUMBNAIL,
  OPTIMIZED_MANIFEST,
} from '../src/lib/thumbnail.ts';

// sharp は astro の依存として入っているものを使う（直接の依存には加えない）
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve('astro/package.json'))('sharp');

const root = process.cwd();
const inPublic = url => join(root, 'public', url);
const SOURCES = join(root, 'src/data/image-sources.json');
const MANIFEST = join(root, OPTIMIZED_MANIFEST);
const readJson = async file => (existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : {});
const writeJson = (file, data) => {
  const sorted = Object.fromEntries(Object.entries(data).sort(([a], [b]) => (a < b ? -1 : 1)));
  return writeFile(file, JSON.stringify(sorted, null, 2) + '\n');
};

/**
 * 画像の種類ごとの大きさと画質。ここを変えると、その種類は次の実行で作り直される。
 * AVIF は数値が低くても WebP より劣化が目立ちにくいので、WebP と見た目が同じくらいになる値にしている。
 */
const KINDS = {
  thumb: {
    path: thumbPathFor,
    resize: { width: 384, height: 216, fit: 'cover', position: 'centre' },
    webp: { quality: 78 },
    avif: { quality: 55, effort: 6 },
  },
  body: {
    path: optimizedPathFor,
    resize: { width: 1200, withoutEnlargement: true },
    webp: { quality: 80 },
    avif: { quality: 55, effort: 6 },
  },
  // 文字の細かいスクリーンショットを拡大しても、文字のふちがにじまない画質にする
  large: {
    path: largePathFor,
    resize: { width: 2400, withoutEnlargement: true },
    webp: { quality: 90, smartSubsample: true },
    avif: { quality: 70, effort: 4 },
  },
  share: {
    path: sharePathFor,
    resize: { width: 1200, withoutEnlargement: true },
    jpeg: { quality: 85, mozjpeg: true },
  },
};

const urls = { thumb: new Set(), body: new Set(), share: new Set() };
for (const dir of ['content/works', 'content/blog']) {
  for (const name of await readdir(join(root, dir))) {
    if (!name.endsWith('.md') || name.startsWith('_')) continue;
    const text = await readFile(join(root, dir, name), 'utf8');
    const m = text.match(/^(?:thumbnailUrl|image):\s*['"]?(\/(?:works|blog)-images\/[^'"\r\n]+?)['"]?\s*(?:#.*)?$/m);
    if (m) {
      if (dir === 'content/works') {
        urls.thumb.add(m[1]);
        // 作品ページの先頭にも、本文の画像と同じ大きさで出す（src/lib/work-thumbnail.ts）
        if (m[1] !== PLACEHOLDER_THUMBNAIL) urls.body.add(m[1]);
      }
      urls.share.add(m[1]);
    }
    for (const img of text.matchAll(/!\[[^\]]*\]\((\/[^)\s]+)/g)) urls.body.add(decodeURI(img[1]));
  }
}
const jobs = [
  ...[...urls.thumb].map(url => ({ kind: 'thumb', url })),
  ...[...urls.body].flatMap(url => [{ kind: 'body', url }, { kind: 'large', url }]),
  ...[...urls.share].map(url => ({ kind: 'share', url })),
];

const oldSources = await readJson(SOURCES);
const oldManifest = await readJson(MANIFEST);
const sources = {};
const manifest = {};
const kb = n => `${Math.round(n / 1024)} KB`;
let made = 0;

async function run({ kind, url }) {
  const { path, resize, ...formats } = KINDS[kind];
  const main = path(url); // WebP（share は JPEG）
  const outputs = Object.entries(formats).map(([format, options]) => ({
    format,
    options,
    out: format === 'avif' ? avifPathFor(main) : main,
  }));
  const ready = outputs.every(o => existsSync(inPublic(o.out))) && (kind !== 'body' || !!oldManifest[url]);
  const keep = () => {
    if (oldSources[main]) sources[main] = oldSources[main];
    if (kind === 'body') manifest[url] = oldManifest[url];
  };

  if (!existsSync(inPublic(url))) {
    // 元の画像が手元にない（別の PC で clone した直後など）。生成済みならそのまま使う
    if (ready) keep();
    else console.warn(`skip  ${url}（public/ に元の画像がなく、${kind} 用の生成物もありません）`);
    return;
  }

  const file = await readFile(inPublic(url));
  const hash = createHash('sha256').update(file).update(JSON.stringify({ resize, formats })).digest('hex').slice(0, 16);
  if (ready && oldSources[main] === hash) return keep();

  await mkdir(dirname(inPublic(main)), { recursive: true });
  const pipeline = sharp(file).rotate().resize(resize);
  const infos = [];
  for (const { format, options, out } of outputs) {
    // JPEG は透過を持てないので白で埋める
    const image = format === 'jpeg' ? pipeline.clone().flatten({ background: '#fff' }) : pipeline.clone();
    infos.push(await image[format](options).toFile(inPublic(out)));
  }
  sources[main] = hash;
  const [{ width, height }] = infos;
  if (kind === 'body') {
    const large = largePathFor(url);
    manifest[url] = { src: main, avif: avifPathFor(main), width, height, large, largeAvif: avifPathFor(large) };
  }
  made++;
  const sizes = outputs.map((o, i) => `${o.format} ${kb(infos[i].size)}`).join(' / ');
  console.log(`${kind.padEnd(5)} ${url} -> ${main} ${width}x${height} (${sizes})`);
}

// 4 枚ずつ並行して作る
const queue = [...jobs];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await run(job);
  }),
);
await writeJson(SOURCES, sources);
await writeJson(MANIFEST, manifest);
console.log(`${made} 件を作成、${jobs.length - made} 件は変更なし（または元の画像なし）`);
