/**
 * noindex: true の作品の URL（/works/<slug>）を frontmatter から読む。
 * astro.config.mjs（サイトマップの除外）では Content Collections を使えないので、ファイルを直接読む。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { normalizeWork } from './work-model.ts';

export function readNoindexWorkPaths(dir: string): Set<string> {
  return new Set(
    readdirSync(dir)
      .filter(file => file.endsWith('.md'))
      .map(file => {
        const { frontmatter } = parseFrontmatter(readFileSync(join(dir, file), 'utf8'));
        return normalizeWork(frontmatter, undefined, file.replace(/\.md$/, ''));
      })
      .filter(work => work.noindex)
      .map(work => `/works/${work.slug}`),
  );
}
