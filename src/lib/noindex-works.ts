/**
 * 検索エンジンに載せない作品関連の URL を frontmatter から読む。
 * noindex: true の作品（/works/<slug>）と、それが 1 件でも公開されていれば題名が並ぶ作品一覧（/works）。下書きは数えない。
 * astro.config.mjs（サイトマップの除外）では Content Collections を使えないので、ファイルを直接読む。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { normalizeWork } from './work-model.ts';

export function readNoindexWorkPaths(dir: string): Set<string> {
  const paths = readdirSync(dir)
    .filter(file => file.endsWith('.md'))
    .map(file => {
      const { frontmatter } = parseFrontmatter(readFileSync(join(dir, file), 'utf8'));
      return normalizeWork(frontmatter, undefined, file.replace(/\.md$/, ''));
    })
    .filter(work => work.noindex && !work.draft)
    .map(work => `/works/${work.slug}`);
  return new Set(paths.length > 0 ? ['/works', ...paths] : []);
}
