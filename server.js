import express from 'express';
import { load } from 'cheerio';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(express.static(__dirname));

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const rules = [
  // Frontend Frameworks
  { cat: 'Frontend Framework', pattern: /react/i, src: 'script', name: 'React', confidence: 'definite' },
  { cat: 'Frontend Framework', pattern: /vue/i, src: 'script', name: 'Vue.js', confidence: 'definite' },
  { cat: 'Frontend Framework', pattern: /angular/i, src: 'script', name: 'Angular', confidence: 'definite' },
  { cat: 'Frontend Framework', pattern: /svelte/i, src: 'script', name: 'Svelte', confidence: 'definite' },
  { cat: 'Frontend Framework', pattern: /next/i, src: 'meta', name: 'Next.js', confidence: 'definite' },
  { cat: 'Frontend Framework', pattern: /_next/i, src: 'script', name: 'Next.js', confidence: 'definite' },
  { cat: 'Frontend Framework', pattern: /nuxt/i, src: 'script', name: 'Nuxt.js', confidence: 'definite' },
  { cat: 'Frontend Framework', pattern: /gatsby/i, src: 'script', name: 'Gatsby', confidence: 'definite' },
  { cat: 'Frontend Framework', pattern: /jquery/i, src: 'script', name: 'jQuery', confidence: 'definite' },
  // CSS
  { cat: 'CSS', pattern: /bootstrap/i, src: 'link', name: 'Bootstrap', confidence: 'definite' },
  { cat: 'CSS', pattern: /tailwind/i, src: 'link', name: 'Tailwind CSS', confidence: 'definite' },
  { cat: 'CSS', pattern: /bulma/i, src: 'link', name: 'Bulma', confidence: 'definite' },
  { cat: 'CSS', pattern: /materialize/i, src: 'link', name: 'Materialize', confidence: 'definite' },
  { cat: 'CSS', pattern: /foundation/i, src: 'link', name: 'Foundation', confidence: 'likely' },
  // CDN
  { cat: 'CDN', pattern: /cloudflare/i, src: 'header', name: 'Cloudflare', confidence: 'definite' },
  { cat: 'CDN', pattern: /akamai/i, src: 'header', name: 'Akamai', confidence: 'definite' },
  { cat: 'CDN', pattern: /fastly/i, src: 'header', name: 'Fastly', confidence: 'definite' },
  { cat: 'CDN', pattern: /cdn\.jsdelivr/i, src: 'script', name: 'jsDelivr', confidence: 'definite' },
  { cat: 'CDN', pattern: /cdnjs\.cloudflare/i, src: 'script', name: 'cdnjs', confidence: 'definite' },
  { cat: 'CDN', pattern: /unpkg/i, src: 'script', name: 'unpkg', confidence: 'definite' },
  // Analytics
  { cat: 'Analytics', pattern: /google-analytics|googletagmanager|gtag/i, src: 'script', name: 'Google Analytics', confidence: 'definite' },
  { cat: 'Analytics', pattern: /hotjar/i, src: 'script', name: 'Hotjar', confidence: 'definite' },
  { cat: 'Analytics', pattern: /segment/i, src: 'script', name: 'Segment', confidence: 'likely' },
  { cat: 'Analytics', pattern: /mixpanel/i, src: 'script', name: 'Mixpanel', confidence: 'definite' },
  { cat: 'Analytics', pattern: /plausible/i, src: 'script', name: 'Plausible', confidence: 'definite' },
  // Backend
  { cat: 'Backend', pattern: /x-powered-by:\s*express/i, src: 'header', name: 'Express/Node.js', confidence: 'definite' },
  { cat: 'Backend', pattern: /x-powered-by:\s*php/i, src: 'header', name: 'PHP', confidence: 'definite' },
  { cat: 'Backend', pattern: /x-powered-by:\s*asp\.net/i, src: 'header', name: 'ASP.NET', confidence: 'definite' },
  { cat: 'Backend', pattern: /server:\s*nginx/i, src: 'header', name: 'Nginx', confidence: 'definite' },
  { cat: 'Backend', pattern: /server:\s*apache/i, src: 'header', name: 'Apache', confidence: 'definite' },
  { cat: 'Backend', pattern: /wp-content|wordpress/i, src: 'html', name: 'WordPress', confidence: 'definite' },
  { cat: 'Backend', pattern: /drupal/i, src: 'html', name: 'Drupal', confidence: 'definite' },
  { cat: 'Backend', pattern: /shopify/i, src: 'html', name: 'Shopify', confidence: 'definite' },
  // Hosting
  { cat: 'Hosting', pattern: /vercel/i, src: 'header', name: 'Vercel', confidence: 'definite' },
  { cat: 'Hosting', pattern: /netlify/i, src: 'header', name: 'Netlify', confidence: 'definite' },
  { cat: 'Hosting', pattern: /heroku/i, src: 'header', name: 'Heroku', confidence: 'likely' },
  { cat: 'Hosting', pattern: /github\.io/i, src: 'html', name: 'GitHub Pages', confidence: 'definite' },
  { cat: 'Hosting', pattern: /amazonaws/i, src: 'header', name: 'AWS', confidence: 'likely' },
];

function detect(html, headers) {
  const $ = load(html);
  const results = new Map();
  const scripts = $('script[src]').map((_, el) => $(el).attr('src')).get().join(' ');
  const links = $('link[href]').map((_, el) => $(el).attr('href')).get().join(' ');
  const metas = $('meta').map((_, el) => JSON.stringify(el.attribs)).get().join(' ');
  const headerStr = Object.entries(headers).map(([k, v]) => `${k}: ${v}`).join('\n');

  for (const rule of rules) {
    const key = `${rule.cat}:${rule.name}`;
    if (results.has(key)) continue;
    let source = '';
    if (rule.src === 'script') source = scripts;
    else if (rule.src === 'link') source = links;
    else if (rule.src === 'meta') source = metas;
    else if (rule.src === 'header') source = headerStr;
    else if (rule.src === 'html') source = html;

    const match = source.match(rule.pattern);
    if (match) {
      results.set(key, { category: rule.cat, name: rule.name, confidence: rule.confidence, evidence: `Matched "${match[0]}" in ${rule.src}` });
    }
  }

  // Cookie-based detection
  const cookies = headers['set-cookie'] || '';
  if (/__cfduid|cf_/i.test(cookies)) results.set('CDN:Cloudflare-cookie', { category: 'CDN', name: 'Cloudflare', confidence: 'likely', evidence: 'Cloudflare cookie detected' });
  if (/PHPSESSID/i.test(cookies)) results.set('Backend:PHP-cookie', { category: 'Backend', name: 'PHP', confidence: 'likely', evidence: 'PHPSESSID cookie detected' });

  return [...results.values()];
}

app.post('/api/detect', async (req, res) => {
  let { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URL required' });
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

  try {
    const resp = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow', timeout: 10000 });
    const html = await resp.text();
    const headers = Object.fromEntries([...resp.headers.entries()]);
    const techs = detect(html, headers);
    res.json({ techs, headers });
  } catch (e) {
    res.status(500).json({ error: `Failed to fetch: ${e.message}` });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
