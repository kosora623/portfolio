import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avifPathFor, isOriginalImage, largePathFor, optimizedImage, optimizedPathFor, sharePathFor, thumbPathFor } from '../src/lib/thumbnail.ts';

test('生成物のパス', () => {
  assert.equal(thumbPathFor('/works-images/a/b.png'), '/works-images/thumbs/a/b.webp');
  assert.equal(optimizedPathFor('/blog-images/a/b.JPG'), '/opt/blog-images/a/b.webp');
  assert.equal(largePathFor('/blog-images/a/b.JPG'), '/opt/large/blog-images/a/b.webp');
  assert.equal(sharePathFor('/works-images/a/b.png'), '/opt/og/works-images/a/b.jpg');
  assert.equal(avifPathFor('/opt/a.webp'), '/opt/a.avif');
});

test('リポジトリに入れない元の画像の判定', () => {
  assert.equal(isOriginalImage('/blog-images/a/b.PNG'), true);
  assert.equal(isOriginalImage('/works-images/preparation.jpg'), true);
  assert.equal(isOriginalImage('/works-images/thumbs/a/b.webp'), false);
  assert.equal(isOriginalImage('/opt/large/blog-images/a/b.webp'), false);
  assert.equal(isOriginalImage('/og.png'), false);
  assert.equal(isOriginalImage('https://example.com/blog-images/a.png'), false);
});

test('本文の画像には拡大表示用の画像がある', () => {
  const image = optimizedImage('/works-images/pikkles/s3.png');
  assert.equal(image?.large, '/opt/large/works-images/pikkles/s3.webp');
  assert.equal(image?.largeAvif, '/opt/large/works-images/pikkles/s3.avif');
});
