// SaveMyVideo — front-end behaviour.
// Official methods only: metadata via /api/video-info (YouTube oEmbed),
// preview via the official youtube-nocookie embed + IFrame API.
// No stream extraction, no fake download buttons.
import { parseYouTubeUrl, formatDuration } from './youtube-url.js?v=2';
import { thumbnailUrls, studioEditUrl, generateCreatorPack } from './creator-tools.js?v=2';

/* ---------- Theme ---------- */
const root = document.documentElement;
function applyTheme(theme) {
  root.dataset.theme = theme;
  const btn = document.querySelector('.theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? '☀' : '☾';
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
}
function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem('smv-theme'); } catch { /* private mode */ }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved === 'dark' || saved === 'light' ? saved : prefersDark ? 'dark' : 'light');
  const btn = document.querySelector('.theme-toggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('smv-theme', next); } catch { /* ignore */ }
    });
  }
}

/* ---------- Footer year ---------- */
function initYear() {
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
}

/* ---------- Contact form (mailto, no fake backend) ---------- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const subject = form.elements.subject.value.trim() || 'SaveMyVideo enquiry';
    const message = form.elements.message.value.trim();
    const body = `${message}\n\n— ${name} (${email})`;
    // TODO(owner): replace the placeholder address in contact.html with your real inbox.
    const to = form.dataset.mailto || 'arkamkhan172@gmail.com';
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const status = document.getElementById('contact-status');
    if (status) status.textContent = 'Your email app should open with the message ready to send.';
  });
}

/* ---------- Video tool ---------- */
let ytApiPromise = null;
function loadYouTubeIframeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) prev(); resolve(window.YT); };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = () => reject(new Error('YouTube player API failed to load'));
      document.head.appendChild(tag);
      setTimeout(() => reject(new Error('YouTube player API timed out')), 15000);
    });
  }
  return ytApiPromise;
}

