import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseYouTubeUrl, isValidVideoId, formatDuration } from '../assets/js/youtube-url.js';

const ID = 'dQw4w9WgXcQ'; // 11-char sample ID

test('accepts watch URLs (www, m, music, extra params)', () => {
  for (const u of [
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=42s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}&list=RD${ID}`,
    `http://www.youtube.com/watch?v=${ID}`,
    `youtube.com/watch?v=${ID}`,
  ]) {
    const r = parseYouTubeUrl(u);
    assert.equal(r.ok, true, u);
    assert.equal(r.videoId, ID);
    assert.equal(r.watchUrl, `https://www.youtube.com/watch?v=${ID}`);
  }
});

test('accepts youtu.be, shorts, live and embed URLs', () => {
  for (const u of [
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
  ]) {
    const r = parseYouTubeUrl(u);
    assert.equal(r.ok, true, u);
    assert.equal(r.videoId, ID);
  }
});

test('rejects empty and malformed input with clear errors', () => {
  assert.equal(parseYouTubeUrl('').code, 'EMPTY');
  assert.equal(parseYouTubeUrl('   ').code, 'EMPTY');
  assert.equal(parseYouTubeUrl(null).code, 'EMPTY');
  assert.equal(parseYouTubeUrl('not a url').code, 'MALFORMED');
  assert.equal(parseYouTubeUrl('javascript:alert(1)').ok, false);
});

test('rejects non-YouTube hosts', () => {
  const r = parseYouTubeUrl(`https://vimeo.com/${ID}`);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'NOT_YOUTUBE');
  // Look-alike host must not pass.
  assert.equal(parseYouTubeUrl(`https://youtube.com.evil.example/watch?v=${ID}`).code, 'NOT_YOUTUBE');
});

test('rejects playlists-only, channels and non-video pages', () => {
  assert.equal(parseYouTubeUrl('https://www.youtube.com/playlist?list=PL1234567890').code, 'PLAYLIST');
  assert.equal(parseYouTubeUrl('https://www.youtube.com/watch?list=PL1234567890').code, 'PLAYLIST');
  assert.equal(parseYouTubeUrl('https://www.youtube.com/channel/UC1234567890').code, 'CHANNEL');
  assert.equal(parseYouTubeUrl('https://www.youtube.com/@SomeCreator').code, 'CHANNEL');
  assert.equal(parseYouTubeUrl('https://www.youtube.com/results?search_query=cats').code, 'NOT_VIDEO');
});

test('rejects missing / invalid video IDs', () => {
  assert.equal(parseYouTubeUrl('https://www.youtube.com/watch').code, 'MISSING_ID');
  assert.equal(parseYouTubeUrl('https://youtu.be/short').code, 'INVALID_ID');
  assert.equal(parseYouTubeUrl('https://www.youtube.com/watch?v=waytoolongvideoid123').code, 'INVALID_ID');
  assert.equal(parseYouTubeUrl('https://www.youtube.com/shorts/abc!defghij').code, 'INVALID_ID');
});

test('watch URL with both v and list is accepted (single video)', () => {
  const r = parseYouTubeUrl(`https://www.youtube.com/watch?v=${ID}&list=PL123`);
  assert.equal(r.ok, true);
  assert.equal(r.videoId, ID);
});

test('isValidVideoId', () => {
  assert.equal(isValidVideoId(ID), true);
  assert.equal(isValidVideoId('abc-def_123'), true);
  assert.equal(isValidVideoId('short'), false);
  assert.equal(isValidVideoId(''), false);
  assert.equal(isValidVideoId(null), false);
});

test('formatDuration never invents a duration', () => {
  assert.equal(formatDuration(0), null);
  assert.equal(formatDuration(NaN), null);
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(3661), '1:01:01');
});
