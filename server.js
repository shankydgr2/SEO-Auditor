import express from 'express';
import fetch from 'node-fetch';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Basic timeout-protected fetch helper
async function safeFetch(url, options = {}, timeoutMs = 10000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

// PROXY: fetch any URL and return its text/headers/robots/sitemap
app.get('/api/audit', async (req, res) => {
  try {
    const url = req.query.url;
    if (!url) return res.status(400).json({ error: 'URL required' });

    let target;
    try {
      target = new URL(url);
    } catch {
      return res.status(400).json({ error: 'Invalid URL' });
    }
    if (!['http:', 'https:'].includes(target.protocol)) {
      return res.status(400).json({ error: 'Only http/https URLs are supported' });
    }

    const base = `${target.protocol}//${target.host}`;

    // 1. Fetch main page (follow redirects)
    const pageRes = await safeFetch(url, {
      redirect: 'follow',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FreeSEOAuditor/1.0)' }
    });
    const finalUrl = pageRes.url;
    const headers = Object.fromEntries(pageRes.headers.entries());
    const html = await pageRes.text();

    // 2. Fetch robots.txt
    let robotsTxt = '';
    try {
      const robotsRes = await safeFetch(`${base}/robots.txt`);
      if (robotsRes.ok) robotsTxt = await robotsRes.text();
    } catch (_) {}

    // 3. Fetch sitemap (common locations)
    let sitemapXml = '';
    for (const loc of ['/sitemap.xml', '/sitemap_index.xml']) {
      try {
        const sm = await safeFetch(`${base}${loc}`);
        if (sm.ok) {
          sitemapXml = await sm.text();
          break;
        }
      } catch (_) {}
    }

    // 4. Optional: PageSpeed Insights (if API key set in env)
    let psi = null;
    if (process.env.PAGESPEED_API_KEY) {
      try {
        const psiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&key=${process.env.PAGESPEED_API_KEY}`;
        const psiRes = await safeFetch(psiUrl, {}, 25000);
        if (psiRes.ok) psi = await psiRes.json();
      } catch (_) {}
    }

    res.json({
      url: finalUrl,
      status: pageRes.status,
      headers,
      html,
      robotsTxt,
      sitemapXml,
      psi
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Unknown error during audit' });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SEO audit server running on http://localhost:${PORT}`));
