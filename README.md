# SaveMyVideo

Download YouTube videos **you own or have permission for** — using official
YouTube methods only.

> **Placeholder base URL:** `https://savemyvideo-oh6.pages.dev` is used in
> canonical/OG tags, `sitemap.xml` and `robots.txt`. If the deployed domain
> differs, find-and-replace it (each file notes it in one obvious place).

## Compliance (read first)

- **No ripping.** This site never extracts YouTube streams, formats or
  download URLs, uses no stream-ripping tooling, and circumvents nothing.
- **No fake download buttons.** After an ownership/permission attestation,
  users are shown the official options only:
  1. Own upload → YouTube Studio → Content → ⋮ → Download
     (<https://studio.youtube.com>)
  2. Offline viewing → YouTube Premium / app download button
     (<https://www.youtube.com/premium>)
  3. Creative Commons / licensed → check the licence on the watch page
- Metadata comes from YouTube's official **oEmbed** endpoint via a Cloudflare
  Pages Function. Preview uses the official **youtube-nocookie** embed, and
  duration comes from the YouTube IFrame API (`getDuration()`) — it is never
  guessed or faked.
- No fake ads. Ad slots are empty, labelled placeholders until real AdSense
  code is added (see below). AdSense approval is **not** guaranteed.

## Stack

Plain HTML/CSS/JS, no dependencies, no build step, no paid APIs, no external
fonts. One stylesheet, two JS modules (`assets/js/app.js`,
`assets/js/youtube-url.js`), one Pages Function
(`functions/api/video-info.js`).

Pages: `index.html`, `about.html`, `contact.html`, `privacy.html`,
`terms.html`, `copyright.html`, `disclaimer.html`, plus `sitemap.xml`,
`robots.txt`, `site.webmanifest`, `favicon.svg`, `og-image.svg`, `_headers`.

## Local development

```bash
npm test            # node --test "tests/*.test.js"  (URL validation + function logic)
npm run serve       # python3 -m http.server 8080 → http://localhost:8080
```

Note: a plain static server does not run Pages Functions, so `/api/video-info`
is unavailable locally; the front end then falls back to YouTube's public
oEmbed endpoint directly (still official metadata only). To test the function
exactly as deployed, use Wrangler (optional, free):

```bash
npx wrangler pages dev .
```

## Deploy: Cloudflare Pages (Git integration)

1. Push this folder to a GitHub repository.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**
   and select the repository.
3. Build settings:
   - **Framework preset:** None
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/` (repository root)
4. Deploy. You get a free `https://<project>.pages.dev` domain with HTTPS
   automatically, and every push to the production branch redeploys.
5. If the final domain is not `savemyvideo-oh6.pages.dev`, update the placeholder
   base URL in the HTML files, `sitemap.xml` and `robots.txt`, then push.
6. Replace the placeholder contact email (`your-email@example.com` in
   `contact.html`) with a real inbox.

## AdSense setup (after the site is live)

1. Apply at <https://adsense.google.com> with the live domain and complete
   site verification/ownership steps.
2. Wait for review. Approval is Google's decision — original content,
   complete policy pages and real traffic all matter; nothing here guarantees
   approval.
3. Once approved, create ad units and paste each unit's code inside the
   labelled `<aside class="ad-slot">` placeholders (search the HTML for
   `AdSense:` comments). Add Google's `ads.txt` line to an `ads.txt` file in
   the root, exactly as AdSense provides it.
4. Update `privacy.html` (cookies/advertising section) before ads go live,
   and add any consent management Google requires for your audience's region.
   If ads load scripts from Google domains, extend the
   `Content-Security-Policy` in `_headers` accordingly.

## API

`GET /api/video-info?url=<YouTube URL>` or `?id=<11-char video ID>`

Returns JSON: `{ ok, videoId, watchUrl, title, author, authorUrl, thumbnail,
provider }`, or `{ ok:false, error:{ code, message } }` with a proper HTTP
status (400 invalid input, 404 not found/private, 502 upstream failure,
405 non-GET). Successful responses are cached for one hour. No secrets, no
API key.
