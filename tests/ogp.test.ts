import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseOgp } from '../src/lib/ogp.ts';

test('parseOgp: og:* を取り出し、画像は絶対 URL にする', () => {
  const html = `<html><head>
    <meta property="og:title" content="タイトル &amp; その他">
    <meta content="説明文" property="og:description">
    <meta property="og:image" content="/ogp.png">
    <meta property="og:site_name" content="note">
    <link rel="apple-touch-icon" href="/touch.png">
    <link rel="shortcut icon" href="https://cdn.example.com/favicon.ico">
    <title>使われない</title></head><body></body></html>`;
  assert.deepEqual(parseOgp(html, 'https://example.com/a/b'), {
    url: 'https://example.com/a/b',
    title: 'タイトル & その他',
    description: '説明文',
    image: 'https://example.com/ogp.png',
    siteName: 'note',
    icon: 'https://cdn.example.com/favicon.ico',
  });
});

test('parseOgp: OGP がなければ <title> と description、タイトルもなければ null', () => {
  const html = `<head><title> ページ\n名 </title><meta name="description" content="d"></head>`;
  assert.deepEqual(parseOgp(html, 'https://example.com/'), {
    url: 'https://example.com/',
    title: 'ページ 名',
    description: 'd',
    image: undefined,
    siteName: undefined,
    icon: undefined,
  });
  assert.equal(parseOgp('<head></head>', 'https://example.com/'), null);
});
