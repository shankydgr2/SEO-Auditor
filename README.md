# Free SEO Auditor

On-page & technical SEO audit tool. Enter a URL, get a 4-sheet Excel report (Summary, On-Page, Technical, Recommendations) — no paid APIs, no database, no sign-up.

## How it works

- `server.js` — tiny Express proxy that fetches the target page's HTML, headers, `robots.txt`, and sitemap (avoids CORS issues, since browsers can't fetch arbitrary cross-origin pages directly).
- `public/index.html` — the UI. All SEO rule-checking and Excel generation happens client-side in the browser using the data the proxy returns.

## Run locally

```bash
npm install
npm start
```

Then open **http://localhost:3000** and enter a URL to audit.

## Optional: Google PageSpeed Insights

If you want a performance score included in the report, get a free API key:
https://developers.google.com/speed/docs/insights/v5/get-started

Then set it as an environment variable before starting the server:

```bash
export PAGESPEED_API_KEY=your_key_here
npm start
```

## Deploy for free

Push this folder to a GitHub repo, then connect it to [Railway](https://railway.app/new) or [Render](https://render.com) — both have free tiers and will auto-detect the Node.js app. Add `PAGESPEED_API_KEY` as an environment variable there if you're using it.

## What gets checked

**On-page:** title length, meta description length, canonical tag, H1/H2 usage, image alt text, word count, structured data (JSON-LD), Open Graph tags.

**Technical:** HTTPS, HTTP status code, security headers (HSTS, CSP, X-Frame-Options, X-Content-Type-Options), `robots.txt`, XML sitemap presence, optional PageSpeed score.

## Notes / limitations

- This audits **one page at a time** — not a full-site crawl.
- The page is fetched via plain HTTP, so it sees the same HTML a non-JS crawler would. Heavily JS-rendered sites (SPAs) will show under-analyzed content unless you add a headless browser (e.g. Playwright) to the proxy.
- Nothing is stored server-side; each audit is stateless.