async function fetchVideoInfo(videoId, watchUrl) {
  // Primary: our Cloudflare Pages Function (oEmbed proxy, cached, validated).
  try {
    const res = await fetch(`/api/video-info?id=${encodeURIComponent(videoId)}`, {
      headers: { Accept: 'application/json' },
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data && data.ok) return data;
    if (data && data.error) {
      const err = new Error(data.error.message);
      err.code = data.error.code;
      err.status = res.status;
      throw err;
    }
    throw new Error('Metadata service unavailable');
  } catch (err) {
    if (err.code) throw err; // a real answer from our API (e.g. not found)
    // Fallback (e.g. local static preview without Pages Functions):
    // YouTube's public oEmbed endpoint directly. Still official metadata only.
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
    ).catch(() => null);
    if (!res || !res.ok) {
      throw new Error('That video could not be found. It may be private, deleted, or embedding may be disabled by its owner.');
    }
    const data = await res.json();
    return {
      ok: true, videoId, watchUrl,
      title: data.title || null,
      author: data.author_name || null,
      authorUrl: data.author_url || null,
      thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  }
}

function initTool() {
  const form = document.getElementById('video-form');
  if (!form) return;
  const input = document.getElementById('video-url');
  const submitBtn = document.getElementById('video-submit');
  const errorBox = document.getElementById('video-error');
  const spinner = document.getElementById('video-spinner');
  const result = document.getElementById('video-result');
  const attest = document.getElementById('attest');
  const options = document.getElementById('official-options');
  let currentPlayer = null;

  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.add('show');
  }
  function clearError() {
    errorBox.textContent = '';
    errorBox.classList.remove('show');
  }

  attest.addEventListener('change', () => {
    options.classList.toggle('show', attest.checked);
    if (attest.checked) options.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  const thumbBtns = document.getElementById('thumb-btns');
  const thumbStatus = document.getElementById('thumb-status');

  async function downloadThumbnail(thumb, btn) {
    btn.disabled = true;
    if (thumbStatus) thumbStatus.textContent = `Downloading ${thumb.label} thumbnail…`;
    try {
      const res = await fetch(thumb.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (!blob.type.startsWith('image/') || blob.size < 1000) throw new Error('Not an image');
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = thumb.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
      if (thumbStatus) thumbStatus.textContent = `Saved ${thumb.filename}.`;
    } catch {
      // CORS/network/size failure (e.g. HD does not exist): open the image
      // so the user can save it manually instead of a dead button.
      window.open(thumb.url, '_blank', 'noopener,noreferrer');
      if (thumbStatus) {
        thumbStatus.textContent = 'Direct download was blocked or that size does not exist, so the image opened in a new tab — long-press or right-click it to save. Try HQ if HD failed.';
      }
    } finally {
      btn.disabled = false;
    }
  }

  function renderThumbnailButtons(videoId) {
    if (!thumbBtns) return;
    thumbBtns.innerHTML = '';
    if (thumbStatus) thumbStatus.textContent = '';
    for (const thumb of thumbnailUrls(videoId)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn secondary btn-small';
      btn.textContent = `⬇ ${thumb.label}`;
      btn.setAttribute('aria-label', `Download thumbnail ${thumb.label}${thumb.note ? ` (${thumb.note})` : ''}`);
      btn.addEventListener('click', () => downloadThumbnail(thumb, btn));
      thumbBtns.appendChild(btn);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError();
    const parsed = parseYouTubeUrl(input.value);
    if (!parsed.ok) {
      result.classList.remove('show');
      showError(parsed.message);
      input.focus();
      return;
    }

    submitBtn.disabled = true;
    spinner.classList.add('show');
    result.classList.remove('show');
    attest.checked = false;
    options.classList.remove('show');

    try {
      const info = await fetchVideoInfo(parsed.videoId, parsed.watchUrl);

      document.getElementById('result-title').textContent = info.title || 'Untitled video';
      const channelEl = document.getElementById('result-channel');
      if (info.authorUrl && info.author) {
        channelEl.innerHTML = '';
        const a = document.createElement('a');
        a.href = info.authorUrl; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = info.author;
        channelEl.appendChild(a);
      } else {
        channelEl.textContent = info.author || 'Unknown channel';
      }
      document.getElementById('result-id').textContent = info.videoId;
      const watchLink = document.getElementById('result-watch');
      watchLink.href = info.watchUrl;
      const studioLink = document.getElementById('studio-video-link');
      if (studioLink) studioLink.href = studioEditUrl(info.videoId);
      renderThumbnailButtons(info.videoId);
      const thumb = document.getElementById('result-thumb');
      thumb.src = info.thumbnail;
      thumb.alt = `Thumbnail for ${info.title || 'this video'}`;
      const durationEl = document.getElementById('result-duration');
      durationEl.textContent = 'Duration loads with preview';

      // Official embed (youtube-nocookie) + real duration from the IFrame API.
      const shell = document.getElementById('player-shell');
      shell.innerHTML = '<div id="yt-player"></div>';
      result.classList.add('show');
      result.scrollIntoView({ behavior: 'smooth', block: 'start' });

      try {
        const YT = await loadYouTubeIframeApi();
        if (currentPlayer && currentPlayer.destroy) currentPlayer.destroy();
        currentPlayer = new YT.Player('yt-player', {
          host: 'https://www.youtube-nocookie.com',
          videoId: info.videoId,
          playerVars: { rel: 0, modestbranding: 1 },
          events: {
            onReady: (e) => {
              const formatted = formatDuration(e.target.getDuration());
              durationEl.textContent = formatted || 'Live or duration unavailable';
            },
            onError: () => { durationEl.textContent = 'Preview unavailable for this video'; },
          },
        });
      } catch {
        // Player API blocked/offline: fall back to a plain official embed.
        shell.innerHTML = '';
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${info.videoId}?rel=0`;
        iframe.title = info.title || 'YouTube video preview';
        iframe.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture';
        iframe.allowFullscreen = true;
        iframe.loading = 'lazy';
        shell.appendChild(iframe);
        durationEl.textContent = 'Duration loads with preview';
      }
    } catch (err) {
      showError(err.message || 'Something went wrong. Please check the link and try again.');
    } finally {
      submitBtn.disabled = false;
      spinner.classList.remove('show');
    }
  });
}

/* ---------- Title / tag / description template generator ---------- */
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  if (!ok) throw new Error('Copy failed');
}

function initGenerator() {
  const form = document.getElementById('generator-form');
  if (!form) return;
  const output = document.getElementById('gen-output');
  const errorBox = document.getElementById('gen-error');
  const copyStatus = document.getElementById('gen-copy-status');
  let currentTitles = [];

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const pack = generateCreatorPack({
      topic: document.getElementById('gen-topic').value,
      language: document.getElementById('gen-language').value,
      type: document.getElementById('gen-type').value,
    });
    if (!pack.ok) {
      errorBox.textContent = pack.message;
      errorBox.classList.add('show');
      output.classList.remove('show');
      document.getElementById('gen-topic').focus();
      return;
    }
    errorBox.textContent = '';
    errorBox.classList.remove('show');
    currentTitles = pack.titles;
    const list = document.getElementById('gen-titles');
    list.innerHTML = '';
    for (const title of pack.titles) {
      const li = document.createElement('li');
      li.textContent = title;
      list.appendChild(li);
    }
    document.getElementById('gen-tags').value = pack.tags.join(', ');
    document.getElementById('gen-description').value = pack.description;
    if (copyStatus) copyStatus.textContent = '';
    output.classList.add('show');
    output.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  output.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.dataset.copy;
      const text = targetId === 'gen-titles'
        ? currentTitles.join('\n')
        : document.getElementById(targetId).value;
      const original = btn.textContent;
      try {
        await copyText(text);
        btn.textContent = 'Copied ✓';
        if (copyStatus) copyStatus.textContent = 'Copied to clipboard.';
      } catch {
        btn.textContent = 'Copy failed';
        if (copyStatus) copyStatus.textContent = 'Copy failed — select the text and copy it manually.';
      }
      setTimeout(() => { btn.textContent = original; }, 2000);
    });
  });
}

initTheme();
initYear();
initContactForm();
initTool();
initGenerator();
