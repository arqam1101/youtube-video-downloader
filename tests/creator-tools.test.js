import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  THUMBNAIL_SIZES, thumbnailUrls, studioEditUrl, generateCreatorPack,
} from '../assets/js/creator-tools.js';

const ID = 'dQw4w9WgXcQ';

test('thumbnailUrls builds all sizes with download filenames', () => {
  const thumbs = thumbnailUrls(ID);
  assert.equal(thumbs.length, 4);
  assert.deepEqual(thumbs.map((t) => t.key),
    ['maxresdefault', 'sddefault', 'hqdefault', 'mqdefault']);
  assert.equal(thumbs[0].url, `https://i.ytimg.com/vi/${ID}/maxresdefault.jpg`);
  assert.equal(thumbs[0].filename, `${ID}-thumbnail-hd.jpg`);
  assert.match(thumbs[0].note, /May not exist/);
  assert.equal(THUMBNAIL_SIZES.length, 4);
});

test('thumbnailUrls rejects invalid IDs (no invented URLs)', () => {
  assert.deepEqual(thumbnailUrls('short'), []);
  assert.deepEqual(thumbnailUrls(''), []);
  assert.deepEqual(thumbnailUrls(null), []);
  assert.deepEqual(thumbnailUrls('../../etc/passwd'), []);
});

test('studioEditUrl uses standard Studio video edit pattern', () => {
  assert.equal(studioEditUrl(ID), `https://studio.youtube.com/video/${ID}/edit`);
  assert.equal(studioEditUrl('bad'), 'https://studio.youtube.com');
});

test('generateCreatorPack: English facts shorts pack', () => {
  const pack = generateCreatorPack({ topic: 'gold in e-waste', language: 'en', type: 'facts-shorts' });
  assert.equal(pack.ok, true);
  assert.equal(pack.titles.length, 5);
  assert.equal(new Set(pack.titles).size, 5);
  assert.ok(pack.titles.every((t) => /gold in e-waste/i.test(t)));
  assert.ok(pack.tags.length >= 15 && pack.tags.length <= 20, `tags=${pack.tags.length}`);
  assert.equal(new Set(pack.tags.map((t) => t.toLowerCase())).size, pack.tags.length);
  assert.match(pack.description, /00:00 Intro/);
  assert.match(pack.description, /#shorts/);
});

test('generateCreatorPack: Hindi titles are Devanagari', () => {
  const pack = generateCreatorPack({ topic: 'पैसे बचाना', language: 'hi', type: 'money-story' });
  assert.equal(pack.ok, true);
  assert.equal(pack.titles.length, 5);
  assert.ok(pack.titles.every((t) => /[\u0900-\u097F]/.test(t)));
  assert.ok(pack.tags.length >= 15 && pack.tags.length <= 20);
  assert.match(pack.description, /अध्याय/);
});

test('generateCreatorPack: every type/language combo works', () => {
  for (const language of ['en', 'hi']) {
    for (const type of ['facts-shorts', 'documentary', 'money-story', 'how-to', 'review']) {
      const pack = generateCreatorPack({ topic: 'home workout', language, type });
      assert.equal(pack.ok, true, `${language}/${type}`);
      assert.equal(pack.titles.length, 5);
      assert.ok(pack.tags.length >= 15, `${language}/${type} tags=${pack.tags.length}`);
      assert.ok(pack.description.includes('#'));
    }
  }
});

test('generateCreatorPack: empty topic and bad options handled', () => {
  assert.equal(generateCreatorPack({ topic: '   ' }).ok, false);
  assert.equal(generateCreatorPack({}).ok, false);
  const pack = generateCreatorPack({ topic: 'test topic', language: 'xx', type: 'nope' });
  assert.equal(pack.ok, true);
  assert.equal(pack.language, 'en');
  assert.equal(pack.type, 'facts-shorts');
});
