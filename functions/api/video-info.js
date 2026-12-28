// SaveMyVideo — Cloudflare Pages Function: GET /api/video-info?url=… or ?id=…
//
// Returns PUBLIC metadata only, via YouTube's official oEmbed endpoint.
// It never extracts streams, formats or download URLs, holds no secrets,
// and needs no API key.

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export function isValidVideoId(id) {
  return typeof id === 'string' && VIDEO_ID_PATTERN.test(id);
}

export function extractVideoIdFromUrl(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return { ok: false, code: 'EMPTY', message: 'Provide a YouTube video URL in the ?url= parameter.' };
  }
  let raw = input.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    if (/^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i.test(raw)) raw = `https://${raw}`;
    else return { ok: false, code: 'MALFORMED', message: 'That does not look like a complete URL.' };
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, code: 'MALFORMED', message: 'That URL could not be read.' };
  }
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    return { ok: false, code: 'NOT_YOUTUBE', message: 'Only youtube.com, music.youtube.com or youtu.be URLs are supported.' };
  }
  const segments = url.pathname.split('/').filter(Boolean);
  if (segments[0] === 'channel' || segments[0] === 'c' || segments[0] === 'user' ||
      (segments[0] && segments[0].startsWith('@'))) {
    return { ok: false, code: 'CHANNEL', message: 'That link points to a channel, not a single video.' };
  }
  if (segments[0] === 'playlist') {
    return { ok: false, code: 'PLAYLIST', message: 'That is a playlist link, not a single video.' };
  }
  let videoId = null;
  if (host === 'youtu.be' || host === 'www.youtu.be') videoId = segments[0] || null;
  else if (segments[0] === 'watch') videoId = url.searchParams.get('v');
  else if (['shorts', 'live', 'embed', 'v'].includes(segments[0])) videoId = segments[1] || null;
  else return { ok: false, code: 'NOT_VIDEO', message: 'That YouTube link does not point to a single video.' };

  if (!videoId) return { ok: false, code: 'MISSING_ID', message: 'No video ID was found in that link.' };
  if (!isValidVideoId(videoId)) {
    return { ok: false, code: 'INVALID_ID', message: 'The video ID in that link is not valid (YouTube IDs are 11 characters).' };
  }
  return { ok: true, videoId };
}

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function errorResponse(status, code, message) {
  return jsonResponse({ ok: false, error: { code, message } }, status, {
    'Cache-Control': 'no-store',
  });
}

export async function onRequestGet(context) {
  const requestUrl = new URL(context.request.url);
  const idParam = requestUrl.searchParams.get('id');
  const urlParam = requestUrl.searchParams.get('url');

  let videoId;
  if (idParam) {
    if (!isValidVideoId(idParam)) {
      return errorResponse(400, 'INVALID_ID', 'The video ID is not valid (YouTube IDs are 11 characters).');
    }
    videoId = idParam;
  } else if (urlParam) {
    const parsed = extractVideoIdFromUrl(urlParam);
    if (!parsed.ok) return errorResponse(400, parsed.code, parsed.message);
    videoId = parsed.videoId;
  } else {
    return errorResponse(400, 'MISSING_PARAMETER', 'Provide ?url=<YouTube URL> or ?id=<11-character video ID>.');
  }

  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;

  let upstream;
  try {
    upstream = await fetch(oembedUrl, {
      headers: { Accept: 'application/json' },
      // Cloudflare cache hint (ignored outside Workers runtime).
      cf: { cacheTtl: 3600, cacheEverything: true },
    });
  } catch {
    return errorResponse(502, 'UPSTREAM_UNREACHABLE', 'YouTube metadata could not be reached right now. Please try again in a moment.');
  }

  if (upstream.status === 401 || upstream.status === 403 || upstream.status === 404) {
    return errorResponse(
      404,
      'VIDEO_NOT_FOUND',
      'That video could not be found. It may be private, deleted, age-restricted, or embedding may be disabled by its owner.',
    );
  }
  if (!upstream.ok) {
    return errorResponse(502, 'UPSTREAM_ERROR', 'YouTube returned an unexpected response. Please try again in a moment.');
  }

  let data;
  try {
    data = await upstream.json();
  } catch {
    return errorResponse(502, 'UPSTREAM_INVALID', 'YouTube returned metadata that could not be read. Please try again.');
  }

  return jsonResponse(
    {
      ok: true,
      videoId,
      watchUrl,
      title: data.title || null,
      author: data.author_name || null,
      authorUrl: data.author_url || null,
      thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      provider: data.provider_name || 'YouTube',
    },
    200,
    { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
  );
}

// Only GET is meaningful here; make that explicit for other methods.
export async function onRequest(context) {
  if (context.request.method !== 'GET') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are supported.');
  }
  return onRequestGet(context);
}
