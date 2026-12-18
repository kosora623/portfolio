import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default defineConfig(
  {
    // .github/modernize は外部ツールが生成するファイル（git の管理外）
    ignores: ['node_modules/**', 'out/**', 'dist/**', '.astro/**', '.github/modernize/**'],
  },
  tseslint.configs.recommended,
  astro.configs.recommended,
);
