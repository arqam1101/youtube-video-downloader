import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet, onRequest, extractVideoIdFromUrl, isValidVideoId } from '../functions/api/video-info.js';

const ID = 'dQw4w9WgXcQ';
const realFetch = globalThis.fetch;

function ctx(url, method = 'GET') {
  return { request: new Request(url, { method }) };
}

beforeEach(() => { globalThis.fetch = realFetch; });
afterEach(() => { globalThis.fetch = realFetch; });

test('server-side ID validation', () => {
  assert.equal(isValidVideoId(ID), true);
  assert.equal(isValidVideoId('nope'), false);
  assert.deepEqual(extractVideoIdFromUrl(`https://youtu.be/${ID}`), { ok: true, videoId: ID });
  assert.equal(extractVideoIdFromUrl('https://example.com/watch?v=' + ID).code, 'NOT_YOUTUBE');
  assert.equal(extractVideoIdFromUrl('https://www.youtube.com/playlist?list=PL1').code, 'PLAYLIST');
});

test('missing parameters -> 400 JSON error (no network)', async () => {
  const res = await onRequestGet(ctx('https://savemyvideo-oh6.pages.dev/api/video-info'));
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.ok, false);
  assert.equal(body.error.code, 'MISSING_PARAMETER');
});

test('invalid id -> 400, invalid url -> 400 (no network)', async () => {
  let res = await onRequestGet(ctx('https://x.test/api/video-info?id=short'));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'INVALID_ID');

  res = await onRequestGet(ctx('https://x.test/api/video-info?url=' + encodeURIComponent('https://vimeo.com/123')));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'NOT_YOUTUBE');
});

test('non-GET -> 405', async () => {
  const res = await onRequest(ctx('https://x.test/api/video-info?id=' + ID, 'POST'));
  assert.equal(res.status, 405);
});

test('success path with mocked oEmbed fetch', async () => {
  let fetchedUrl = null;
  globalThis.fetch = async (url) => {
    fetchedUrl = String(url);
    return new Response(JSON.stringify({
      title: 'Sample Title',
      author_name: 'Sample Channel',
      author_url: 'https://www.youtube.com/@sample',
      thumbnail_url: `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`,
      provider_name: 'YouTube',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  const res = await onRequestGet(ctx(`https://x.test/api/video-info?url=${encodeURIComponent('https://youtu.be/' + ID)}`));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control'), /max-age=3600/);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.videoId, ID);
  assert.equal(body.title, 'Sample Title');
  assert.equal(body.author, 'Sample Channel');
  assert.equal(body.watchUrl, `https://www.youtube.com/watch?v=${ID}`);
  assert.ok(fetchedUrl.startsWith('https://www.youtube.com/oembed?url='));
  // No stream/download fields may ever be present.
  for (const k of Object.keys(body)) assert.ok(!/stream|format|download/i.test(k), k);
});

test('upstream 404 (private/deleted) -> 404 with clear message', async () => {
  globalThis.fetch = async () => new Response('Not Found', { status: 404 });
  const res = await onRequestGet(ctx(`https://x.test/api/video-info?id=${ID}`));
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error.code, 'VIDEO_NOT_FOUND');
});

test('upstream network failure -> 502, not a crash', async () => {
  globalThis.fetch = async () => { throw new Error('boom'); };
  const res = await onRequestGet(ctx(`https://x.test/api/video-info?id=${ID}`));
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error.code, 'UPSTREAM_UNREACHABLE');
});
