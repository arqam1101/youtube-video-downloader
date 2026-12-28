// SaveMyVideo — YouTube URL validation (shared by browser + Node tests)
// Official-methods only: this module only *identifies* a video. It never
// extracts streams or download URLs.

export const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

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

export function watchUrlFor(videoId) {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

function fail(code, message) {
  return { ok: false, code, message };
}

function succeed(videoId, source) {
  return { ok: true, videoId, watchUrl: watchUrlFor(videoId), source };
}

/**
 * Parse a user-supplied YouTube URL.
 * Returns { ok:true, videoId, watchUrl, source }
 *      or { ok:false, code, message } with a clear, human-readable error.
 */
export function parseYouTubeUrl(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return fail('EMPTY', 'Please paste a YouTube video URL first.');
  }

  let raw = input.trim();

  // Accept bare domains people commonly paste, e.g. youtube.com/watch?v=…
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    if (/^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i.test(raw)) {
      raw = `https://${raw}`;
    } else {
      return fail(
        'MALFORMED',
        'That does not look like a complete URL. Paste the full YouTube link, for example https://www.youtube.com/watch?v=VIDEO_ID.',
      );
    }
  }

  let url;
  try {
    url = new URL(raw);
  } catch {
    return fail('MALFORMED', 'That URL could not be read. Check for typos and paste the full YouTube link.');
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return fail('MALFORMED', 'Only http:// or https:// YouTube links are supported.');
  }

  const host = url.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    return fail(
      'NOT_YOUTUBE',
      'That is not a YouTube link. SaveMyVideo only works with youtube.com, music.youtube.com or youtu.be video URLs.',
    );
  }

  const segments = url.pathname.split('/').filter(Boolean);

  // Channel / user pages are not videos.
  if (
    segments[0] === 'channel' ||
    segments[0] === 'c' ||
    segments[0] === 'user' ||
    (segments[0] && segments[0].startsWith('@'))
  ) {
    return fail(
      'CHANNEL',
      'That link points to a channel, not a single video. Open the specific video you own or have permission for and paste its URL.',
    );
  }

  // Playlist-only links are not a single video.
  if (segments[0] === 'playlist') {
    return fail(
      'PLAYLIST',
      'That is a playlist link. Open the individual video inside the playlist and paste that video’s URL instead.',
    );
  }

  let videoId = null;
  let source = null;

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    videoId = segments[0] || null;
    source = 'youtu.be';
  } else if (segments[0] === 'watch') {
    videoId = url.searchParams.get('v');
    source = host === 'music.youtube.com' ? 'music' : 'watch';
    if (!videoId && url.searchParams.get('list')) {
      return fail(
        'PLAYLIST',
        'That link contains a playlist but no video. Open the individual video and paste its URL instead.',
      );
    }
  } else if (['shorts', 'live', 'embed', 'v'].includes(segments[0])) {
    videoId = segments[1] || null;
    source = segments[0];
  } else {
    return fail(
      'NOT_VIDEO',
      'That YouTube link does not point to a single video. Paste a watch, Shorts, live, embed or youtu.be video URL.',
    );
  }

  if (!videoId) {
    return fail('MISSING_ID', 'No video ID was found in that link. Paste the full URL of a single YouTube video.');
  }

  if (!isValidVideoId(videoId)) {
    return fail(
      'INVALID_ID',
      'The video ID in that link is not valid (YouTube IDs are 11 characters). Copy the link again directly from YouTube.',
    );
  }

  return succeed(videoId, source);
}

export function formatDuration(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return null;
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
