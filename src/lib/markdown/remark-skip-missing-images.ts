/**
 * Astro 標準の Markdown 処理（コンテンツコレクションの同期時に動く）用の remark プラグイン。
 *
 * Astro は本文中の相対パスの画像（![](images/a.png) など）を import しようとし、
 * ファイルが無いと ImageNotFound でページ全体が 500 になる。
 * このサイトの本文は src/lib/markdown/render.ts で描画していて Astro の描画結果は使わないので、
 * Astro 側の処理からは、存在しないファイルを指す画像を取り除く（本文では壊れた画像として表示されるだけになる）。
 */
import { statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Image, Parent, Root } from 'mdast';

function isLocalFile(url: string, mdPath: string): boolean {
  try {
    return statSync(resolve(dirname(mdPath), decodeURI(url).split(/[?#]/)[0])).isFile();
  } catch {
    return false;
  }
}

/** Astro が「ローカルの画像」として import しようとする URL か（remark-collect-images と同じ判定） */
const isRelative = (url: string) => !URL.canParse(url) && !url.startsWith('/');

export default function remarkSkipMissingImages() {
  return (tree: Root, file: { path?: string }) => {
    const mdPath = file.path;
    if (typeof mdPath !== 'string') return;
    const prune = (node: Parent) => {
      node.children = node.children.filter(child => {
        if (child.type === 'image') {
          const { url } = child as Image;
          return !(isRelative(url) && !isLocalFile(url, mdPath));
        }
        if ('children' in child) prune(child as Parent);
        return true;
      }) as Parent['children'];
    };
    prune(tree);
  };
}
